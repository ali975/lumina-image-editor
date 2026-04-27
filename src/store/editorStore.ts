import { create } from 'zustand';
import {
  AUTOSAVE_INTERVAL_MS,
  deleteAutosaveSnapshot,
  getAutosaveSessionId,
  listAutosaveSnapshots,
  purgeAutosaveSnapshots,
  readAutosaveSnapshotState,
  writeAutosaveSnapshot,
} from '../core/autosave';
import { runBatchDocuments } from '../core/batch';
import {
  createDefaultColorManagementState,
  requestSoftProofState,
  updateDisplayProfileOverride,
} from '../core/colorManagement';
import { renderEditableRasterLayerToCanvas } from '../core/compositor';
import { EditorEngine } from '../core/engine';
import { exportDocumentAsPng, exportDocumentAsSvg } from '../core/export';
import { removeBackgroundFromLayer } from '../core/backgroundRemoval';
import { readImageFile } from '../core/import';
import { buildMagicWandSelectionRegion } from '../core/magicWand';
import { createSeedEditorState } from '../core/mockDocuments';
import { downloadProjectFile, downloadPsdLiteFile, readProjectFile, readPsdLiteFile } from '../core/project';
import { readPsdFile } from '../core/psd';
import { mergeFloatingSelectionIntoSource, moveSelectedPixelsOnLayer } from '../core/rasterMove';
import { readTiffFile } from '../core/tiff';
import { isToolRuntimeSupported, resolveUnsupportedToolMessage } from '../core/toolBaselineCatalog';
import { rasterizeTextLayerToImageData } from '../core/textRasterization';
import { mapCoreStateToView, mapDocumentToView } from '../core/viewModel';
import { createOperationController, isOperationCancelled, type OperationController } from '../core/operation';
import {
  readPersistedOnboardingState,
  validateKeyboardLayoutPreset,
  writePersistedOnboardingState,
  type CoachMarkId,
  type KeyboardLayoutPresetId,
} from '../core/onboardingPolicy';
import { canPersistSensitiveContent, setSensitiveContentModeEnabled } from '../core/privacy';
import { openValidatedExternalUrl } from '../core/networkLinkPolicy';
import {
  createTelemetrySummaryExport,
  DEFAULT_TELEMETRY_STATE,
  readPersistedTelemetryState,
  recordTelemetryEvent as materializeTelemetryLedgerEvent,
  summarizeTelemetryLedger,
  writePersistedTelemetryState,
} from '../core/telemetryPolicy';
import { createVisualDiffReport } from '../core/visualDiff';
import {
  clearPersistedToolShortcutMap,
  createDefaultToolShortcutMap,
  readPersistedToolShortcutMap,
  validateToolShortcutMap,
  writePersistedToolShortcutMap,
  type ShortcutBinding,
} from '../core/shortcutPolicy';
import { ViewportPriorityQueue } from '../core/viewportQueue';
import {
  WORKSPACE_PRESETS,
  readPersistedWorkspaceLayout,
  reorderWorkspacePanel,
  normalizeWorkspaceLayout,
  validateWorkspaceLayout,
  writePersistedWorkspaceLayout,
} from '../core/workspaceLayoutPolicy';
import { desktopBridge } from '../native/desktopBridge';
import type { EditorState } from '../types/editor';
import type { SelectionBounds } from '../core/types';
import {
  guardSessionReplacement,
  type SessionReplacementRequest,
  type UnsavedChangesAction,
} from './sessionReplacement';

let handleCommittedCommand: ((reason: string) => void) | null = null;
let sessionPromptHandler: ((request: SessionReplacementRequest) => Promise<UnsavedChangesAction>) | null = null;

const engine = new EditorEngine(createSeedEditorState(), {
  onCommandCommitted: (reason) => {
    handleCommittedCommand?.(reason);
  },
});

const syncViewState = () => mapCoreStateToView(engine.getState());
const createActiveVisualDiffReport = () => {
  const coreState = engine.getState();
  const documentId = coreState.activeDocumentId;
  const document = documentId ? coreState.documentsById[documentId] : null;
  if (!document) {
    return null;
  }

  const activeRevision = document.revisions[document.activeRevisionIndex] ?? null;
  const previousRevision = document.activeRevisionIndex > 0
    ? document.revisions[document.activeRevisionIndex - 1]
    : null;
  return createVisualDiffReport(previousRevision, activeRevision);
};
const shortcutStorage = () => (typeof window === 'undefined' ? null : window.localStorage);
const initialShortcutRead = readPersistedToolShortcutMap(shortcutStorage());
const initialOnboardingRead = readPersistedOnboardingState(shortcutStorage());
const workspaceLayoutStorage = () => (typeof window === 'undefined' ? null : window.localStorage);
const initialWorkspaceRead = readPersistedWorkspaceLayout(workspaceLayoutStorage());
const telemetryStorage = () => (typeof window === 'undefined' ? null : window.localStorage);
const initialTelemetryRead = readPersistedTelemetryState(telemetryStorage());
if (initialWorkspaceRead.persisted) {
  engine.applyPanelLayout(initialWorkspaceRead.layout.panels);
}

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const boundsIntersect = (a: SelectionBounds, b: SelectionBounds) =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.y < b.y + b.height &&
  a.y + a.height > b.y;

const intersectBounds = (a: SelectionBounds, b: SelectionBounds): SelectionBounds | null => {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  if (right <= x || bottom <= y) {
    return null;
  }

  return {
    x,
    y,
    width: right - x,
    height: bottom - y,
  };
};

const syncDocumentViewState = (previousDocuments: EditorState['documents'], documentId?: string | null) => {
  const coreState = engine.getState();
  const activeDocumentId = coreState.activeDocumentId;
  const activeDocument = activeDocumentId ? coreState.documentsById[activeDocumentId] : null;
  const targetDocumentId = documentId ?? activeDocumentId;
  const targetDocument = targetDocumentId ? coreState.documentsById[targetDocumentId] : null;

  return {
    documents:
      targetDocumentId && targetDocument
        ? previousDocuments.map((document) =>
            document.id === targetDocumentId ? mapDocumentToView(coreState, targetDocumentId) : document,
          )
        : previousDocuments,
    activeDocumentId: coreState.activeDocumentId,
    canUndo: Boolean(activeDocument && activeDocument.activeRevisionIndex > 0),
    canRedo: Boolean(activeDocument && activeDocument.activeRevisionIndex < activeDocument.revisions.length - 1),
  };
};

const resolveSnapshotFilename = (
  documents: EditorState['documents'],
  activeDocumentId: string | null,
  extension: 'lumina' | 'psdlite',
  documentIds?: string[],
) => {
  const uniqueDocumentIds = [...new Set(documentIds ?? [])];
  const targetDocumentId = uniqueDocumentIds[0] ?? activeDocumentId;
  const targetDocument = documents.find((document) => document.id === targetDocumentId);

  if (uniqueDocumentIds.length > 1) {
    return extension === 'lumina' ? 'lumina-session.lumina' : 'lumina-session.psdlite';
  }

  if (targetDocument) {
    return `${targetDocument.name.replace(/\.[^.]+$/, '')}.${extension}`;
  }

  return extension === 'lumina' ? 'lumina-session.lumina' : 'lumina-session.psdlite';
};

const createFallbackReplacementPrompt = async ({ dirtyDocuments, targetLabel }: SessionReplacementRequest) => {
  const discardChanges = window.confirm(
    `You have ${dirtyDocuments.length} unsaved document${dirtyDocuments.length === 1 ? '' : 's'}.\n\n` +
      `Discard those changes and open ${targetLabel}?`,
  );
  return discardChanges ? 'discard' : 'cancel';
};

export const setSessionPromptHandler = (
  handler: ((request: SessionReplacementRequest) => Promise<UnsavedChangesAction>) | null,
) => {
  sessionPromptHandler = handler;
};

export const useEditorStore = create<EditorState>((set, get) => {
  let activeOperationController: OperationController | null = null;
  const autosaveSessionId = getAutosaveSessionId();
  const defaultColorManagement = createDefaultColorManagementState();
  const beginOperation = (label: string) => {
    activeOperationController?.cancel();
    const controller = createOperationController(label, (progress) => {
      set({
        activeOperation: {
          ...progress,
          cancellable: true,
        },
      });
    });
    activeOperationController = controller;
    controller.signal.report('Starting', 0);
    return controller;
  };
  const finishOperation = (controller: OperationController) => {
    if (activeOperationController === controller) {
      activeOperationController = null;
      set({ activeOperation: null });
    }
  };
  const viewportQueue = new ViewportPriorityQueue((job) => {
    job.signal.throwIfCancelled();
    engine.setViewport(job.documentId, job.viewport);
    set((state) => ({
      ...syncDocumentViewState(state.documents, job.documentId),
      viewportQueue: {
        pending: viewportQueue.getPendingCount(),
      },
    }));
  });

  handleCommittedCommand = (reason) => {
    const recorder = get().actionRecorder;
    if (!recorder.isRecording) {
      return;
    }

    set((state) => ({
      actionRecorder: {
        ...state.actionRecorder,
        commands: [...state.actionRecorder.commands, reason],
      },
    }));
  };

  return {
  ...syncViewState(),
  lastError: null,
  performanceMetrics: {
    lastFrameMs: 0,
    averageFrameMs: 0,
    jankCount: 0,
    longFrameCount: 0,
    estimatedMemoryMb: 0,
    tileCount: 0,
    shell: desktopBridge.kind,
    compositePath: 'cpu',
    brushPreviewPath: 'cpu',
    shaderCompileMs: 0,
    brushPreviewMs: 0,
    previewLodTier: 'full',
  },
  autosave: {
    sessionId: autosaveSessionId,
    lastSavedAt: null,
    lastError: null,
    skippedReason: null,
    byteLength: 0,
    pending: false,
    intervalMs: AUTOSAVE_INTERVAL_MS,
    availableRecoveries: [],
  },
  activeOperation: null,
  exportContract: {
    lastReport: null,
    history: [],
  },
  visualDiff: {
    activeReport: null,
  },
  viewportQueue: {
    pending: 0,
  },
  actionRecorder: {
    isRecording: false,
    commands: [],
  },
  privacy: {
    sensitiveContentMode: false,
    persistentRecoveryAllowed: true,
    diskTileCacheAllowed: true,
  },
  networkSecurity: {
    openedCount: 0,
    lastOpenedUrl: null,
    lastBlockedUrl: null,
    lastBlockedReason: null,
  },
  colorManagement: defaultColorManagement,
  shortcutSettings: {
    toolShortcuts: initialShortcutRead.map,
    validation: initialShortcutRead.validation,
    lastError: initialShortcutRead.error,
    persisted: initialShortcutRead.persisted,
  },
  onboarding: {
    state: initialOnboardingRead.state,
    wizardOpen: !initialOnboardingRead.state.wizardCompleted && !initialOnboardingRead.state.dontShowAgain,
    persisted: initialOnboardingRead.persisted,
    lastError: initialOnboardingRead.error,
    presetValidation: validateKeyboardLayoutPreset(initialOnboardingRead.state.selectedKeyboardLayout).validation,
  },
  telemetry: {
    state: initialTelemetryRead.state,
    events: [],
    summary: summarizeTelemetryLedger([]),
    persisted: initialTelemetryRead.persisted,
    lastError: initialTelemetryRead.error,
  },
  workspaceLayout: {
    layout: initialWorkspaceRead.layout,
    validation: initialWorkspaceRead.validation,
    lastError: initialWorkspaceRead.error,
    persisted: initialWorkspaceRead.persisted,
  },

  setActiveTool: (tool) => {
    if (!isToolRuntimeSupported(tool)) {
      set({ lastError: resolveUnsupportedToolMessage(tool) });
      return;
    }

    engine.setActiveTool(tool);
    set({ ...syncViewState(), lastError: null });
  },

  setToolShortcut: (tool, shortcut) => {
    const normalizedShortcut = shortcut
      ? ({
          ...shortcut,
          key: shortcut.key.length === 1 ? shortcut.key.toLowerCase() : shortcut.key.toLowerCase(),
        } satisfies ShortcutBinding)
      : null;
    const nextMap = {
      ...get().shortcutSettings.toolShortcuts,
      [tool]: normalizedShortcut,
    };
    const validation = validateToolShortcutMap(nextMap);
    if (!validation.passed) {
      const message = validation.failures[0]?.message ?? 'Shortcut map failed validation.';
      set((state) => ({
        lastError: message,
        shortcutSettings: {
          ...state.shortcutSettings,
          validation,
          lastError: message,
        },
      }));
      return false;
    }

    const persisted = writePersistedToolShortcutMap(shortcutStorage(), nextMap);
    set((state) => ({
      lastError: null,
      shortcutSettings: {
        ...state.shortcutSettings,
        toolShortcuts: nextMap,
        validation,
        lastError: null,
        persisted,
      },
    }));
    return true;
  },

  resetToolShortcuts: () => {
    clearPersistedToolShortcutMap(shortcutStorage());
    const toolShortcuts = createDefaultToolShortcutMap();
    const validation = validateToolShortcutMap(toolShortcuts);
    const nextOnboardingState = {
      ...get().onboarding.state,
      selectedKeyboardLayout: 'lumina' as const,
    };
    const onboardingPersisted = writePersistedOnboardingState(shortcutStorage(), nextOnboardingState);
    set((state) => ({
      lastError: null,
      shortcutSettings: {
        ...state.shortcutSettings,
        toolShortcuts,
        validation,
        lastError: null,
        persisted: false,
      },
      onboarding: {
        ...state.onboarding,
        state: nextOnboardingState,
        persisted: onboardingPersisted,
        lastError: null,
        presetValidation: validation,
      },
    }));
  },

  applyKeyboardLayoutPreset: (presetId: KeyboardLayoutPresetId) => {
    const { map, validation } = validateKeyboardLayoutPreset(presetId);
    if (!validation.passed) {
      const message = validation.failures[0]?.message ?? 'Keyboard layout preset failed validation.';
      set((state) => ({
        lastError: message,
        onboarding: {
          ...state.onboarding,
          lastError: message,
          presetValidation: validation,
        },
        shortcutSettings: {
          ...state.shortcutSettings,
          validation,
          lastError: message,
        },
      }));
      return false;
    }

    const persistedShortcuts = writePersistedToolShortcutMap(shortcutStorage(), map);
    const nextOnboardingState = {
      ...get().onboarding.state,
      selectedKeyboardLayout: presetId,
    };
    const persistedOnboarding = writePersistedOnboardingState(shortcutStorage(), nextOnboardingState);
    set((state) => ({
      lastError: null,
      onboarding: {
        ...state.onboarding,
        state: nextOnboardingState,
        persisted: persistedOnboarding,
        lastError: null,
        presetValidation: validation,
      },
      shortcutSettings: {
        ...state.shortcutSettings,
        toolShortcuts: map,
        validation,
        lastError: null,
        persisted: persistedShortcuts,
      },
    }));
    get().recordTelemetryEvent('shortcut.layout-changed', { layout: presetId });
    return true;
  },

  completeOnboarding: (options) => {
    const nextOnboardingState = {
      ...get().onboarding.state,
      wizardCompleted: true,
      dontShowAgain: Boolean(options?.dontShowAgain),
    };
    const persisted = writePersistedOnboardingState(shortcutStorage(), nextOnboardingState);
    set((state) => ({
      onboarding: {
        ...state.onboarding,
        state: nextOnboardingState,
        wizardOpen: false,
        persisted,
        lastError: null,
      },
    }));
  },

  reopenOnboarding: () => {
    set((state) => ({
      onboarding: {
        ...state.onboarding,
        wizardOpen: true,
        lastError: null,
      },
    }));
  },

  dismissCoachMark: (coachMarkId: CoachMarkId, options) => {
    const nextOnboardingState = {
      ...get().onboarding.state,
      coachMarksEnabled: options?.disableAll ? false : get().onboarding.state.coachMarksEnabled,
      dismissedCoachMarks: Array.from(new Set([...get().onboarding.state.dismissedCoachMarks, coachMarkId])),
    };
    const persisted = writePersistedOnboardingState(shortcutStorage(), nextOnboardingState);
    set((state) => ({
      onboarding: {
        ...state.onboarding,
        state: nextOnboardingState,
        persisted,
        lastError: null,
      },
    }));
  },

  setTelemetryOptIn: (enabled) => {
    const nextTelemetryState = {
      ...DEFAULT_TELEMETRY_STATE,
      optedIn: enabled,
      provider: enabled ? ('self-hosted-pending' as const) : ('none' as const),
    };
    const persisted = writePersistedTelemetryState(telemetryStorage(), nextTelemetryState);
    const message = persisted || telemetryStorage() === null ? null : 'Telemetry preferences could not be persisted.';
    set((state) => ({
      lastError: message,
      telemetry: {
        ...state.telemetry,
        state: nextTelemetryState,
        persisted,
        lastError: message,
      },
    }));
  },

  recordTelemetryEvent: (name, payload = {}) => {
    set((state) => {
      const result = materializeTelemetryLedgerEvent(
        state.telemetry.state,
        state.telemetry.events,
        { name, payload },
      );
      if (!result.recorded) {
        return {};
      }

      return {
        telemetry: {
          ...state.telemetry,
          events: result.events,
          summary: summarizeTelemetryLedger(result.events),
          lastError: null,
        },
      };
    });
  },

  exportTelemetrySummary: () => JSON.stringify(createTelemetrySummaryExport(get().telemetry.events), null, 2),

  applyWorkspacePreset: (presetId) => {
    const preset = WORKSPACE_PRESETS[presetId];
    if (!preset) {
      set({ lastError: `Unknown workspace preset: ${presetId}` });
      return false;
    }

    const validation = validateWorkspaceLayout(preset);
    if (!validation.passed) {
      const message = validation.failures[0] ?? 'Workspace layout failed validation.';
      set((state) => ({
        lastError: message,
        workspaceLayout: {
          ...state.workspaceLayout,
          validation,
          lastError: message,
        },
      }));
      return false;
    }

    engine.applyPanelLayout(preset.panels);
    const persisted = writePersistedWorkspaceLayout(workspaceLayoutStorage(), preset);
    set({
      ...syncViewState(),
      lastError: null,
      workspaceLayout: {
        layout: preset,
        validation,
        lastError: null,
        persisted,
      },
    });
    get().recordTelemetryEvent('workspace.preset-changed', {
      preset: presetId,
      panelCount: Object.keys(preset.panels).length,
    });
    return true;
  },

  reorderWorkspacePanel: (panelId, targetPanelId) => {
    const nextLayout = reorderWorkspacePanel(get().workspaceLayout.layout, panelId, targetPanelId);
    const validation = validateWorkspaceLayout(nextLayout);
    if (!validation.passed) {
      const message = validation.failures[0] ?? 'Workspace layout failed validation.';
      set((state) => ({
        lastError: message,
        workspaceLayout: {
          ...state.workspaceLayout,
          validation,
          lastError: message,
        },
      }));
      return false;
    }

    engine.applyPanelLayout(nextLayout.panels);
    const persisted = writePersistedWorkspaceLayout(workspaceLayoutStorage(), nextLayout);
    set({
      ...syncViewState(),
      lastError: null,
      workspaceLayout: {
        layout: nextLayout,
        validation,
        lastError: null,
        persisted,
      },
    });
    return true;
  },

  setPrimaryColor: (color) => {
    engine.setPrimaryColor(color);
    set(syncViewState());
  },

  setSecondaryColor: (color) => {
    engine.setSecondaryColor(color);
    set(syncViewState());
  },

  setBrushSettings: (settings) => {
    engine.setBrushSettings(settings);
    set(syncViewState());
  },

  setTextToolMode: (mode) => {
    engine.setTextToolMode(mode);
    set(syncViewState());
  },

  setShapePrimitive: (primitive) => {
    engine.setShapePrimitive(primitive);
    set(syncViewState());
  },

  setMagicWandTolerance: (tolerance) => {
    engine.setMagicWandTolerance(tolerance);
    set(syncViewState());
  },

  setGradientReverse: (reverse) => {
    engine.setGradientReverse(reverse);
    set(syncViewState());
  },

  setBackgroundRemovalTolerance: (tolerance) => {
    engine.setBackgroundRemovalTolerance(tolerance);
    set(syncViewState());
  },

  setDisplayProfileOverride: (profile) => {
    set((state) => ({
      colorManagement: updateDisplayProfileOverride(state.colorManagement, profile),
    }));
  },

  requestSoftProof: (request) => {
    set((state) => {
      const colorManagement = requestSoftProofState(state.colorManagement, request);
      return {
        colorManagement,
        lastError: request.requested === false ? state.lastError : colorManagement.softProof.warning,
      };
    });
  },

  updateShapeLayer: (layerId, settings) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.updateShapeLayer(activeDocumentId, layerId, settings);
    set(syncViewState());
  },

  replaceShapePath: (layerId, path) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.replaceShapePath(activeDocumentId, layerId, path);
    set(syncViewState());
  },

  replaceVectorMaskPath: (layerId, path) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.replaceVectorMaskPath(activeDocumentId, layerId, path);
    set(syncViewState());
  },

  replacePendingPath: (path) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.replacePendingPath(activeDocumentId, path);
    set(syncViewState());
  },

  commitPendingPath: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.commitPendingPath(activeDocumentId);
    set(syncViewState());
  },

  clearPendingPath: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.clearPendingPath(activeDocumentId);
    set(syncViewState());
  },

  createDocument: (name, width, height) => {
    engine.createDocument(name, width, height);
    set(syncViewState());
    get().recordTelemetryEvent('document.created', {
      width,
      height,
    });
  },

  createTextLayerAt: (point, text, options) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return null;
    }

    const createdLayerId = engine.createTextLayerAt(activeDocumentId, point, text, options);
    set(syncViewState());
    return createdLayerId;
  },

  importImageAsDocument: async (file) => {
    const operation = beginOperation(`Import image ${file.name}`);
    try {
      const asset = await readImageFile(file, { signal: operation.signal });
      operation.signal.throwIfCancelled();
      engine.importImageDocument(asset.name, asset.width, asset.height, asset.dataUrl);
      operation.signal.report('Image document opened', 1);
      set({ ...syncViewState(), lastError: null });
      get().recordTelemetryEvent('document.imported', {
        format: 'raster',
        width: asset.width,
        height: asset.height,
      });
      return true;
    } catch (error) {
      if (isOperationCancelled(error)) {
        set({ lastError: null });
        return false;
      }

      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'Image import failed' });
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  importPsdAsDocument: async (file) => {
    const operation = beginOperation(`Inspect PSD ${file.name}`);
    try {
      const asset = await readPsdFile(file, { signal: operation.signal });
      operation.signal.throwIfCancelled();
      engine.importPsdShellDocument(
        asset.name,
        asset.width,
        asset.height,
        asset.formatLabel,
        asset.colorModeLabel,
        asset.depth,
        asset.channels,
        asset.resolution,
        asset.hasLayerAndMaskData,
        [
          `Layer count estimate: ${asset.layerCountEstimate ?? 'not present'}`,
          `Sections: color ${asset.sectionByteLengths.colorModeData} B, resources ${asset.sectionByteLengths.imageResources} B, layer/mask ${asset.sectionByteLengths.layerAndMask} B`,
          asset.mergedAlphaChannel ? 'Merged alpha channel flag detected' : 'No merged alpha channel flag detected',
          ...asset.unsupportedFeatureSummary,
        ],
      );
      operation.signal.report('PSD metadata shell opened', 1);
      set({ ...syncViewState(), lastError: null });
      get().recordTelemetryEvent('document.imported', {
        format: asset.formatLabel.toLowerCase(),
        width: asset.width,
        height: asset.height,
      });
      return true;
    } catch (error) {
      if (isOperationCancelled(error)) {
        set({ lastError: null });
        return false;
      }

      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'PSD import failed' });
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  importTiffAsDocument: async (file) => {
    const operation = beginOperation(`Inspect TIFF ${file.name}`);
    try {
      const asset = await readTiffFile(file, { signal: operation.signal });
      operation.signal.throwIfCancelled();
      engine.importTiffShellDocument(
        asset.name,
        asset.width,
        asset.height,
        asset.colorModeLabel,
        asset.bitDepth,
        asset.samplesPerPixel,
        asset.compressionLabel,
        asset.resolution,
        asset.pages,
        asset.bigTiff,
        asset.pageSummaries
          .slice(0, 4)
          .map((page) => `Page ${page.index}: ${page.width ?? '?'}x${page.height ?? '?'} ${page.colorModeLabel} ${page.bitDepth ?? 8}-bit ${page.compressionLabel}`),
      );
      operation.signal.report('TIFF metadata shell opened', 1);
      set({ ...syncViewState(), lastError: null });
      get().recordTelemetryEvent('document.imported', {
        format: asset.bigTiff ? 'bigtiff' : 'tiff',
        width: asset.width,
        height: asset.height,
        pages: asset.pages,
      });
      return true;
    } catch (error) {
      if (isOperationCancelled(error)) {
        set({ lastError: null });
        return false;
      }

      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'TIFF import failed' });
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  saveProject: async (options) => {
    const operation = beginOperation('Save session snapshot');
    const documentIds = [...new Set(options?.documentIds ?? [get().activeDocumentId].filter((documentId): documentId is string => Boolean(documentId)))];
    const fallbackName = resolveSnapshotFilename(get().documents, get().activeDocumentId, 'lumina', documentIds);
    try {
      operation.signal.report('Serializing signed snapshot', 0.25);
      operation.signal.throwIfCancelled();
      const saved = await downloadProjectFile(engine.getState(), fallbackName);
      operation.signal.throwIfCancelled();
      if (!saved) {
        return false;
      }

      operation.signal.report('Marking documents saved', 0.9);
      engine.markDocumentsSaved(documentIds);
      set({ ...syncViewState(), lastError: null });
      operation.signal.report('Save complete', 1);
      return true;
    } catch (error) {
      if (isOperationCancelled(error)) {
        set({ lastError: null });
        return false;
      }

      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'Save failed' });
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  savePsdLite: async (options) => {
    const operation = beginOperation('Save JSON snapshot');
    const documentIds = [...new Set(options?.documentIds ?? [get().activeDocumentId].filter((documentId): documentId is string => Boolean(documentId)))];
    const fallbackName = resolveSnapshotFilename(get().documents, get().activeDocumentId, 'psdlite', documentIds);
    try {
      operation.signal.report('Serializing signed JSON snapshot', 0.25);
      operation.signal.throwIfCancelled();
      const saved = await downloadPsdLiteFile(engine.getState(), fallbackName);
      operation.signal.throwIfCancelled();
      if (!saved) {
        return false;
      }

      engine.markDocumentsSaved(documentIds);
      set({ ...syncViewState(), lastError: null });
      operation.signal.report('Save complete', 1);
      return true;
    } catch (error) {
      if (isOperationCancelled(error)) {
        set({ lastError: null });
        return false;
      }

      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'JSON snapshot save failed' });
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  openProjectFile: async (file) => {
    const operation = beginOperation(`Open session snapshot ${file.name}`);
    try {
      const allowed = await guardSessionReplacement({
        documents: get().documents,
        targetLabel: file.name,
        onPrompt: (request) => (sessionPromptHandler ?? createFallbackReplacementPrompt)(request),
        onSave: (documentIds) => get().saveProject({ documentIds }),
      });
      if (!allowed) {
        return false;
      }

      const state = await readProjectFile(file, { signal: operation.signal });
      operation.signal.throwIfCancelled();
      engine.replaceState(state);
      set({ ...syncViewState(), lastError: null });
      operation.signal.report('Snapshot opened', 1);
      return true;
    } catch (error) {
      if (isOperationCancelled(error)) {
        set({ lastError: null });
        return false;
      }

      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'Session snapshot open failed' });
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  openPsdLiteFile: async (file) => {
    const operation = beginOperation(`Open JSON snapshot ${file.name}`);
    try {
      const allowed = await guardSessionReplacement({
        documents: get().documents,
        targetLabel: file.name,
        onPrompt: (request) => (sessionPromptHandler ?? createFallbackReplacementPrompt)(request),
        onSave: (documentIds) => get().saveProject({ documentIds }),
      });
      if (!allowed) {
        return false;
      }

      const state = await readPsdLiteFile(file, { signal: operation.signal });
      operation.signal.throwIfCancelled();
      engine.replaceState(state);
      set({ ...syncViewState(), lastError: null });
      operation.signal.report('JSON snapshot opened', 1);
      return true;
    } catch (error) {
      if (isOperationCancelled(error)) {
        set({ lastError: null });
        return false;
      }

      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'JSON snapshot open failed' });
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  setActiveDocument: (id) => {
    engine.setActiveDocument(id);
    set(syncViewState());
  },

  closeDocument: (id) => {
    engine.closeDocument(id);
    set(syncViewState());
  },

  setZoom: (docId, zoom) => {
    viewportQueue.enqueue(docId, { zoom });
    set((state) => ({
      viewportQueue: {
        ...state.viewportQueue,
        pending: viewportQueue.getPendingCount(),
      },
    }));
  },

  setViewport: (docId, viewport) => {
    viewportQueue.enqueue(docId, viewport);
    set((state) => ({
      viewportQueue: {
        ...state.viewportQueue,
        pending: viewportQueue.getPendingCount(),
      },
    }));
  },

  setActiveEditTarget: (target) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.setActiveEditTarget(activeDocumentId, target);
    set(syncViewState());
  },

  beginLayerResizeInteraction: (layerId, handle, point) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.beginLayerResizeInteraction(activeDocumentId, layerId, handle, point);
    set((state) => syncDocumentViewState(state.documents));
  },

  toggleLayerVisibility: (docId, layerId) => {
    const activeDocument = get().documents.find((document) => document.id === docId);
    const targetLayer = activeDocument?.layers.find((layer) => layer.id === layerId);
    if (activeDocument && targetLayer && activeDocument.selectedLayerIds.includes(layerId) && activeDocument.selectedLayerIds.length > 1) {
      engine.setLayerVisibilityMany(docId, activeDocument.selectedLayerIds, !targetLayer.visible);
    } else {
      engine.toggleLayerVisibility(docId, layerId);
    }
    set(syncViewState());
  },

  toggleLayerLock: (docId, layerId) => {
    const activeDocument = get().documents.find((document) => document.id === docId);
    const targetLayer = activeDocument?.layers.find((layer) => layer.id === layerId);
    if (activeDocument && targetLayer && activeDocument.selectedLayerIds.includes(layerId) && activeDocument.selectedLayerIds.length > 1) {
      engine.setLayerLockMany(docId, activeDocument.selectedLayerIds, !targetLayer.locked);
    } else {
      engine.toggleLayerLock(docId, layerId);
    }
    set(syncViewState());
  },

  setActiveLayer: (docId, layerId, options) => {
    engine.setActiveLayer(docId, layerId, options);
    set(syncViewState());
  },

  setSelectedLayers: (layerIds, activeLayerId) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.setSelectedLayers(activeDocumentId, layerIds, activeLayerId);
    set(syncViewState());
  },

  reorderLayers: (docId, fromIndex, toIndex) => {
    engine.reorderLayers(docId, fromIndex, toIndex);
    set(syncViewState());
  },

  moveLayerInTree: (layerId, targetParentId, targetIndex) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.moveLayerInTree(activeDocumentId, layerId, targetParentId, targetIndex);
    set(syncViewState());
  },

  addLayer: (docId, kind = 'raster') => {
    engine.addLayer(docId, kind);
    set(syncViewState());
  },

  duplicateActiveLayer: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.duplicateActiveLayer(activeDocumentId);
    set(syncViewState());
  },

  anchorFloatingSelection: async () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    const document = get().documents.find((entry) => entry.id === activeDocumentId);
    const floatingLayer = document?.layers.find(
      (layer) => layer.id === document.activeLayerId && layer.isFloatingSelection && layer.floatingSelectionSourceLayerId,
    );
    if (!document || !floatingLayer?.floatingSelectionSourceLayerId) {
      return;
    }

    const mergedSourceImageDataUrl = await mergeFloatingSelectionIntoSource(
      document,
      floatingLayer.floatingSelectionSourceLayerId,
      floatingLayer.id,
    );
    if (!mergedSourceImageDataUrl) {
      return;
    }

    engine.anchorFloatingSelection(activeDocumentId, floatingLayer.id, mergedSourceImageDataUrl);
    set(syncViewState());
  },

  groupActiveLayer: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.groupActiveLayer(activeDocumentId);
    set(syncViewState());
  },

  ungroupActiveLayer: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.ungroupActiveLayer(activeDocumentId);
    set(syncViewState());
  },

  toggleGroupExpanded: (layerId) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.toggleGroupExpanded(activeDocumentId, layerId);
    set(syncViewState());
  },

  deleteLayer: (docId, layerId) => {
    const activeDocument = get().documents.find((document) => document.id === docId);
    if (!layerId && activeDocument && activeDocument.selectedLayerIds.length > 1) {
      engine.deleteSelectedLayers(docId);
    } else {
      engine.deleteLayer(docId, layerId);
    }
    set(syncViewState());
  },

  selectAll: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.selectAll(activeDocumentId);
    set(syncViewState());
  },

  clearSelection: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.clearSelection(activeDocumentId);
    set(syncViewState());
  },

  invertSelection: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.invertSelection(activeDocumentId);
    set(syncViewState());
  },

  selectActiveLayerBounds: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.selectLayerBounds(activeDocumentId);
    set(syncViewState());
  },

  setSelectionFeather: (value) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.setSelectionFeather(activeDocumentId, value);
    set(syncViewState());
  },

  setSelectionCombineMode: (mode) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.setSelectionCombineMode(activeDocumentId, mode);
    set(syncViewState());
  },

  toggleQuickMask: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.toggleQuickMask(activeDocumentId);
    set(syncViewState());
  },

  expandSelection: (amount) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.expandSelection(activeDocumentId, amount);
    set(syncViewState());
  },

  contractSelection: (amount) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.contractSelection(activeDocumentId, amount);
    set(syncViewState());
  },

  createMaskFromSelection: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.createMaskFromSelection(activeDocumentId);
    set(syncViewState());
  },

  selectFromActiveMask: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.selectFromActiveMask(activeDocumentId);
    set(syncViewState());
  },

  magicWandSelect: async (point) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    const document = get().documents.find((entry) => entry.id === activeDocumentId);
    if (!document) {
      return;
    }

    const region = await buildMagicWandSelectionRegion(document, point, get().toolPresets.magicWandTolerance);
    if (!region) {
      return;
    }

    engine.applySelectionRegion(activeDocumentId, region, 'Magic Wand Selection');
    set(syncViewState());
  },

  removeBackgroundFromActiveLayer: async () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    const document = get().documents.find((entry) => entry.id === activeDocumentId);
    const layerId = document?.activeLayerId;
    if (!document || !layerId) {
      return;
    }

    const result = await removeBackgroundFromLayer(document, layerId, get().toolPresets.backgroundRemovalTolerance);
    if (!result) {
      return;
    }

    engine.replaceRasterLayerImageData(activeDocumentId, layerId, result.imageDataUrl, 'Remove Background');
    set(syncViewState());
  },

  cropToSelection: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.cropToSelection(activeDocumentId);
    set(syncViewState());
  },

  commitPendingCrop: async () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    const document = get().documents.find((entry) => entry.id === activeDocumentId);
    const cropBounds = document?.cropPreview;
    if (!document || !cropBounds) {
      return;
    }

    const preparedRasterLayers: Array<{
      layerId: string;
      imageDataUrl: string;
      transform: { x: number; y: number; width: number; height: number; rotation: number };
    }> = [];
    const removedLayerIds: string[] = [];

    for (const layer of document.layers) {
      if (layer.kind !== 'raster' || layer.locked || layer.name === 'Background') {
        continue;
      }

      const layerBounds = {
        x: layer.transform.x,
        y: layer.transform.y,
        width: layer.transform.width,
        height: layer.transform.height,
      };
      if (!boundsIntersect(layerBounds, cropBounds)) {
        removedLayerIds.push(layer.id);
        continue;
      }

      const visibleBounds = intersectBounds(layerBounds, cropBounds);
      if (!visibleBounds) {
        removedLayerIds.push(layer.id);
        continue;
      }

      const editableCanvas = await renderEditableRasterLayerToCanvas(document, layer.id);
      if (!editableCanvas) {
        continue;
      }

      const croppedCanvas = createCanvas(visibleBounds.width, visibleBounds.height);
      const croppedContext = croppedCanvas.getContext('2d');
      if (!croppedContext) {
        continue;
      }

      croppedContext.drawImage(
        editableCanvas,
        visibleBounds.x - layer.transform.x,
        visibleBounds.y - layer.transform.y,
        visibleBounds.width,
        visibleBounds.height,
        0,
        0,
        visibleBounds.width,
        visibleBounds.height,
      );

      preparedRasterLayers.push({
        layerId: layer.id,
        imageDataUrl: croppedCanvas.toDataURL('image/png'),
        transform: {
          x: visibleBounds.x - cropBounds.x,
          y: visibleBounds.y - cropBounds.y,
          width: visibleBounds.width,
          height: visibleBounds.height,
          rotation: 0,
        },
      });
    }

    engine.commitPreparedCrop(activeDocumentId, cropBounds, preparedRasterLayers, removedLayerIds);
    set(syncViewState());
  },

  cancelPendingCrop: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.cancelPendingCrop(activeDocumentId);
    set(syncViewState());
  },

  updateAdjustmentLayer: (layerId, settings) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.updateAdjustmentLayer(activeDocumentId, layerId, settings);
    set(syncViewState());
  },

  updateLayerTransform: (layerId, transform) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.updateLayerTransform(activeDocumentId, layerId, transform);
    set(syncViewState());
  },

  updateLayerAppearance: (layerId, appearance) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    const activeDocument = get().documents.find((document) => document.id === activeDocumentId);
    if (activeDocument && activeDocument.selectedLayerIds.includes(layerId) && activeDocument.selectedLayerIds.length > 1) {
      engine.updateLayerAppearanceMany(activeDocumentId, activeDocument.selectedLayerIds, appearance);
    } else {
      engine.updateLayerAppearance(activeDocumentId, layerId, appearance);
    }
    set(syncViewState());
  },

  updateLayerEffects: (layerId, effects) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.updateLayerEffects(activeDocumentId, layerId, effects);
    set(syncViewState());
  },

  updateLayerMask: (layerId, mask) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.updateLayerMask(activeDocumentId, layerId, mask);
    set(syncViewState());
  },

  updateTextLayer: (layerId, settings) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.updateTextLayer(activeDocumentId, layerId, settings);
    set(syncViewState());
  },

  rasterizeTextLayer: (layerId) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return false;
    }

    const document = get().documents.find((entry) => entry.id === activeDocumentId);
    const layer = document?.layers.find((entry) => entry.id === layerId);
    if (!document || !layer || layer.kind !== 'text' || layer.locked) {
      set({ lastError: 'Only unlocked text layers can be rasterized.' });
      return false;
    }

    try {
      const result = rasterizeTextLayerToImageData(
        layer,
        createCanvas,
        typeof window === 'undefined' ? 1 : window.devicePixelRatio,
      );
      if (!result) {
        set({ lastError: 'Text rasterize failed because a drawing canvas was unavailable.' });
        return false;
      }

      engine.rasterizeTextLayer(activeDocumentId, layerId, result.imageDataUrl, result.transform);
      set({ ...syncViewState(), lastError: null });
      return true;
    } catch (error) {
      set({ lastError: error instanceof Error ? error.message : 'Text rasterize failed.' });
      return false;
    }
  },

  beginCanvasInteraction: (point, hitLayerId, options) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.beginCanvasInteraction(activeDocumentId, point, hitLayerId, options);
    set((state) => syncDocumentViewState(state.documents));
  },

  updateCanvasInteraction: (point, options) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.updateCanvasInteraction(activeDocumentId, point, options?.screenPoint, options?.pressure);
    set((state) => syncDocumentViewState(state.documents));
  },

  endCanvasInteraction: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    const coreDocument = engine.getState().documentsById[activeDocumentId];
    const interaction = coreDocument?.view.interaction;
    const pendingPixelMove =
      interaction?.mode === 'moveSelection' && interaction.target === 'pixels' && interaction.layerId
        ? {
            layerId: interaction.layerId,
            deltaX: interaction.current.x - interaction.origin.x,
            deltaY: interaction.current.y - interaction.origin.y,
          }
        : null;

    engine.endCanvasInteraction(activeDocumentId);
    set((state) => syncDocumentViewState(state.documents));

    if (!pendingPixelMove || (pendingPixelMove.deltaX === 0 && pendingPixelMove.deltaY === 0)) {
      return;
    }

    const document = get().documents.find((entry) => entry.id === activeDocumentId);
    if (!document) {
      return;
    }

    void moveSelectedPixelsOnLayer(
      document,
      pendingPixelMove.layerId,
      pendingPixelMove.deltaX,
      pendingPixelMove.deltaY,
    )
      .then((imageDataUrl) => {
        if (!imageDataUrl) {
          return;
        }

        engine.promoteMovedSelectionToFloatingLayer(
          activeDocumentId,
          pendingPixelMove.layerId,
          imageDataUrl.sourceImageDataUrl,
          imageDataUrl.floatingImageDataUrl,
          imageDataUrl.floatingBounds,
        );
        set(syncViewState());
      })
      .catch(() => {
        // Keep the translated selection even if pixel bake fails.
      });
  },

  clearError: () => {
    set({ ...syncViewState(), lastError: null });
  },

  refreshRecoverySnapshots: async () => {
    try {
      const records = await listAutosaveSnapshots();
      set((state) => ({
        autosave: {
          ...state.autosave,
          availableRecoveries: records.map((record) => ({
            id: record.id,
            sessionId: record.sessionId,
            savedAt: record.savedAt,
            byteLength: record.byteLength,
            documentCount: record.documentCount,
            activeDocumentName: record.activeDocumentName,
          })),
          lastError: null,
        },
      }));
    } catch (error) {
      set((state) => ({
        autosave: {
          ...state.autosave,
          lastError: error instanceof Error ? error.message : 'Recovery scan failed',
        },
      }));
    }
  },

  restoreRecoverySnapshot: async (id) => {
    const operation = beginOperation('Restore autosave recovery');
    try {
      operation.signal.report('Loading recovery snapshots', 0.2);
      const records = await listAutosaveSnapshots();
      operation.signal.throwIfCancelled();
      const record = records.find((entry) => entry.id === id);
      if (!record) {
        throw new Error('Recovery snapshot is no longer available');
      }

      operation.signal.report('Validating recovery checksum', 0.55);
      const state = readAutosaveSnapshotState(record);
      operation.signal.throwIfCancelled();
      engine.replaceState(state);
      await deleteAutosaveSnapshot(id);
      const remaining = await listAutosaveSnapshots();
      set({
        ...syncViewState(),
        lastError: null,
        autosave: {
          ...get().autosave,
          availableRecoveries: remaining.map((entry) => ({
            id: entry.id,
            sessionId: entry.sessionId,
            savedAt: entry.savedAt,
            byteLength: entry.byteLength,
            documentCount: entry.documentCount,
            activeDocumentName: entry.activeDocumentName,
          })),
        },
      });
      operation.signal.report('Recovery restored', 1);
      return true;
    } catch (error) {
      if (!isOperationCancelled(error)) {
        set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'Recovery restore failed' });
      }
      return false;
    } finally {
      finishOperation(operation);
    }
  },

  dismissRecoverySnapshot: async (id) => {
    try {
      await deleteAutosaveSnapshot(id);
      await get().refreshRecoverySnapshots();
    } catch (error) {
      set((state) => ({
        autosave: {
          ...state.autosave,
          lastError: error instanceof Error ? error.message : 'Recovery dismiss failed',
        },
      }));
    }
  },

  cancelActiveOperation: () => {
    activeOperationController?.cancel();
    activeOperationController = null;
    set({ activeOperation: null });
  },

  setPerformanceMetrics: (metrics) => {
    set((state) => ({
      performanceMetrics: {
        ...state.performanceMetrics,
        ...metrics,
      },
    }));
  },

  writeRecoverySnapshot: async () => {
    if (get().autosave.pending) {
      return false;
    }

    set((state) => ({
      autosave: {
        ...state.autosave,
        pending: true,
        lastError: null,
      },
    }));

    try {
      const result = await writeAutosaveSnapshot(engine.getState(), autosaveSessionId, {
        sensitiveContentMode: get().privacy.sensitiveContentMode,
      });
      set((state) => ({
        autosave: {
          ...state.autosave,
          sessionId: result.sessionId,
          pending: false,
          lastSavedAt: result.savedAt,
          lastError: null,
          skippedReason: result.skippedReason,
          byteLength: result.byteLength,
        },
      }));
      get().recordTelemetryEvent('recovery.snapshot-written', {
        ok: result.ok,
        byteLength: result.byteLength,
      });
      return result.ok;
    } catch (error) {
      set((state) => ({
        autosave: {
          ...state.autosave,
          pending: false,
          lastError: error instanceof Error ? error.message : 'Autosave failed',
        },
      }));
      return false;
    }
  },

  toggleActionRecording: () => {
    set((state) => ({
      actionRecorder: {
        isRecording: !state.actionRecorder.isRecording,
        commands: state.actionRecorder.isRecording ? state.actionRecorder.commands : [],
      },
    }));
  },

  clearRecordedActions: () => {
    set((state) => ({
      actionRecorder: {
        ...state.actionRecorder,
        commands: [],
      },
    }));
  },

  setSensitiveContentMode: async (enabled) => {
    setSensitiveContentModeEnabled(enabled);
    if (enabled) {
      await purgeAutosaveSnapshots();
    }
    const canPersist = canPersistSensitiveContent(enabled);
    set((state) => ({
      privacy: {
        sensitiveContentMode: enabled,
        persistentRecoveryAllowed: canPersist,
        diskTileCacheAllowed: canPersist,
      },
      autosave: {
        ...state.autosave,
        availableRecoveries: enabled ? [] : state.autosave.availableRecoveries,
        skippedReason: enabled
          ? 'Sensitive content mode is on; recovery snapshots are not written to persistent storage.'
          : state.autosave.skippedReason,
      },
    }));
    get().recordTelemetryEvent('privacy.sensitive-mode-toggled', { enabled });
  },

  openExternalUrl: async (url) => {
    const result = await openValidatedExternalUrl(url, (normalizedUrl) => desktopBridge.openExternalUrl(normalizedUrl));
    if (!result.ok) {
      set((state) => ({
        lastError: result.userMessage,
        networkSecurity: {
          ...state.networkSecurity,
          lastBlockedUrl: result.sanitizedUrl,
          lastBlockedReason: result.userMessage,
        },
      }));
      return false;
    }

    set((state) => ({
      lastError: null,
      networkSecurity: {
        ...state.networkSecurity,
        openedCount: state.networkSecurity.openedCount + 1,
        lastOpenedUrl: result.sanitizedUrl,
        lastBlockedUrl: null,
        lastBlockedReason: null,
      },
    }));
    return true;
  },

  runBatchExport: async (format) => {
    const documents = get().documents;
    const colorManagement = get().colorManagement;
    try {
      await runBatchDocuments(documents, async (document) => {
        if (format === 'svg') {
          const report = await exportDocumentAsSvg(document);
          set((state) => ({
            exportContract: {
              lastReport: report,
              history: [...state.exportContract.history, report].slice(-20),
            },
          }));
          return;
        }

        if (format === 'jpeg') {
          const report = await exportDocumentAsPng(document, { mimeType: 'image/jpeg', extension: 'jpg', quality: 0.92, colorManagement });
          set((state) => ({
            exportContract: {
              lastReport: report,
              history: [...state.exportContract.history, report].slice(-20),
            },
          }));
          return;
        }

        if (format === 'webp') {
          const report = await exportDocumentAsPng(document, { mimeType: 'image/webp', extension: 'webp', quality: 0.92, colorManagement });
          set((state) => ({
            exportContract: {
              lastReport: report,
              history: [...state.exportContract.history, report].slice(-20),
            },
          }));
          return;
        }

        if (format === 'avif') {
          const report = await exportDocumentAsPng(document, { mimeType: 'image/avif', extension: 'avif', quality: 0.88, colorManagement });
          set((state) => ({
            exportContract: {
              lastReport: report,
              history: [...state.exportContract.history, report].slice(-20),
            },
          }));
          return;
        }

        const report = await exportDocumentAsPng(document, { colorManagement });
        set((state) => ({
          exportContract: {
            lastReport: report,
            history: [...state.exportContract.history, report].slice(-20),
          },
        }));
      });
      set({ ...syncViewState(), lastError: null });
    } catch (error) {
      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'Batch export failed' });
    }
  },

  exportActiveDocument: async (format) => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    const document = get().documents.find((entry) => entry.id === activeDocumentId);
    if (!document) {
      return;
    }
    const colorManagement = get().colorManagement;
    const recordExportReport = (report: Awaited<ReturnType<typeof exportDocumentAsPng>>) => {
      set((state) => ({
        ...syncViewState(),
        lastError: report.status === 'passed' ? null : `Export contract failed: ${report.failedChecks[0] ?? report.label}`,
        exportContract: {
          lastReport: report,
          history: [...state.exportContract.history, report].slice(-20),
        },
      }));
    };

    try {
      if (format === 'png') {
        const report = await exportDocumentAsPng(document, { colorManagement });
        recordExportReport(report);
        get().recordTelemetryEvent('document.exported', { format, width: document.width, height: document.height });
        return;
      }

      if (format === 'jpeg') {
        const report = await exportDocumentAsPng(document, { mimeType: 'image/jpeg', extension: 'jpg', quality: 0.92, colorManagement });
        recordExportReport(report);
        get().recordTelemetryEvent('document.exported', { format, width: document.width, height: document.height });
        return;
      }

      if (format === 'webp') {
        const report = await exportDocumentAsPng(document, { mimeType: 'image/webp', extension: 'webp', quality: 0.92, colorManagement });
        recordExportReport(report);
        get().recordTelemetryEvent('document.exported', { format, width: document.width, height: document.height });
        return;
      }

      if (format === 'avif') {
        const report = await exportDocumentAsPng(document, { mimeType: 'image/avif', extension: 'avif', quality: 0.88, colorManagement });
        recordExportReport(report);
        get().recordTelemetryEvent('document.exported', { format, width: document.width, height: document.height });
        return;
      }

      const report = await exportDocumentAsSvg(document);
      recordExportReport(report);
      get().recordTelemetryEvent('document.exported', { format, width: document.width, height: document.height });
    } catch (error) {
      set({ ...syncViewState(), lastError: error instanceof Error ? error.message : 'Export failed' });
    }
  },

  refreshVisualDiff: () => {
    set({
      ...syncViewState(),
      visualDiff: {
        activeReport: createActiveVisualDiffReport(),
      },
    });
  },

  setHistoryIndex: (docId, index) => {
    engine.setHistoryIndex(docId, index);
    set({
      ...syncViewState(),
      visualDiff: {
        activeReport: createActiveVisualDiffReport(),
      },
    });
  },

  undo: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.undo(activeDocumentId);
    set({
      ...syncViewState(),
      visualDiff: {
        activeReport: createActiveVisualDiffReport(),
      },
    });
  },

  redo: () => {
    const activeDocumentId = get().activeDocumentId;
    if (!activeDocumentId) {
      return;
    }

    engine.redo(activeDocumentId);
    set({
      ...syncViewState(),
      visualDiff: {
        activeReport: createActiveVisualDiffReport(),
      },
    });
  },

  togglePanel: (panelId) => {
    const currentPanels = get().panels;
    const targetPanel = currentPanels[panelId];
    if (!targetPanel) {
      return;
    }

    const nextPanels = {
      ...currentPanels,
      [panelId]: {
        ...targetPanel,
        isOpen: !targetPanel.isOpen,
      },
    };
    const nextLayout = normalizeWorkspaceLayout({
      ...get().workspaceLayout.layout,
      panels: nextPanels,
    });
    const validation = validateWorkspaceLayout(nextLayout);
    if (!validation.passed) {
      set((state) => ({
        lastError: validation.failures[0] ?? 'Workspace layout failed validation.',
        workspaceLayout: {
          ...state.workspaceLayout,
          validation,
          lastError: validation.failures[0] ?? 'Workspace layout failed validation.',
        },
      }));
      return;
    }

    engine.applyPanelLayout(nextLayout.panels);
    const nextViewState = syncViewState();
    const persisted = writePersistedWorkspaceLayout(workspaceLayoutStorage(), nextLayout);
    set({
      ...nextViewState,
      lastError: null,
      workspaceLayout: {
        layout: nextLayout,
        validation,
        lastError: null,
        persisted: Boolean(persisted),
      },
    });
  },
  };
});
