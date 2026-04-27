import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOCUMENT_MODEL_VERSION,
  LAYER_KIND_SCHEMAS,
  clampLayerOpacity,
  estimateDocumentModelMemory,
  normalizeDocumentSnapshot,
  sanitizeLayerTransformPatch,
} from '../src/core/documentModel.ts';
import {
  CRASH_DIAGNOSTIC_POLICY,
  captureCrashDiagnostic,
  clearCrashDiagnostics,
  listCrashDiagnostics,
} from '../src/core/crashRecovery.ts';
import {
  BLEND_MODE_MATRIX,
  LAYER_EFFECT_RENDER_ORDER,
  TILE_COMPOSITE_POLICY,
  VISUAL_DIFF_POLICY,
  resolveCanvasCompositeOperation,
} from '../src/core/compositingPolicy.ts';
import {
  COLOR_MANAGEMENT_CAPABILITY_MATRIX,
  COLOR_MANAGEMENT_POLICY,
  COLOR_MANAGEMENT_STATUS_COPY,
  SOFT_PROOF_UNAVAILABLE_WARNING,
  assertExportProfilePolicySafe,
  createColorManagementDiagnostics,
  createDefaultColorManagementState,
  describeColorManagementPolicy,
  materializeColorManagementFixture,
  requestSoftProofState,
  updateDisplayProfileOverride,
  type ColorManagementFixture,
} from '../src/core/colorManagement.ts';
import {
  CPU_GPU_NUMERIC_TOLERANCE,
  GPU_RENDERER_BLACKLIST,
  HYBRID_RENDER_SURFACE_POLICY,
  detectHybridRenderSupportFromAdapter,
  isWithinNumericTolerance,
  shouldBlacklistGpuAdapter,
} from '../src/core/hybridRenderer.ts';
import {
  INTERACTION_INPUT_POLICY,
  normalizePointerPressure,
  resolvePointerInteractionModifiers,
  resolveSelectionModifierMode,
} from '../src/core/interactionInputPolicy.ts';
import {
  TOOL_SHORTCUT_STORAGE_KEY,
  createDefaultToolShortcutMap,
  readPersistedToolShortcutMap,
  resolveToolShortcutFromMap,
  shortcutBindingFromKeyboardEvent,
  validateToolShortcutMap,
  writePersistedToolShortcutMap,
  type ShortcutStorageLike,
} from '../src/core/shortcutPolicy.ts';
import {
  materializeHighDpiHitTestFixture,
  type HighDpiHitTestFixture,
} from '../src/core/highDpiHitTest.ts';
import {
  KEYBOARD_LAYOUT_PRESETS,
  ONBOARDING_STORAGE_KEY,
  DEFAULT_ONBOARDING_STATE,
  materializeOnboardingFixture,
  readPersistedOnboardingState,
  resolveKeyboardLayoutMap,
  resolveNextOnboardingCoachMark,
  validateKeyboardLayoutPreset,
  writePersistedOnboardingState,
  type PersistedOnboardingState,
} from '../src/core/onboardingPolicy.ts';
import {
  PANEL_PERFORMANCE_POLICY,
  materializePanelPerformanceFixture,
  type PanelPerformanceFixture,
} from '../src/core/panelPerformancePolicy.ts';
import { runPanelPerformanceBenchmark } from '../src/core/panelPerformanceBenchmark.ts';
import { resolvePanelAlertNotice } from '../src/core/panelAlertPolicy.ts';
import {
  WORKSPACE_LAYOUT_STORAGE_KEY,
  WORKSPACE_PANEL_WIDTH_POLICY,
  WORKSPACE_PRESETS,
  materializeWorkspaceLayoutFixture,
  readPersistedWorkspaceLayout,
  reorderWorkspacePanel,
  resolveWorkspaceLayoutForViewport,
  validateWorkspaceLayout,
  writePersistedWorkspaceLayout,
  type WorkspaceLayoutFixture,
  type WorkspaceLayoutStorageLike,
} from '../src/core/workspaceLayoutPolicy.ts';
import { markDocumentsSavedInState } from '../src/core/documentSave.ts';
import { assertSafeDocumentDimensions } from '../src/core/fileGuards.ts';
import { writeAutosaveSnapshot } from '../src/core/autosave.ts';
import {
  FILTER_EFFECTS_POLICY,
  FILTER_NUMERIC_TOLERANCE_POLICY,
  assertFilterGraphWithinPolicy,
  assertFilterExportPolicySafe,
  createFilterEffectsDiagnostics,
  materializeAdjustmentFilterFixture,
  resolveAdjustmentFilterPolicy,
  validateAdjustmentFilterGoldenFixture,
  type AdjustmentFilterGoldenFixture,
} from '../src/core/filterEffectsPolicy.ts';
import {
  DEFINITION_OF_DONE_GATES,
  PRODUCT_PRINCIPLES,
  SCOPE_POLICY,
  TARGET_PERSONAS,
  validateFoundationPolicy,
} from '../src/core/foundationPolicy.ts';
import { createFrameBudgetTracker } from '../src/core/frameBudget.ts';
import {
  HISTORY_MAX_REVISIONS,
  applyHistoryBudget,
  estimateDocumentHistoryBytes,
  isMergedHistoryCommand,
} from '../src/core/historyPolicy.ts';
import { createSnapshotIntegrity, verifySnapshotIntegrity } from '../src/core/integrity.ts';
import { createOperationController } from '../src/core/operation.ts';
import { materializeBrushParityFixture } from '../src/core/brushParity.ts';
import { appendBrushStrokePoint, resolveBrushSpacingPx, smoothBrushPoint } from '../src/core/brushEngine.ts';
import { BRUSH_BENCHMARK_BUDGETS, runBrushStrokeBenchmark } from '../src/core/brushBenchmark.ts';
import {
  EXPORT_ENCODING_POLICY,
  FILE_IO_PERFORMANCE_BUDGETS,
  resolveExportEncodingOptions,
  runFileIoPerformanceBenchmark,
} from '../src/core/fileIoPerformance.ts';
import {
  FORMAT_SUPPORT_MATRIX,
  LUMINA_PROJECT_IMPORT_ACCEPT,
  PSD_METADATA_IMPORT_ACCEPT,
  PSDLITE_IMPORT_ACCEPT,
  RASTER_METADATA_POLICY,
  TIFF_METADATA_IMPORT_ACCEPT,
  assertExportCapability,
  assertImportCapability,
  formatUnsupportedMessage,
  resolveFormatCapability,
} from '../src/core/formatSupportPolicy.ts';
import {
  RAW_SUPPORT_POLICY,
  createRawSupportDiagnostics,
  materializeRawCameraSupportFixture,
  rejectRawImport,
  type RawCameraSupportFixture,
} from '../src/core/rawSupportPolicy.ts';
import { materializeCompositingFixture, shouldIsolateGroupComposite } from '../src/core/compositingParity.ts';
import { materializeSelectionFixture } from '../src/core/selectionParity.ts';
import { SELECTION_RENDER_POLICY, resolveSelectionStressProfile } from '../src/core/selectionPolicy.ts';
import { runSelectionStressBenchmark } from '../src/core/selectionStress.ts';
import { TILE_LOD_POLICY, resolvePreviewLod } from '../src/core/tileLod.ts';
import {
  TRANSFORM_SAMPLING_POLICY,
  assertTransformResizeWithinPolicy,
  materializeTransformSamplingFixture,
  resampleRgbaPixels,
  resolveCpuTransformSampling,
  resolveTransformResizePlan,
  resolveTransformSampling,
  type TransformSamplingFixture,
} from '../src/core/transformSampling.ts';
import { runTransformSamplingBenchmark } from '../src/core/transformSamplingBenchmark.ts';
import {
  TEXT_VECTOR_POLICY,
  createRasterizedTextLayerNode,
  materializeVectorPathFixture,
  planTextRasterization,
  resolveCanvasTextFont,
  resolveTextFontFamily,
  resolveTextLayerRuntimeContract,
} from '../src/core/textVectorPolicy.ts';
import {
  TEXT_EFFECTS_PARITY_POLICY,
  describeRasterizeAftermath,
  materializeTextEffectsParityFixture,
  resolveTextEffectSupport,
  type TextEffectsParityFixture,
} from '../src/core/textEffectsParity.ts';
import { createTrustInspectorReport } from '../src/core/trustInspector.ts';
import { validateExportContract } from '../src/core/exportContract.ts';
import { createVisualDiffReport } from '../src/core/visualDiff.ts';
import { classifyPerformanceRisk } from '../src/core/performanceRisk.ts';
import {
  RuntimeTileCanvasCache,
  type TileCanvasBackend,
  type TilePersistenceAdapter,
  type TilePersistenceRecord,
  TILE_CANVAS_CACHE_POLICY,
  buildTileGrid,
  planTileEvictions,
} from '../src/core/tileCanvasCache.ts';
import {
  PARSER_HARDENING_CHECKLIST,
  PARSER_REGRESSION_CASES,
  assertParserHardeningChecklistComplete,
} from '../src/core/parserRegression.ts';
import {
  NETWORK_API_PATTERNS,
  PRIVACY_STATUS_COPY,
  SENSITIVE_CONTENT_POLICY,
  SENSITIVE_CONTENT_STATUS_COPY,
  canPersistSensitiveContent,
  createPrivacySafeDiagnostics,
  redactSensitiveLabel,
  setSensitiveContentModeEnabled,
} from '../src/core/privacy.ts';
import {
  NETWORK_LINK_POLICY,
  createNetworkSecurityDiagnostics,
  materializeNetworkLinkFixture,
  openValidatedExternalUrl,
  validateExternalUrl,
  type NetworkLinkFixture,
} from '../src/core/networkLinkPolicy.ts';
import {
  NATIVE_PLATFORM_POLICY,
  createNativePlatformDiagnostics,
  materializeNativePlatformFixture,
  resolveNativePerformanceMode,
  type NativePlatformFixture,
} from '../src/core/nativePlatformPolicy.ts';
import {
  LOCAL_AUTOMATION_POLICY,
  createLocalAutomationDiagnostics,
  materializeLocalAutomationFixture,
  resolveAutomationFeature,
  resolveLocalModelFeature,
  type LocalAutomationFixture,
} from '../src/core/localAutomationPolicy.ts';
import {
  PACKAGING_POLICY,
  createPackagingDiagnostics,
  evaluatePackagingTarget,
  type PackagingFixture,
} from '../src/core/packagingPolicy.ts';
import {
  PLUGIN_SECURITY_POLICY,
  assertPluginExecutionAllowed,
  createPluginSecurityDiagnostics,
  evaluatePluginManifest,
  materializePluginSecurityFixture,
  type PluginSecurityFixture,
} from '../src/core/pluginSecurityPolicy.ts';
import {
  ROLLBACK_RUNBOOK,
  SUPPLY_CHAIN_POLICY,
  evaluateSupplyChainGate,
  evaluateDependencyAudit,
  materializeSupplyChainFixture,
  type SupplyChainFixture,
} from '../src/core/supplyChainPolicy.ts';
import {
  BENCHMARK_PUBLICATION_POLICY,
  compareNightlyBenchmarkReport,
  createNightlyBenchmarkBaseline,
  renderNightlyBenchmarkSummaryMarkdown,
} from '../src/core/benchmarkPublicationPolicy.ts';
import {
  MILESTONE_GATE_POLICY,
  evaluateMilestoneGate,
  materializeMilestoneGateFixture,
  type MilestoneGateFixture,
} from '../src/core/milestoneGatePolicy.ts';
import {
  RELEASE_ARTIFACT_POLICY,
  describeReleaseArtifactPolicy,
  evaluateReleaseArtifactGate,
  validateReleaseArtifactManifest,
} from '../src/core/releaseArtifactPolicy.ts';
import {
  DEFAULT_TELEMETRY_STATE,
  TELEMETRY_POLICY,
  TELEMETRY_STORAGE_KEY,
  createTelemetrySummaryExport,
  materializeTelemetryFixture,
  readPersistedTelemetryState,
  recordTelemetryEvent,
  sanitizeTelemetryPayload,
  summarizeTelemetryLedger,
  writePersistedTelemetryState,
  type TelemetryFixture,
} from '../src/core/telemetryPolicy.ts';
import { FLAKY_TEST_POLICY, assertFlakyQuarantineIsReleaseSafe, resolveFlakyTestAction } from '../src/core/testPolicy.ts';
import { runFormatRoundtripPropertySuite, runPropertyRegressionSuite } from '../src/core/propertyRegression.ts';
import { runParserFuzzSuite } from '../src/core/parserFuzz.ts';
import {
  PARITY_MATRIX_COLUMNS,
  PARITY_MATRIX_ROWS,
  PARITY_MATRIX_VERSION,
  resolveParityUserWarnings,
  validateParityMatrixRows,
} from '../src/core/parityMatrixPolicy.ts';
import {
  TOOL_BASELINE_CATALOG,
  TOOL_BASELINE_STATUS_COPY,
  TOOL_IDS,
  UNSUPPORTED_TOOL_MESSAGES,
  createToolBaselineDiagnostics,
  isToolRuntimeSupported,
  resolveToolShortcut,
  resolveUnsupportedToolMessage,
  validateToolBaselineCatalog,
} from '../src/core/toolBaselineCatalog.ts';
import { readPsdFile } from '../src/core/psd.ts';
import { readTiffFile } from '../src/core/tiff.ts';
import { IMPORT_EXPORT_RUNTIME_BUDGETS, createRuntimeGuard } from '../src/core/runtimeGuards.ts';
import { guardSessionReplacement } from '../src/store/sessionReplacement.ts';
import {
  EXPORT_FLATTENED_SVG_LABEL,
  INSPECT_PSD_METADATA_LABEL,
  INSPECT_TIFF_METADATA_LABEL,
  MOVE_TOOL_PRIMARY_COPY,
  MOVE_TOOL_SECONDARY_COPY,
  NETWORK_PROXY_POLICY_COPY,
  NETWORK_SECURITY_STATUS_COPY,
  OPEN_TAURI_SECURITY_GUIDE_LABEL,
  OPEN_PSDLITE_LABEL,
  OPEN_PROJECT_LABEL,
  LOCAL_AUTOMATION_STATUS_COPY,
  NATIVE_PLATFORM_STATUS_COPY,
  PARTIAL_SUPPORT_LABEL,
  PACKAGING_STATUS_COPY,
  PLUGIN_SECURITY_STATUS_COPY,
  RAW_UNSUPPORTED_STATUS_COPY,
  SAVE_PSDLITE_LABEL,
  SAVE_PROJECT_LABEL,
  SUPPLY_CHAIN_STATUS_COPY,
  TELEMETRY_STATUS_COPY,
  TEXT_WEIGHT_STATUS_COPY,
  UPDATE_CHANNEL_STATUS_COPY,
  UNSUPPORTED_ALPHA_LABEL,
  XCF_UNSUPPORTED_STATUS_COPY,
} from '../src/ui/trustCopy.ts';
import {
  XCF_SUPPORT_POLICY,
  createXcfSupportDiagnostics,
  materializeXcfSupportFixture,
  rejectXcfImport,
  type XcfSupportFixture,
} from '../src/core/xcfSupportPolicy.ts';

const srcRoot = fileURLToPath(new URL('../src', import.meta.url));

const collectSourceFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = join(directory, entry.name);
      if (entry.isDirectory()) {
        return collectSourceFiles(fullPath);
      }

      return /\.(ts|tsx)$/.test(entry.name) ? [fullPath] : [];
    }),
  );

  return files.flat();
};

interface FixtureCanvas {
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
}

const createFixtureCanvas = (width: number, height: number) => ({
  width,
  height,
  pixels: new Uint8ClampedArray(width * height * 4),
});

const fixturePixelOffset = (canvas: FixtureCanvas, x: number, y: number) => (y * canvas.width + x) * 4;

const readFixturePixel = (canvas: FixtureCanvas, x: number, y: number) => {
  const offset = fixturePixelOffset(canvas, x, y);
  return Array.from(canvas.pixels.slice(offset, offset + 4));
};

const paintFixtureRect = (
  canvas: FixtureCanvas,
  x: number,
  y: number,
  width: number,
  height: number,
  color: [number, number, number, number],
) => {
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) {
      const offset = fixturePixelOffset(canvas, column, row);
      canvas.pixels[offset] = color[0];
      canvas.pixels[offset + 1] = color[1];
      canvas.pixels[offset + 2] = color[2];
      canvas.pixels[offset + 3] = color[3];
    }
  }
};

const createPsdWithLayerInfoBytes = (width: number, height: number, rawLayerCount: number) => {
  const bytes = new Uint8Array(44);
  const view = new DataView(bytes.buffer);
  bytes.set([0x38, 0x42, 0x50, 0x53], 0);
  view.setUint16(4, 1, false);
  view.setUint16(12, 3, false);
  view.setUint32(14, height, false);
  view.setUint32(18, width, false);
  view.setUint16(22, 8, false);
  view.setUint16(24, 3, false);
  view.setUint32(26, 0, false);
  view.setUint32(30, 0, false);
  view.setUint32(34, 6, false);
  view.setUint32(38, 2, false);
  view.setInt16(42, rawLayerCount, false);
  return bytes;
};

const createMinimalPsbBytes = (width: number, height: number) => {
  const bytes = new Uint8Array(42);
  const view = new DataView(bytes.buffer);
  bytes.set([0x38, 0x42, 0x50, 0x53], 0);
  view.setUint16(4, 2, false);
  view.setUint16(12, 3, false);
  view.setUint32(14, height, false);
  view.setUint32(18, width, false);
  view.setUint16(22, 8, false);
  view.setUint16(24, 3, false);
  view.setUint32(26, 0, false);
  view.setUint32(30, 0, false);
  view.setBigUint64(34, 0n, false);
  return bytes;
};

const createTwoPageTiffBytes = () => {
  const entriesPerPage = 4;
  const ifdSize = 2 + entriesPerPage * 12 + 4;
  const firstIfdOffset = 8;
  const secondIfdOffset = firstIfdOffset + ifdSize;
  const bytes = new Uint8Array(secondIfdOffset + ifdSize);
  const view = new DataView(bytes.buffer);
  bytes.set([0x49, 0x49], 0);
  view.setUint16(2, 42, true);
  view.setUint32(4, firstIfdOffset, true);

  const writeIfd = (ifdOffset: number, width: number, height: number, nextOffset: number) => {
    view.setUint16(ifdOffset, entriesPerPage, true);
    const writeEntry = (index: number, tag: number, value: number) => {
      const offset = ifdOffset + 2 + index * 12;
      view.setUint16(offset, tag, true);
      view.setUint16(offset + 2, 4, true);
      view.setUint32(offset + 4, 1, true);
      view.setUint32(offset + 8, value, true);
    };
    writeEntry(0, 256, width);
    writeEntry(1, 257, height);
    writeEntry(2, 259, 1);
    writeEntry(3, 262, 2);
    view.setUint32(ifdOffset + 2 + entriesPerPage * 12, nextOffset, true);
  };

  writeIfd(firstIfdOffset, 32, 24, secondIfdOffset);
  writeIfd(secondIfdOffset, 16, 12, 0);
  return bytes;
};

const blitFixtureCanvas = (
  target: FixtureCanvas,
  source: FixtureCanvas,
  sourceRect: { x: number; y: number; width: number; height: number },
  destinationRect: { x: number; y: number; width: number; height: number },
) => {
  const copyWidth = Math.min(sourceRect.width, destinationRect.width);
  const copyHeight = Math.min(sourceRect.height, destinationRect.height);
  for (let row = 0; row < copyHeight; row += 1) {
    for (let column = 0; column < copyWidth; column += 1) {
      const sourceX = sourceRect.x + column;
      const sourceY = sourceRect.y + row;
      const destinationX = destinationRect.x + column;
      const destinationY = destinationRect.y + row;
      if (
        sourceX < 0 ||
        sourceY < 0 ||
        destinationX < 0 ||
        destinationY < 0 ||
        sourceX >= source.width ||
        sourceY >= source.height ||
        destinationX >= target.width ||
        destinationY >= target.height
      ) {
        continue;
      }

      const sourceOffset = fixturePixelOffset(source, sourceX, sourceY);
      const destinationOffset = fixturePixelOffset(target, destinationX, destinationY);
      target.pixels.set(source.pixels.slice(sourceOffset, sourceOffset + 4), destinationOffset);
    }
  }
  return true;
};

const FIXTURE_TILE_CANVAS_BACKEND: TileCanvasBackend<FixtureCanvas, string> = {
  createCanvas: createFixtureCanvas,
  cloneCanvas(source) {
    return {
      width: source.width,
      height: source.height,
      pixels: new Uint8ClampedArray(source.pixels),
    };
  },
  blit(target, source, x, y) {
    return blitFixtureCanvas(
      target,
      source,
      { x: 0, y: 0, width: source.width, height: source.height },
      { x, y, width: source.width, height: source.height },
    );
  },
  blitRegion(target, source, sourceRect, destinationRect) {
    return blitFixtureCanvas(target, source, sourceRect, destinationRect);
  },
  async serialize(canvas) {
    return JSON.stringify({
      width: canvas.width,
      height: canvas.height,
      pixels: Array.from(canvas.pixels),
    });
  },
  async deserialize(payload, width, height) {
    const parsed = JSON.parse(payload) as { pixels: number[] };
    const canvas = createFixtureCanvas(width, height);
    canvas.pixels.set(parsed.pixels);
    return canvas;
  },
};

class FixtureTilePersistence implements TilePersistenceAdapter<string> {
  private readonly records = new Map<string, TilePersistenceRecord<string>>();
  private readonly maxEntries: number;
  private readonly maxBytes: number;
  private readonly now: () => number;

  constructor(maxEntries: number, maxBytes: number, now: () => number) {
    this.maxEntries = maxEntries;
    this.maxBytes = maxBytes;
    this.now = now;
  }

  async isAvailable() {
    return true;
  }

  async readTile(id: string) {
    const record = this.records.get(id);
    if (!record) {
      return null;
    }

    const nextRecord = {
      ...record,
      updatedAt: this.now(),
    };
    this.records.set(id, nextRecord);
    return nextRecord;
  }

  async writeTile(record: TilePersistenceRecord<string>) {
    this.records.set(record.id, record);
    const evictions = planTileEvictions(
      [...this.records.values()].map((entry) => ({
        key: entry.id,
        bytes: entry.bytes,
        lastUsedAt: entry.updatedAt,
      })),
      this.maxEntries,
      this.maxBytes,
    );

    for (const key of evictions) {
      this.records.delete(key);
    }
  }

  getKeys() {
    return [...this.records.keys()].sort();
  }
}

class MemoryShortcutStorage implements ShortcutStorageLike {
  private readonly values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

class MemoryWorkspaceStorage extends MemoryShortcutStorage implements WorkspaceLayoutStorageLike {}
class MemoryOnboardingStorage extends MemoryShortcutStorage {}

test('saving one document does not clear dirty state for other documents', () => {
  const state = {
    documentsById: {
      'doc-a': {
        revisions: [{ id: 'rev-a-1' }, { id: 'rev-a-2' }],
        activeRevisionIndex: 1,
        savedRevisionId: 'rev-a-1',
        isDirty: true,
      },
      'doc-b': {
        revisions: [{ id: 'rev-b-1' }, { id: 'rev-b-2' }],
        activeRevisionIndex: 1,
        savedRevisionId: 'rev-b-1',
        isDirty: true,
      },
    },
  };

  markDocumentsSavedInState(state, ['doc-a']);

  assert.equal(state.documentsById['doc-a'].savedRevisionId, 'rev-a-2');
  assert.equal(state.documentsById['doc-a'].isDirty, false);
  assert.equal(state.documentsById['doc-b'].savedRevisionId, 'rev-b-1');
  assert.equal(state.documentsById['doc-b'].isDirty, true);
});

test('session replacement guard prompts for unsaved documents and saves the dirty set', async () => {
  const promptCalls: Array<{ targetLabel: string; dirtyIds: string[] }> = [];
  const saveCalls: string[][] = [];

  const allowed = await guardSessionReplacement({
    documents: [
      { id: 'doc-a', name: 'Doc A', dirty: true },
      { id: 'doc-b', name: 'Doc B', dirty: false },
      { id: 'doc-c', name: 'Doc C', dirty: true },
    ],
    targetLabel: 'incoming-session.lumina',
    onPrompt: async (request) => {
      promptCalls.push({
        targetLabel: request.targetLabel,
        dirtyIds: request.dirtyDocuments.map((document) => document.id),
      });
      return 'save';
    },
    onSave: async (documentIds) => {
      saveCalls.push(documentIds);
      return true;
    },
  });

  assert.equal(allowed, true);
  assert.deepEqual(promptCalls, [{ targetLabel: 'incoming-session.lumina', dirtyIds: ['doc-a', 'doc-c'] }]);
  assert.deepEqual(saveCalls, [['doc-a', 'doc-c']]);
});

test('session replacement guard cancels replacement when the user aborts', async () => {
  let saveCalled = false;

  const allowed = await guardSessionReplacement({
    documents: [{ id: 'doc-a', name: 'Doc A', dirty: true }],
    targetLabel: 'incoming-session.psdlite',
    onPrompt: async () => 'cancel',
    onSave: async () => {
      saveCalled = true;
      return true;
    },
  });

  assert.equal(allowed, false);
  assert.equal(saveCalled, false);
});

test('honest format labels use snapshot and metadata wording', async () => {
  assert.match(SAVE_PROJECT_LABEL, /Snapshot/);
  assert.match(OPEN_PROJECT_LABEL, /Snapshot/);
  assert.match(SAVE_PSDLITE_LABEL, /JSON Snapshot/);
  assert.match(OPEN_PSDLITE_LABEL, /JSON Snapshot/);
  assert.match(INSPECT_PSD_METADATA_LABEL, /Metadata/);
  assert.match(INSPECT_TIFF_METADATA_LABEL, /Metadata/);
  assert.match(EXPORT_FLATTENED_SVG_LABEL, /Flattened SVG Wrapper/);

  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  assert.match(menuBarSource, /SAVE_PROJECT_LABEL/);
  assert.match(menuBarSource, /OPEN_PROJECT_LABEL/);
  assert.match(menuBarSource, /SAVE_PSDLITE_LABEL/);
  assert.match(menuBarSource, /OPEN_PSDLITE_LABEL/);
  assert.match(menuBarSource, /INSPECT_PSD_METADATA_LABEL/);
  assert.match(menuBarSource, /INSPECT_TIFF_METADATA_LABEL/);
  assert.match(menuBarSource, /EXPORT_FLATTENED_SVG_LABEL/);
});

test('network link security keeps external browsing https-only, redacted and no-proxy', async () => {
  assert.equal(NETWORK_LINK_POLICY.outboundClient, 'none');
  assert.equal(NETWORK_LINK_POLICY.externalLinks.proxyMode, 'unsupported');
  assert.equal(NETWORK_LINK_POLICY.tls.pinning, 'not-applicable-without-embedded-http-client');
  assert.equal(createNetworkSecurityDiagnostics().certificateValidation, 'delegated-to-system-browser-or-os-stack');
  assert.match(NETWORK_SECURITY_STATUS_COPY, /HTTPS-only/);
  assert.match(NETWORK_PROXY_POLICY_COPY, /does not proxy/i);
  assert.match(OPEN_TAURI_SECURITY_GUIDE_LABEL, /HTTPS/);

  const allowed = validateExternalUrl('https://docs.example.com/path?token=secret#frag');
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.normalizedUrl, 'https://docs.example.com/path?token=secret#frag');
  assert.equal(allowed.sanitizedUrl, 'https://docs.example.com/path');

  assert.equal(validateExternalUrl('http://docs.example.com').failure, 'insecure-scheme');
  assert.equal(validateExternalUrl('https://user:pass@example.com').failure, 'embedded-credentials');
  assert.equal(validateExternalUrl('https://localhost:3000').failure, 'loopback-host');
  assert.equal(validateExternalUrl('https://192.168.1.12/app').failure, 'private-ip');

  let openedUrl: string | null = null;
  const opened = await openValidatedExternalUrl('https://tauri.app/security/', async (url) => {
    openedUrl = url;
    return true;
  });
  assert.equal(opened.ok, true);
  assert.equal(openedUrl, 'https://tauri.app/security/');

  const blocked = await openValidatedExternalUrl('http://tauri.app/security/', async () => {
    throw new Error('blocked URLs should not reach the opener');
  });
  assert.equal(blocked.ok, false);
  assert.match(blocked.userMessage, /HTTPS/);

  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');
  const bridgeSource = await readFile(new URL('../src/native/desktopBridge.ts', import.meta.url), 'utf8');
  const cargoToml = await readFile(new URL('../src-tauri/Cargo.toml', import.meta.url), 'utf8');
  const tauriMain = await readFile(new URL('../src-tauri/src/main.rs', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-network-link-fixtures.ts', import.meta.url), 'utf8');

  assert.match(menuBarSource, /OPEN_TAURI_SECURITY_GUIDE_LABEL/);
  assert.match(menuBarSource, /openExternalUrl\('https:\/\/tauri\.app\/security\/'\)/);
  assert.match(statusBarSource, /NETWORK_SECURITY_STATUS_COPY/);
  assert.match(storeSource, /openValidatedExternalUrl/);
  assert.match(bridgeSource, /@tauri-apps\/plugin-opener/);
  assert.match(cargoToml, /tauri-plugin-opener/);
  assert.match(tauriMain, /tauri_plugin_opener::init/);
  assert.match(scriptSource, /materializeNetworkLinkFixture/);
});

test('plugin security policy keeps third-party execution disabled and capability-gated', async () => {
  const diagnostics = createPluginSecurityDiagnostics();
  assert.equal(PLUGIN_SECURITY_POLICY.runtimeExecution, 'disabled');
  assert.equal(diagnostics.grantableCapabilitiesInAlpha.length, 0);
  assert.ok(diagnostics.knownCapabilities.includes('network.fetch'));
  assert.equal(diagnostics.trustedSourcePolicy.unsignedPluginsAccepted, false);
  assert.match(PLUGIN_SECURITY_STATUS_COPY, /Plugins: disabled/);

  const manifest = {
    id: 'sample.sync',
    name: 'Sync Plugin',
    version: '1.0.0',
    requestedCapabilities: ['file.open', 'network.fetch'],
    signature: null,
  };
  const evaluation = evaluatePluginManifest(manifest);
  assert.equal(evaluation.executionAllowed, false);
  assert.deepEqual(evaluation.deniedCapabilities, ['file.open', 'network.fetch']);
  assert.equal(evaluation.auditEvent.type, 'plugin.deny');
  assert.throws(() => assertPluginExecutionAllowed(manifest), /cannot run/i);

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/plugin-security-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<PluginSecurityFixture & { expected: ReturnType<typeof materializePluginSecurityFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializePluginSecurityFixture(fixture), fixture.expected);
  }

  const pluginApiSource = await readFile(new URL('../src/plugins/pluginApi.ts', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  assert.match(pluginApiSource, /validatePluginBeforeSetup/);
  assert.match(menuBarSource, /PLUGIN_SECURITY_STATUS_COPY/);
  assert.match(statusBarSource, /Plugins: disabled/);
});

test('native platform policy records bridge capabilities and energy downgrade scope', async () => {
  const nativeDiagnostics = createNativePlatformDiagnostics('native');
  const browserDiagnostics = createNativePlatformDiagnostics('browser');
  assert.deepEqual(NATIVE_PLATFORM_POLICY.supportedTargets, ['windows', 'macos', 'linux']);
  assert.equal(nativeDiagnostics.capabilities.osFileDialog, true);
  assert.equal(nativeDiagnostics.capabilities.fileAssociations, false);
  assert.equal(nativeDiagnostics.capabilities.openWith, false);
  assert.equal(browserDiagnostics.capabilities.osFileDialog, false);
  assert.match(NATIVE_PLATFORM_STATUS_COPY, /file associations\/open-with\/native menu\/multi-window are not claimed/i);

  const batteryMode = resolveNativePerformanceMode({
    shell: 'native',
    energyPreference: 'prefer-battery',
    batterySaverActive: true,
  });
  assert.equal(batteryMode.gpuPreviewAllowed, false);
  assert.equal(batteryMode.previewPathPreference, 'cpu-preview');

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/native-platform-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<NativePlatformFixture & { expected: ReturnType<typeof materializeNativePlatformFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeNativePlatformFixture(fixture), fixture.expected);
  }

  const bridgeSource = await readFile(new URL('../src/native/desktopBridge.ts', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  assert.match(bridgeSource, /DESKTOP_BRIDGE_NATIVE_CAPABILITY_NOTE/);
  assert.match(menuBarSource, /NATIVE_PLATFORM_STATUS_COPY/);
  assert.match(statusBarSource, /Native:/);
});

test('local model and automation policy keeps AI opt-in and automation scope honest', async () => {
  const diagnostics = createLocalAutomationDiagnostics();
  assert.equal(LOCAL_AUTOMATION_POLICY.localModels.optInRequired, true);
  assert.equal(diagnostics.bundledModelBytes, 0);
  assert.equal(resolveLocalModelFeature('background-removal').support, 'disabled');
  assert.equal(resolveLocalModelFeature('generative-fill').gracefulFallback, 'manual editing fallback; no model is loaded');
  assert.equal(resolveAutomationFeature('action-recorder').support, 'supported');
  assert.equal(resolveAutomationFeature('scripting').support, 'disabled');
  assert.match(LOCAL_AUTOMATION_STATUS_COPY, /Local AI: disabled/i);

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/local-automation-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<LocalAutomationFixture & { expected: ReturnType<typeof materializeLocalAutomationFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeLocalAutomationFixture(fixture), fixture.expected);
  }

  const hooksSource = await readFile(new URL('../src/ai/hooks.ts', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  assert.match(hooksSource, /resolveLocalModelFeature/);
  assert.match(menuBarSource, /LOCAL_AUTOMATION_STATUS_COPY/);
});

test('packaging policy keeps enterprise distribution and licensing unclaimed', async () => {
  const diagnostics = createPackagingDiagnostics();
  assert.equal(PACKAGING_POLICY.licensing.enterpriseLicenseRuntime, 'not-implemented');
  assert.equal(diagnostics.implementedTargets.length, 0);
  assert.ok(diagnostics.enterpriseChecklist.includes('silent install and uninstall flags'));
  assert.match(PACKAGING_STATUS_COPY, /individual manual channel only/i);

  const msi = evaluatePackagingTarget({
    id: 'msi',
    target: 'msi',
    channel: 'individual-stable',
    silentInstallRequested: true,
  });
  assert.equal(msi.artifactImplemented, false);
  assert.equal(msi.silentInstallDocumented, true);
  assert.equal(msi.releaseReady, false);

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/packaging-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<PackagingFixture & { expected: ReturnType<typeof evaluatePackagingTarget> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(evaluatePackagingTarget(fixture), fixture.expected);
  }

  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  assert.match(menuBarSource, /PACKAGING_STATUS_COPY/);
  assert.match(statusBarSource, /Packaging: manual/);
});

test('supply chain policy blocks high severity dependency findings and keeps signed updates honest', async () => {
  assert.equal(SUPPLY_CHAIN_POLICY.dependencyScanning.knownVulnerabilityThresholds.high, 'block-release');
  assert.equal(SUPPLY_CHAIN_POLICY.updates.signedPackages, 'required-before-auto-update-channel-exists');
  assert.match(SUPPLY_CHAIN_STATUS_COPY, /signed update channel is not implemented yet/i);
  assert.match(UPDATE_CHANNEL_STATUS_COPY, /manual-only/i);
  assert.equal(ROLLBACK_RUNBOOK.length, 3);

  const clean = evaluateDependencyAudit({ info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 });
  assert.equal(clean.releaseBlocked, false);
  assert.ok(clean.reasons.some((reason) => /No known npm vulnerabilities/i.test(reason)));

  const blocked = evaluateDependencyAudit({ info: 0, low: 0, moderate: 0, high: 1, critical: 0, total: 1 });
  assert.equal(blocked.releaseBlocked, true);
  assert.ok(blocked.reasons.some((reason) => /High vulnerabilities present: 1/.test(reason)));

  const gate = evaluateSupplyChainGate({
    npm: {
      ecosystem: 'npm',
      scanner: 'npm-audit',
      available: true,
      summary: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 },
      note: 'ok',
    },
    cargo: {
      ecosystem: 'cargo',
      scanner: 'cargo-audit',
      available: false,
      summary: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 },
      note: 'cargo audit unavailable',
    },
    signedUpdateChannelConfigured: false,
  });
  assert.equal(gate.releaseBlocked, false);
  assert.equal(gate.updateChannelAllowed, false);
  assert.ok(gate.reasons.some((reason) => /Cargo advisory scanner is not installed/i.test(reason)));
  assert.ok(gate.reasons.some((reason) => /Signed auto-update channel is not implemented/i.test(reason)));

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/supply-chain-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<SupplyChainFixture & { expected: ReturnType<typeof materializeSupplyChainFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeSupplyChainFixture(fixture), fixture.expected);
  }

  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const trustCopySource = await readFile(new URL('../src/ui/trustCopy.ts', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-supply-chain-fixtures.ts', import.meta.url), 'utf8');
  const auditScriptSource = await readFile(new URL('../scripts/run-supply-chain-audit.ts', import.meta.url), 'utf8');
  const sbomScriptSource = await readFile(new URL('../scripts/generate-sbom.ts', import.meta.url), 'utf8');
  assert.match(menuBarSource, /SUPPLY_CHAIN_STATUS_COPY/);
  assert.match(menuBarSource, /UPDATE_CHANNEL_STATUS_COPY/);
  assert.match(trustCopySource, /describeSupplyChainPolicy/);
  assert.match(scriptSource, /materializeSupplyChainFixture/);
  assert.match(auditScriptSource, /cargo audit unavailable/);
  assert.match(auditScriptSource, /evaluateSupplyChainGate/);
  assert.match(sbomScriptSource, /lumina-workspace-inventory-v1/);
});

test('execution measurability policy publishes signed release readiness and nightly benchmark deltas', async () => {
  assert.equal(RELEASE_ARTIFACT_POLICY.signatureAlgorithm, 'ed25519');
  assert.match(describeReleaseArtifactPolicy(), /sha256 \+ verified detached signatures/i);

  const missingManifest = evaluateReleaseArtifactGate({
    manifest: null,
    minimumCiPassed: true,
    supplyChainBlocked: false,
    requireArtifacts: false,
  });
  assert.equal(missingManifest.releaseReady, false);
  assert.ok(missingManifest.reasons.some((reason) => /No packaged release artifacts/i.test(reason)));

  const validManifest = {
    version: '0.9.0',
    channel: 'manual' as const,
    generatedAt: '2026-04-17T00:00:00.000Z',
    artifacts: [
      {
        path: 'dist/lumina-setup.exe',
        platform: 'windows' as const,
        sizeBytes: 42,
        sha256: 'a'.repeat(64),
        signaturePath: 'dist/lumina-setup.exe.sig',
        signatureVerified: true,
      },
    ],
  };
  assert.equal(validateReleaseArtifactManifest(validManifest).valid, true);
  assert.equal(
    evaluateReleaseArtifactGate({
      manifest: validManifest,
      minimumCiPassed: true,
      supplyChainBlocked: false,
      requireArtifacts: true,
    }).releaseReady,
    true,
  );

  const report = {
    generatedAt: '2026-04-17T00:00:00.000Z',
    suite: 'nightly-performance' as const,
    benchmarks: [
      { label: 'brush', command: 'npm.cmd run benchmark:brush', durationMs: 100, output: '{}' },
      { label: 'selection', command: 'npm.cmd run benchmark:selection', durationMs: 230, output: '{}' },
    ],
    totalDurationMs: 330,
  };
  const baseline = createNightlyBenchmarkBaseline(report);
  const comparison = compareNightlyBenchmarkReport(
    {
      ...report,
      benchmarks: [
        { label: 'brush', command: 'npm.cmd run benchmark:brush', durationMs: 80, output: '{}' },
        { label: 'selection', command: 'npm.cmd run benchmark:selection', durationMs: 280, output: '{}' },
      ],
      totalDurationMs: 360,
    },
    baseline,
  );
  assert.equal(comparison.improvedCount, 1);
  assert.equal(comparison.regressionCount, 1);
  assert.equal(comparison.entries.find((entry) => entry.label === 'selection')?.status, 'regressed');
  assert.equal(comparison.entries.find((entry) => entry.label === 'brush')?.status, 'improved');
  assert.ok(BENCHMARK_PUBLICATION_POLICY.regressionThresholdPercent > 0);

  const markdown = renderNightlyBenchmarkSummaryMarkdown(comparison);
  assert.match(markdown, /Nightly Benchmark Duration Trend/);
  assert.match(markdown, /\| brush \|/i);

  const packageSource = await readFile(new URL('../package.json', import.meta.url), 'utf8');
  const ciWorkflowSource = await readFile(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const nightlyWorkflowSource = await readFile(
    new URL('../.github/workflows/nightly-performance.yml', import.meta.url),
    'utf8',
  );
  const releaseGateScriptSource = await readFile(new URL('../scripts/run-release-artifact-gate.ts', import.meta.url), 'utf8');
  const benchmarkPublishScriptSource = await readFile(
    new URL('../scripts/publish-nightly-benchmark-baseline.ts', import.meta.url),
    'utf8',
  );
  assert.match(packageSource, /"release:gate"/);
  assert.match(packageSource, /"benchmark:publish"/);
  assert.match(ciWorkflowSource, /npm run release:gate/);
  assert.match(ciWorkflowSource, /release-gate-report\.json/);
  assert.match(nightlyWorkflowSource, /npm run benchmark:publish/);
  assert.match(nightlyWorkflowSource, /nightly-performance-summary\.md/);
  assert.match(releaseGateScriptSource, /evaluateReleaseArtifactGate/);
  assert.match(benchmarkPublishScriptSource, /renderNightlyBenchmarkSummaryMarkdown/);
});

test('milestone gates keep MVP beta and GA exits measurable with scope freeze rules', async () => {
  assert.deepEqual(MILESTONE_GATE_POLICY.requiredCommands, [
    'npm run ci:minimum',
    'npm run benchmark:nightly',
    'npm run benchmark:publish',
    'npm run release:gate',
  ]);

  const mvp = evaluateMilestoneGate({
    milestone: 'mvp',
    openP0: 0,
    openP1: 3,
    minimumCiPassed: true,
    benchmarkReportPublished: true,
    releaseGateReady: false,
    scopeFreezeExceptionApproved: false,
  });
  assert.equal(mvp.passed, true);

  const ga = evaluateMilestoneGate({
    milestone: 'ga',
    openP0: 0,
    openP1: 1,
    minimumCiPassed: true,
    benchmarkReportPublished: true,
    releaseGateReady: false,
    scopeFreezeExceptionApproved: false,
  });
  assert.equal(ga.passed, false);
  assert.ok(ga.blockers.some((blocker) => /Signed release gate is not ready/i.test(blocker)));
  assert.ok(ga.blockers.some((blocker) => /Open P1 count exceeds gate/i.test(blocker)));

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/milestone-gate-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<MilestoneGateFixture & { expected: ReturnType<typeof materializeMilestoneGateFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeMilestoneGateFixture(fixture), fixture.expected);
  }

  const scriptSource = await readFile(new URL('../scripts/generate-milestone-gate-fixtures.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /materializeMilestoneGateFixture/);
});

test('telemetry policy stays opt-in, strips sensitive payload keys and persists locally only', async () => {
  assert.equal(DEFAULT_TELEMETRY_STATE.optedIn, false);
  assert.equal(TELEMETRY_POLICY.transport, 'none-until-user-opt-in');
  assert.match(TELEMETRY_STATUS_COPY, /off by default/i);

  const sanitized = sanitizeTelemetryPayload({
    preset: 'photo',
    panelCount: 4,
    documentName: 'secret-project',
    filePath: 'C:/private/file.psd',
    enabled: true,
  });
  assert.deepEqual(sanitized, {
    preset: 'photo',
    panelCount: 4,
    enabled: true,
  });

  const storage = new MemoryShortcutStorage();
  assert.equal(writePersistedTelemetryState(storage, { optedIn: true, provider: 'self-hosted-pending' }), true);
  const readBack = readPersistedTelemetryState(storage);
  assert.equal(readBack.persisted, true);
  assert.equal(readBack.state.optedIn, true);
  assert.equal(storage.getItem(TELEMETRY_STORAGE_KEY) !== null, true);

  const skipped = recordTelemetryEvent(DEFAULT_TELEMETRY_STATE, [], {
    name: 'document.exported',
    payload: { format: 'png', documentName: 'secret' },
  });
  assert.equal(skipped.recorded, false);

  const recorded = recordTelemetryEvent(
    { optedIn: true, provider: 'self-hosted-pending' },
    [],
    {
      name: 'document.exported',
      payload: { format: 'png', documentName: 'secret', width: 128 },
    },
    {
      now: () => '2026-04-17T00:00:00.000Z',
      idFactory: () => 'telemetry-fixture',
    },
  );
  assert.equal(recorded.recorded, true);
  assert.deepEqual(recorded.events[0]?.payload, { format: 'png', width: 128 });
  const summary = summarizeTelemetryLedger(recorded.events);
  assert.deepEqual(summary.eventCounts, { 'document.exported': 1 });
  assert.equal(createTelemetrySummaryExport(recorded.events).summary.totalEvents, 1);

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/telemetry-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<TelemetryFixture & { expected: ReturnType<typeof materializeTelemetryFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeTelemetryFixture(fixture), fixture.expected);
  }

  const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-telemetry-fixtures.ts', import.meta.url), 'utf8');
  assert.match(storeSource, /readPersistedTelemetryState/);
  assert.match(storeSource, /setTelemetryOptIn/);
  assert.match(storeSource, /recordTelemetryEvent/);
  assert.match(storeSource, /document\.exported/);
  assert.match(menuBarSource, /Enable Local Telemetry|Disable Local Telemetry/);
  assert.match(menuBarSource, /Export Local Telemetry Summary/);
  assert.match(statusBarSource, /Telemetry:/);
  assert.match(scriptSource, /materializeTelemetryFixture/);
});

test('format support policy is runtime-enforced across import, export, UI and diagnostics', async () => {
  const psd = resolveFormatCapability({ name: 'fixture.psd' });
  const tiff = resolveFormatCapability({ name: 'fixture.tiff', type: 'image/tiff' });
  const xcf = resolveFormatCapability({ name: 'fixture.xcf', type: 'application/x-xcf' });
  const raw = resolveFormatCapability({ name: 'fixture.dng', type: 'image/x-adobe-dng' });

  assert.equal(psd?.support, 'metadata-only');
  assert.equal(tiff?.support, 'metadata-only');
  assert.equal(xcf?.support, 'unsupported');
  assert.equal(raw?.support, 'unsupported');
  assert.equal(xcf?.canImport, false);
  assert.match(formatUnsupportedMessage({ name: 'fixture.xcf', type: 'application/x-xcf' }, 'import'), /keep the source \.xcf in GIMP/i);
  assert.match(formatUnsupportedMessage({ name: 'fixture.dng', type: 'image/x-adobe-dng' }, 'import'), /licensed demosaicing pipeline/i);
  assert.ok(FORMAT_SUPPORT_MATRIX.some((entry) => entry.id === 'png' && entry.canExport));
  assert.ok(LUMINA_PROJECT_IMPORT_ACCEPT.includes('.lumina'));
  assert.ok(!LUMINA_PROJECT_IMPORT_ACCEPT.includes('.psdlite'));
  assert.ok(PSDLITE_IMPORT_ACCEPT.includes('.psdlite'));
  assert.ok(PSD_METADATA_IMPORT_ACCEPT.includes('.psd'));
  assert.ok(PSD_METADATA_IMPORT_ACCEPT.includes('.psb'));
  assert.ok(!PSD_METADATA_IMPORT_ACCEPT.includes('.tiff'));
  assert.ok(TIFF_METADATA_IMPORT_ACCEPT.includes('.tiff'));
  assert.equal(RASTER_METADATA_POLICY.export.copiesSourceMetadata, false);
  assert.equal(RASTER_METADATA_POLICY.export.stripsExifXmp, true);
  assert.equal(RASTER_METADATA_POLICY.animation.animatedExport, false);

  assert.equal(assertExportCapability('png').id, 'png');
  assert.throws(() => assertExportCapability('psd'), /export is not available/i);
  assert.throws(
    () => assertImportCapability(new File(['x'], 'fixture.xcf', { type: 'application/x-xcf' }), 'raster'),
    /import is not available/i,
  );
  assert.throws(
    () => assertImportCapability(new File(['x'], 'fixture.tiff', { type: 'image/tiff' }), 'metadata-shell', ['psd']),
    /cannot be opened by this importer/i,
  );

  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const startScreenSource = await readFile(new URL('../src/components/workspace/StartScreen.tsx', import.meta.url), 'utf8');
  const importSource = await readFile(new URL('../src/core/import.ts', import.meta.url), 'utf8');
  const exportSource = await readFile(new URL('../src/core/export.ts', import.meta.url), 'utf8');
  const trustCopySource = await readFile(new URL('../src/ui/trustCopy.ts', import.meta.url), 'utf8');
  assert.match(menuBarSource, /LUMINA_PROJECT_IMPORT_ACCEPT/);
  assert.match(menuBarSource, /PSDLITE_IMPORT_ACCEPT/);
  assert.match(menuBarSource, /PSD_METADATA_IMPORT_ACCEPT/);
  assert.match(menuBarSource, /TIFF_METADATA_IMPORT_ACCEPT/);
  assert.match(startScreenSource, /FORMAT_SUPPORT_SUMMARY/);
  assert.match(startScreenSource, /FORMAT_METADATA_POLICY_SUMMARY/);
  assert.match(importSource, /assertImportCapability/);
  assert.match(exportSource, /assertExportCapability/);
  assert.match(exportSource, /RASTER_METADATA_POLICY/);
  assert.match(trustCopySource, /formatSupportSummary/);
});

test('XCF support policy stays explicit unsupported runtime scope', async () => {
  const diagnostics = createXcfSupportDiagnostics();
  assert.equal(XCF_SUPPORT_POLICY.priority, 'P2-optional');
  assert.equal(diagnostics.support, 'unsupported');
  assert.equal(diagnostics.canImport, false);
  assert.equal(diagnostics.canExport, false);
  assert.ok(diagnostics.plannedFeatureSubset.includes('header/version validation'));
  assert.ok(diagnostics.explicitlyUnsupportedUntilParserExists.includes('native XCF export'));
  assert.ok(diagnostics.openLicensedCorpusSources.some((source) => /license/i.test(source)));
  assert.match(XCF_UNSUPPORTED_STATUS_COPY, /XCF: unsupported/);

  assert.throws(
    () => rejectXcfImport(new File(['gimp xcf v011'], 'fixture.xcf', { type: 'application/x-xcf' })),
    /XCF import is not available|XCF is not supported/i,
  );

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/xcf-support-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<XcfSupportFixture & { expected: ReturnType<typeof materializeXcfSupportFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeXcfSupportFixture(fixture), fixture.expected);
  }

  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const parserFuzzSource = await readFile(new URL('../src/core/parserFuzz.ts', import.meta.url), 'utf8');
  assert.match(menuBarSource, /XCF_UNSUPPORTED_STATUS_COPY/);
  assert.match(statusBarSource, /XCF: unsupported/);
  assert.match(parserFuzzSource, /rejectXcfImport/);
});

test('RAW camera support policy stays unsupported until licensed decoder work exists', async () => {
  const diagnostics = createRawSupportDiagnostics();
  assert.equal(RAW_SUPPORT_POLICY.runtimeSupport, 'unsupported');
  assert.equal(diagnostics.support, 'unsupported');
  assert.equal(diagnostics.canImport, false);
  assert.equal(diagnostics.canExport, false);
  assert.match(diagnostics.cameraListApproach, /No camera model is listed as supported/i);
  assert.match(diagnostics.colorAndWhiteBalance, /white balance/i);
  assert.match(diagnostics.performancePolicy, /rejected before decode/i);
  assert.ok(diagnostics.licensingRequirements.some((requirement) => /license/i.test(requirement)));
  assert.match(RAW_UNSUPPORTED_STATUS_COPY, /RAW: unsupported/);

  assert.throws(
    () => rejectRawImport(new File(['raw'], 'fixture.dng', { type: 'image/x-adobe-dng' })),
    /Camera RAW import is not available|Camera RAW formats are not supported/i,
  );

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/raw-support-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<RawCameraSupportFixture & { expected: ReturnType<typeof materializeRawCameraSupportFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeRawCameraSupportFixture(fixture), fixture.expected);
  }

  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const parserFuzzSource = await readFile(new URL('../src/core/parserFuzz.ts', import.meta.url), 'utf8');
  assert.match(menuBarSource, /RAW_UNSUPPORTED_STATUS_COPY/);
  assert.match(statusBarSource, /RAW: unsupported/);
  assert.match(parserFuzzSource, /rejectRawImport/);
});

test('PSD and TIFF metadata importers expose bounded format-specific diagnostics', async () => {
  const layeredPsd = await readPsdFile(new File([createPsdWithLayerInfoBytes(64, 48, -3)], 'layered.psd'));
  assert.equal(layeredPsd.formatLabel, 'PSD');
  assert.equal(layeredPsd.layerCountEstimate, 3);
  assert.equal(layeredPsd.mergedAlphaChannel, true);
  assert.equal(layeredPsd.sectionByteLengths.layerAndMask, 6);
  assert.equal(layeredPsd.smartFilterMetadataExpectation.editableOnImport, false);
  assert.equal(layeredPsd.smartFilterMetadataExpectation.preservesSmartFilterStack, false);
  assert.equal(layeredPsd.smartFilterMetadataExpectation.possibleSmartFilterCarrier, true);
  assert.ok(layeredPsd.unsupportedFeatureSummary.some((entry) => /Pixels are not decoded/i.test(entry)));
  assert.ok(layeredPsd.unsupportedFeatureSummary.some((entry) => /smart filters are not decoded/i.test(entry)));

  const psb = await readPsdFile(new File([createMinimalPsbBytes(80, 60)], 'large.psb'));
  assert.equal(psb.formatLabel, 'PSB');
  assert.equal(psb.version, 2);
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  assert.match(statusBarSource, /Import PSB Shell/);

  const tiff = await readTiffFile(new File([createTwoPageTiffBytes()], 'multipage.tiff', { type: 'image/tiff' }));
  assert.equal(tiff.pages, 2);
  assert.equal(tiff.pageSummaries.length, 2);
  assert.deepEqual(
    tiff.pageSummaries.map((page) => [page.index, page.width, page.height, page.compressionLabel]),
    [
      [1, 32, 24, 'Uncompressed'],
      [2, 16, 12, 'Uncompressed'],
    ],
  );
});

test('tool copy matches current runtime behavior for move and text controls', async () => {
  assert.match(MOVE_TOOL_PRIMARY_COPY, /clicked layer/i);
  assert.match(MOVE_TOOL_SECONDARY_COPY, /makes it active/i);
  assert.match(TEXT_WEIGHT_STATUS_COPY, /not available yet/i);

  const optionsBarSource = await readFile(new URL('../src/components/layout/OptionsBar.tsx', import.meta.url), 'utf8');
  assert.match(optionsBarSource, /MOVE_TOOL_PRIMARY_COPY/);
  assert.match(optionsBarSource, /MOVE_TOOL_SECONDARY_COPY/);
  assert.match(optionsBarSource, /TEXT_WEIGHT_STATUS_COPY/);
});

test('color management policy exposes current sRGB assumptions and export profile guard', async () => {
  assert.equal(COLOR_MANAGEMENT_POLICY.workingSpace, 'srgb');
  assert.equal(COLOR_MANAGEMENT_POLICY.displayProfile.detection, 'browser-managed');
  assert.equal(COLOR_MANAGEMENT_POLICY.displayProfile.override, 'ui-contract');
  assert.equal(COLOR_MANAGEMENT_POLICY.softProof.support, 'ui-contract');
  assert.equal(COLOR_MANAGEMENT_POLICY.softProof.transformAvailable, false);
  assert.equal(COLOR_MANAGEMENT_POLICY.exportProfile.sourceProfileCopied, false);
  assert.ok(COLOR_MANAGEMENT_CAPABILITY_MATRIX.some((entry) => entry.id === 'icc-transform' && entry.support === 'not-supported-yet'));
  assert.match(COLOR_MANAGEMENT_STATUS_COPY, /sRGB/i);
  assert.match(describeColorManagementPolicy(), /export ICC/i);
  assert.doesNotThrow(() => assertExportProfilePolicySafe());

  const defaultState = createDefaultColorManagementState();
  const displayOverride = updateDisplayProfileOverride(defaultState, 'display-p3-reference');
  assert.equal(displayOverride.displayProfileOverride, 'display-p3-reference');
  assert.equal(displayOverride.diagnostics.displayProfile, 'display-p3-reference');

  const softProof = requestSoftProofState(displayOverride, {
    requested: true,
    targetProfile: 'generic-cmyk',
    renderingIntent: 'relative-colorimetric',
  });
  assert.equal(softProof.softProof.requested, true);
  assert.equal(softProof.softProof.enabled, false);
  assert.equal(softProof.softProof.warning, SOFT_PROOF_UNAVAILABLE_WARNING);
  assert.deepEqual(createColorManagementDiagnostics(softProof), {
    workingSpace: 'srgb',
    displayProfileOverride: 'display-p3-reference',
    samplingColorSpace: 'composited-srgb-rgba',
    softProofRequested: true,
    softProofEnabled: false,
    softProofTargetProfile: 'generic-cmyk',
    softProofRenderingIntent: 'relative-colorimetric',
    softProofWarning: SOFT_PROOF_UNAVAILABLE_WARNING,
    exportProfileEmbedding: 'not-embedded-yet',
    sourceProfileCopiedOnExport: false,
  });

  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const exportSource = await readFile(new URL('../src/core/export.ts', import.meta.url), 'utf8');
  const importSource = await readFile(new URL('../src/core/import.ts', import.meta.url), 'utf8');
  const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');
  assert.match(statusBarSource, /COLOR_MANAGEMENT_STATUS_COPY/);
  assert.match(statusBarSource, /setDisplayProfileOverride/);
  assert.match(statusBarSource, /requestSoftProof/);
  assert.match(exportSource, /assertExportProfilePolicySafe/);
  assert.match(exportSource, /createColorManagementDiagnostics/);
  assert.match(importSource, /colorDiagnostics/);
  assert.match(storeSource, /colorManagement/);
});

test('color management DeltaE fixtures are reproducible golden validation', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/color-management-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<ColorManagementFixture & { expected: ReturnType<typeof materializeColorManagementFixture> }>;

  for (const fixture of fixtures) {
    const materialized = materializeColorManagementFixture(fixture);
    assert.deepEqual(materialized, fixture.expected);
    assert.equal(materialized.passed, true);
    assert.ok(materialized.deltaEToGolden <= fixture.maxDeltaE);
  }

  const scriptSource = await readFile(new URL('../scripts/generate-color-management-fixtures.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /materializeColorManagementFixture/);
});

test('document size guard rejects unsafe canvas dimensions before allocation', () => {
  assert.throws(
    () => assertSafeDocumentDimensions(50000, 50000, 'Oversized fixture'),
    /safe document dimension limit/,
  );
});

test('frame budget tracker records jank and long-frame counters', () => {
  const tracker = createFrameBudgetTracker();

  assert.equal(tracker.recordFrame(0), null);
  assert.equal(tracker.recordFrame(16)?.jankCount, 0);

  const longFrame = tracker.recordFrame(70);
  assert.equal(longFrame?.lastFrameMs, 54);
  assert.equal(longFrame?.jankCount, 1);
  assert.equal(longFrame?.longFrameCount, 1);
});

test('offline privacy policy is visible and no source file phones home by default', async () => {
  assert.match(PRIVACY_STATUS_COPY, /telemetry off/i);

  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  assert.match(statusBarSource, /PRIVACY_STATUS_COPY/);

  const sourceFiles = (await collectSourceFiles(srcRoot)).filter((filePath) => !filePath.endsWith(`${join('core', 'privacy.ts')}`));
  for (const filePath of sourceFiles) {
    const source = await readFile(filePath, 'utf8');
    for (const pattern of NETWORK_API_PATTERNS) {
      assert.doesNotMatch(source, pattern, `${filePath} should not use outbound network APIs by default`);
    }
  }
});

test('sensitive content mode redacts diagnostics and blocks persistent recovery and disk tile cache', async () => {
  assert.equal(canPersistSensitiveContent(false), true);
  assert.equal(canPersistSensitiveContent(true), false);
  assert.equal(redactSensitiveLabel('client-design.lumina', true, 'Private document'), 'Private document');
  assert.deepEqual(
    createPrivacySafeDiagnostics(
      {
        documentCount: 1,
        activeDocumentName: 'client-design.lumina',
        layerNames: ['Face retouch', 'Legal watermark'],
        lastError: 'Failed to read client-design.lumina',
      },
      true,
    ),
    {
      documentCount: 1,
      activeDocumentName: 'Private document',
      layerNames: ['Private layer', 'Private layer'],
      lastError: 'Redacted while sensitive mode is on',
    },
  );

  const skipped = await writeAutosaveSnapshot(
    {
      activeTool: 'move',
      primaryColor: '#000000',
      secondaryColor: '#ffffff',
      brush: {
        presetId: 'soft-round',
        size: 1,
        hardness: 100,
        opacity: 100,
        flow: 100,
        spacing: 10,
        smoothing: 0,
      },
      toolPresets: {
        textMode: 'point',
        shapePrimitive: 'rectangle',
        magicWandTolerance: 20,
        gradientReverse: false,
        backgroundRemovalTolerance: 20,
      },
      panels: {},
      activeDocumentId: null,
      documentOrder: [],
      documentsById: {},
    },
    'sensitive-session',
    { sensitiveContentMode: true },
  );
  assert.equal(skipped.ok, false);
  assert.match(skipped.skippedReason ?? '', /Sensitive content mode/i);

  setSensitiveContentModeEnabled(true);
  try {
    const tileCacheSource = await readFile(new URL('../src/core/tileCanvasCache.ts', import.meta.url), 'utf8');
    const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');
    const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
    assert.match(tileCacheSource, /isSensitiveContentModeEnabled/);
    assert.match(storeSource, /purgeAutosaveSnapshots/);
    assert.match(statusBarSource, /SENSITIVE_CONTENT_STATUS_COPY/);
    assert.equal(SENSITIVE_CONTENT_POLICY.persistentStorage.autosaveRecovery, 'disabled-when-sensitive');
    assert.match(SENSITIVE_CONTENT_STATUS_COPY, /Sensitive mode/i);
  } finally {
    setSensitiveContentModeEnabled(false);
  }
});

test('operation controller reports progress and supports cancellation', () => {
  const progress: string[] = [];
  const controller = createOperationController('Fixture operation', (update) => {
    progress.push(`${update.phase}:${update.progress}`);
  });

  controller.signal.report('half', 0.5);
  controller.cancel();

  assert.deepEqual(progress, ['half:0.5']);
  assert.throws(() => controller.signal.throwIfCancelled(), /Fixture operation was cancelled/);
});

test('crash diagnostics are memory-only and redact sensitive document context', async () => {
  clearCrashDiagnostics();
  setSensitiveContentModeEnabled(true);
  try {
    const record = captureCrashDiagnostic('manual', new Error('client-design.lumina failed'), {
      documentCount: 1,
      activeDocumentName: 'client-design.lumina',
      layerNames: ['Face retouch', 'Legal watermark'],
    });

    assert.equal(record.activeDocumentName, 'Private document');
    assert.deepEqual(record.layerNames, ['Private layer', 'Private layer']);
    assert.equal(record.stack, null);
    assert.equal(listCrashDiagnostics().length, 1);
    assert.equal(CRASH_DIAGNOSTIC_POLICY.persistence, 'memory-only');

    const appShellSource = await readFile(new URL('../src/components/layout/AppShell.tsx', import.meta.url), 'utf8');
    const nativeMainSource = await readFile(new URL('../src-tauri/src/main.rs', import.meta.url), 'utf8');
    assert.match(appShellSource, /installGlobalCrashHandlers/);
    assert.match(nativeMainSource, /install_native_panic_logger/);
    assert.match(nativeMainSource, /lumina-native-crash\.log/);
  } finally {
    setSensitiveContentModeEnabled(false);
    clearCrashDiagnostics();
  }
});

test('snapshot integrity detects modified payloads', () => {
  const payload = { version: 3, savedAt: '2026-04-16T00:00:00.000Z', state: { documentOrder: [] } };
  const integrity = createSnapshotIntegrity(payload);

  assert.doesNotThrow(() => verifySnapshotIntegrity(payload, integrity));
  assert.throws(
    () => verifySnapshotIntegrity({ ...payload, state: { documentOrder: ['tampered'] } }, integrity),
    /checksum mismatch/i,
  );
});

test('parser hardening checklist and regression cases are executable policy', () => {
  assertParserHardeningChecklistComplete(PARSER_HARDENING_CHECKLIST);
  assert.ok(PARSER_REGRESSION_CASES.some((entry) => entry.format === 'psd'));
  assert.ok(PARSER_REGRESSION_CASES.some((entry) => entry.format === 'tiff'));
  assert.ok(PARSER_REGRESSION_CASES.some((entry) => entry.format === 'project'));
  assert.ok(PARSER_REGRESSION_CASES.some((entry) => entry.format === 'xcf'));
  assert.ok(PARSER_REGRESSION_CASES.some((entry) => entry.format === 'raw'));
});

test('recovery UI and signed snapshot plumbing are present in runtime sources', async () => {
  const appShellSource = await readFile(new URL('../src/components/layout/AppShell.tsx', import.meta.url), 'utf8');
  const autosaveSource = await readFile(new URL('../src/core/autosave.ts', import.meta.url), 'utf8');
  const projectSource = await readFile(new URL('../src/core/project.ts', import.meta.url), 'utf8');
  const viewportQueueSource = await readFile(new URL('../src/core/viewportQueue.ts', import.meta.url), 'utf8');
  const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');

  assert.match(appShellSource, /RECOVERY SNAPSHOT AVAILABLE/);
  assert.match(appShellSource, /restoreRecoverySnapshot/);
  assert.match(autosaveSource, /latest-session:\$\{sessionId\}/);
  assert.match(projectSource, /createSnapshotIntegrity/);
  assert.match(projectSource, /verifySnapshotIntegrity/);
  assert.match(viewportQueueSource, /existing\?\.controller\.cancel/);
  assert.match(viewportQueueSource, /\.\.\.existing\?\.viewport/);
  assert.match(storeSource, /viewportQueue\.enqueue/);
});

test('foundation policy maps personas, scope cuts, and DoD gates to runtime evidence', async () => {
  const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')) as {
    scripts: Record<string, string>;
  };
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');

  assert.doesNotThrow(() => validateFoundationPolicy(packageJson.scripts));
  assert.ok(TARGET_PERSONAS.length >= 3);
  assert.ok(PRODUCT_PRINCIPLES.includes('local-first file ownership'));
  assert.ok(SCOPE_POLICY.some((entry) => entry.support === 'partial' && /metadata-only/i.test(entry.userMessage)));
  assert.ok(SCOPE_POLICY.some((entry) => entry.support === 'unsupported' && /not claimed|not enabled/i.test(entry.userMessage)));
  assert.ok(DEFINITION_OF_DONE_GATES.some((gate) => gate.requiredScript === 'build'));
  assert.ok(DEFINITION_OF_DONE_GATES.some((gate) => gate.requiredScript === 'lint'));
  assert.ok(DEFINITION_OF_DONE_GATES.some((gate) => gate.requiredScript === 'test'));
  assert.match(PARTIAL_SUPPORT_LABEL, /Partial/);
  assert.match(UNSUPPORTED_ALPHA_LABEL, /Not supported/);
  assert.match(readme, /Local-first ownership/);
  assert.match(readme, /Transparent limits/);
});

test('document model schema covers layer kinds and migrates legacy snapshots', () => {
  const expectedKinds = ['raster', 'text', 'shape', 'group', 'adjustment', 'smartObject'];

  assert.deepEqual(Object.keys(LAYER_KIND_SCHEMAS).sort(), expectedKinds.sort());
  assert.ok(LAYER_KIND_SCHEMAS.raster.capabilities.includes('pixels'));
  assert.ok(LAYER_KIND_SCHEMAS.group.capabilities.includes('children'));
  assert.ok(LAYER_KIND_SCHEMAS.text.serializableFields.includes('fontFamily'));

  const snapshot = {
    canvasWidth: 640,
    canvasHeight: 480,
    resolution: 72,
    rootLayerIds: ['layer-1', 'layer-2'],
    layersById: {
      'layer-1': {
        id: 'layer-1',
        parentId: null,
        name: 'Background',
        kind: 'raster',
        visible: true,
        locked: true,
        opacity: 100,
        blendMode: 'normal',
        transform: { x: 0, y: 0, width: 640, height: 480, rotation: 0 },
        fill: '#ffffff',
        strokes: [],
        gradients: [],
        retouches: [],
      },
      'layer-2': {
        id: 'layer-2',
        parentId: null,
        name: 'Layer 1',
        kind: 'raster',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        transform: { x: 0, y: 0, width: 640, height: 480, rotation: 0 },
        fill: 'rgba(0,0,0,0)',
        strokes: [],
        gradients: [],
        retouches: [],
      },
    },
    selection: {
      mode: 'none',
      bounds: null,
      polygonPoints: null,
      regions: null,
      feather: 0,
      inverted: false,
    },
  } as const;
  delete snapshot.modelVersion;
  const migrated = normalizeDocumentSnapshot(snapshot);

  assert.equal(migrated.modelVersion, DOCUMENT_MODEL_VERSION);
  assert.equal(migrated.canvasWidth, 640);
  assert.equal(migrated.canvasHeight, 480);

  const profile = estimateDocumentModelMemory(migrated);
  assert.equal(profile.layerCount, 2);
  assert.ok(profile.estimatedJsonBytes > 0);
});

test('property edits sanitize invalid numbers and remain wired to undoable commits', async () => {
  const currentTransform = { x: 10, y: 20, width: 320, height: 180, rotation: 0 };
  const sanitized = sanitizeLayerTransformPatch(currentTransform, {
    x: Number.POSITIVE_INFINITY,
    width: Number.NaN,
    height: -25,
  });

  assert.deepEqual(sanitized, { ...currentTransform, height: 25 });
  assert.equal(clampLayerOpacity(Number.NaN, 88), 88);
  assert.equal(clampLayerOpacity(-20, 88), 0);

  const engineSource = await readFile(new URL('../src/core/engine.ts', import.meta.url), 'utf8');
  assert.match(engineSource, /sanitizeLayerTransformPatch/);
  assert.match(engineSource, /clampLayerOpacity/);
  assert.match(engineSource, /commitDocumentChange\(documentId, 'Transform Layer'/);
  assert.match(engineSource, /commitDocumentChange\(documentId, 'Layer Appearance'/);
});

test('history policy bounds revision memory and records merged command scope', async () => {
  const revisions = Array.from({ length: HISTORY_MAX_REVISIONS + 5 }, (_, index) => ({
    id: `rev-${index}`,
    name: index % 2 === 0 ? 'Brush Stroke' : 'Layer Appearance',
    timestamp: index,
    snapshot: {
      modelVersion: DOCUMENT_MODEL_VERSION,
      canvasWidth: 16,
      canvasHeight: 16,
      resolution: 72,
      rootLayerIds: [],
      layersById: {},
      selection: {
        mode: 'none',
        bounds: null,
        polygonPoints: null,
        regions: null,
        feather: 0,
        inverted: false,
      },
    },
  }));
  const document = {
    id: 'doc-history',
    name: 'History fixture',
    view: {
      zoom: 100,
      panX: 0,
      panY: 0,
      activeLayerId: null,
      selectedLayerIds: [],
      pendingCropBounds: null,
      selectionCombineMode: 'replace',
      quickMaskEnabled: false,
      cloneSourcePoint: null,
      pendingPath: null,
      activeEditTarget: 'layer',
      interaction: { mode: 'idle' },
    },
    revisions,
    activeRevisionIndex: revisions.length - 1,
    savedRevisionId: 'rev-0',
    isDirty: true,
  };

  const result = applyHistoryBudget(document);

  assert.equal(document.revisions.length, HISTORY_MAX_REVISIONS);
  assert.equal(document.activeRevisionIndex, HISTORY_MAX_REVISIONS - 1);
  assert.equal(document.savedRevisionId, null);
  assert.equal(result.prunedRevisionIds.length, 5);
  assert.ok(estimateDocumentHistoryBytes(document) > 0);
  assert.equal(isMergedHistoryCommand('Brush Stroke'), true);
  assert.equal(isMergedHistoryCommand('Layer Appearance'), false);

  const engineSource = await readFile(new URL('../src/core/engine.ts', import.meta.url), 'utf8');
  assert.match(engineSource, /applyHistoryBudget\(document\)/);
});

test('compositing policy records P0 blend, effects, tile and diff contracts', async () => {
  assert.equal(resolveCanvasCompositeOperation('normal'), 'source-over');
  assert.equal(resolveCanvasCompositeOperation('multiply'), 'multiply');
  assert.equal(resolveCanvasCompositeOperation('screen'), 'screen');
  assert.equal(resolveCanvasCompositeOperation('overlay'), 'overlay');
  assert.equal(resolveCanvasCompositeOperation('soft-light'), 'soft-light');
  assert.ok(Object.values(BLEND_MODE_MATRIX).every((entry) => entry.parityTier === 'P0'));
  assert.deepEqual(LAYER_EFFECT_RENDER_ORDER, [
    'base-pixels-or-vector',
    'layer-mask',
    'vector-mask',
    'drop-shadow',
    'layer-source',
    'stroke',
    'opacity-and-blend',
  ]);
  assert.equal(TILE_COMPOSITE_POLICY.bufferLayout, 'tiled');
  assert.equal(TILE_COMPOSITE_POLICY.tileWidth, 256);
  assert.ok(VISUAL_DIFF_POLICY.p0MaxMeanChannelDelta <= 3);

  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');
  const rendererSource = await readFile(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
  assert.match(compositorSource, /resolveCanvasCompositeOperation/);
  assert.match(compositorSource, /drawBrushStrokeToContext/);
  assert.match(compositorSource, /dropShadow/);
  assert.match(compositorSource, /stroke/);
  assert.match(rendererSource, /describeLayerBuffer/);
});

test('filter and effects policy separates editable adjustments from unsupported raster filters', async () => {
  assert.equal(resolveAdjustmentFilterPolicy('levels').editability, 'editable-adjustment-layer');
  assert.equal(resolveAdjustmentFilterPolicy('hue-saturation').executionPath, 'cpu-canvas');
  assert.equal(FILTER_EFFECTS_POLICY.rasterFilters.destructiveRasterFilters.executionPath, 'not-supported-yet');
  assert.equal(FILTER_EFFECTS_POLICY.gpuAcceleration.supportedFilters.length, 0);
  assert.equal(FILTER_EFFECTS_POLICY.psdSmartFilterMetadata.editableOnImport, false);
  assert.equal(FILTER_EFFECTS_POLICY.psdAdjustmentLayerMetadata.mapsToNativeAdjustmentLayer, false);
  assert.equal(FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden.maxChannelDelta, 0);

  const graph = assertFilterGraphWithinPolicy({
    width: 2048,
    height: 2048,
    filterCount: 2,
    purpose: 'adjustment-layer',
  });
  assert.equal(graph.executionPath, 'cpu-canvas');
  assert.ok(graph.estimatedBytes <= FILTER_EFFECTS_POLICY.graphBudget.maxAdjustmentGraphBytes);
  assert.throws(
    () =>
      assertFilterGraphWithinPolicy({
        width: 8192,
        height: 8192,
        filterCount: 3,
        purpose: 'adjustment-layer',
      }),
    /memory budget/i,
  );

  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');
  const exportSource = await readFile(new URL('../src/core/export.ts', import.meta.url), 'utf8');
  assert.match(compositorSource, /resolveAdjustmentFilterPolicy/);
  assert.match(compositorSource, /assertFilterGraphWithinPolicy/);
  assert.match(compositorSource, /applyAdjustmentFilterToPixel/);
  assert.match(exportSource, /assertFilterExportPolicySafe/);
});

test('filter adjustment fixtures enforce numeric tolerance policy', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/filter-effects-fixtures.json', import.meta.url), 'utf8'),
  ) as AdjustmentFilterGoldenFixture[];

  for (const fixture of fixtures) {
    assert.deepEqual(materializeAdjustmentFilterFixture(fixture), fixture.expected);
    const tolerance = validateAdjustmentFilterGoldenFixture(fixture);
    assert.equal(tolerance.maxChannelDelta, 0);
    assert.equal(tolerance.meanChannelDelta, 0);
    assert.equal(tolerance.passed, true);
  }

  const diagnostics = createFilterEffectsDiagnostics();
  assert.deepEqual(diagnostics.adjustmentTolerance, FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden);
  assert.equal(diagnostics.psdSmartFilterMetadata.importSupport, 'metadata-only-not-decoded');
  assert.equal(diagnostics.psdAdjustmentLayerMetadata.mapsToNativeAdjustmentLayer, false);
  assert.equal(assertFilterExportPolicySafe().psdSmartFilterMetadata.preservesSmartFilterStack, false);

  const scriptSource = await readFile(new URL('../scripts/generate-filter-effects-fixtures.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /materializeAdjustmentFilterFixture/);
});

test('parity matrix policy defines columns, version labels and user-visible warning rules', () => {
  assert.deepEqual(PARITY_MATRIX_COLUMNS, [
    'id',
    'label',
    'psdImport',
    'exportSupport',
    'editingSupport',
    'performanceNote',
    'changedIn',
    'evidence',
    'userWarning',
  ]);
  assert.match(PARITY_MATRIX_VERSION, /runtime-policy/);

  const validation = validateParityMatrixRows();
  assert.equal(validation.passed, true);
  assert.equal(validation.failures.length, 0);
  assert.ok(PARITY_MATRIX_ROWS.some((row) => row.id === 'cpu-adjustment-layers' && row.editingSupport === 'partial'));
  assert.ok(PARITY_MATRIX_ROWS.some((row) => row.id === 'destructive-gpu-smart-filters' && row.editingSupport === 'none'));
  assert.ok(resolveParityUserWarnings().some((warning) => /smart filters are not supported/i.test(warning.message)));
});

test('runtime tool baseline catalog drives shortcuts, unsupported messaging and UI wiring', async () => {
  const validation = validateToolBaselineCatalog();
  assert.equal(validation.passed, true);
  assert.deepEqual(validation.errors, []);
  assert.equal(TOOL_BASELINE_CATALOG.length, TOOL_IDS.length);

  const diagnostics = createToolBaselineDiagnostics();
  assert.equal(diagnostics.totalTools, TOOL_IDS.length);
  assert.equal(diagnostics.unsupportedCount, 0);
  assert.equal(diagnostics.unsupportedMessageCount, UNSUPPORTED_TOOL_MESSAGES.length);
  assert.ok(diagnostics.shortcutCount > 0);
  assert.match(TOOL_BASELINE_STATUS_COPY, /runtime-wired tools/i);

  assert.equal(resolveToolShortcut({ key: 'v' }), 'move');
  assert.equal(resolveToolShortcut({ key: 'B' }), 'brush');
  assert.equal(resolveToolShortcut({ key: 'b', shiftKey: true }), 'pencil');
  assert.equal(resolveToolShortcut({ key: 'g' }), 'gradient');
  assert.equal(resolveToolShortcut({ key: 'i' }), 'eyedropper');
  assert.equal(isToolRuntimeSupported('eyedropper'), true);
  assert.match(resolveUnsupportedToolMessage('smudge') ?? '', /not implemented/i);

  const toolbarSource = await readFile(new URL('../src/components/layout/Toolbar.tsx', import.meta.url), 'utf8');
  const appShellSource = await readFile(new URL('../src/components/layout/AppShell.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');

  assert.match(toolbarSource, /TOOL_BASELINE_CATALOG/);
  assert.match(toolbarSource, /disabled=\{!runtimeSupported\}/);
  assert.match(appShellSource, /resolveToolShortcut/);
  assert.doesNotMatch(appShellSource, /const TOOL_SHORTCUTS/);
  assert.match(statusBarSource, /getToolCatalogEntry/);
  assert.match(menuBarSource, /createToolBaselineDiagnostics/);
  assert.match(storeSource, /isToolRuntimeSupported/);
  assert.match(storeSource, /resolveUnsupportedToolMessage/);
});

test('persistent tool shortcut map validates conflicts and survives storage reloads', async () => {
  const defaults = createDefaultToolShortcutMap();
  assert.equal(resolveToolShortcutFromMap(defaults, { key: 'v' }), 'move');
  assert.equal(resolveToolShortcutFromMap(defaults, { key: 'b', shiftKey: true }), 'pencil');

  const customized = {
    ...defaults,
    move: { key: 'k', display: 'K' },
  };
  const validation = validateToolShortcutMap(customized);
  assert.equal(validation.passed, true);
  assert.equal(resolveToolShortcutFromMap(customized, { key: 'k' }), 'move');
  assert.equal(resolveToolShortcutFromMap(customized, { key: 'v' }), null);

  const storage = new MemoryShortcutStorage();
  assert.equal(writePersistedToolShortcutMap(storage, customized), true);
  assert.ok(storage.getItem(TOOL_SHORTCUT_STORAGE_KEY));
  const reloaded = readPersistedToolShortcutMap(storage);
  assert.equal(reloaded.persisted, true);
  assert.equal(resolveToolShortcutFromMap(reloaded.map, { key: 'k' }), 'move');

  const duplicate = validateToolShortcutMap({
    ...defaults,
    pencil: { key: 'b', display: 'B' },
  });
  assert.equal(duplicate.passed, false);
  assert.ok(duplicate.failures.some((failure) => /conflicts with Brush Tool/i.test(failure.message)));

  const reserved = validateToolShortcutMap({
    ...defaults,
    move: { key: 'q', display: 'Q' },
  });
  assert.equal(reserved.passed, false);
  assert.ok(reserved.failures.some((failure) => /Quick Mask/i.test(failure.message)));

  const globalConflict = validateToolShortcutMap({
    ...defaults,
    move: { key: 's', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + S' },
  });
  assert.equal(globalConflict.passed, false);
  assert.ok(globalConflict.failures.some((failure) => /Save Session Snapshot/i.test(failure.message)));

  assert.deepEqual(
    shortcutBindingFromKeyboardEvent({
      key: 'K',
      shiftKey: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
    } as KeyboardEvent),
    { key: 'k', display: 'K' },
  );

  const appShellSource = await readFile(new URL('../src/components/layout/AppShell.tsx', import.meta.url), 'utf8');
  const toolbarSource = await readFile(new URL('../src/components/layout/Toolbar.tsx', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');
  assert.match(appShellSource, /resolveToolShortcutFromMap/);
  assert.match(appShellSource, /shortcutBindingFromKeyboardEvent/);
  assert.match(toolbarSource, /getToolShortcutBinding/);
  assert.match(menuBarSource, /Shortcut Map:/);
  assert.match(statusBarSource, /Shortcuts:/);
  assert.match(storeSource, /writePersistedToolShortcutMap/);
});

test('interaction input policy centralizes pointer modifiers and pressure normalization', async () => {
  assert.equal(resolveSelectionModifierMode({ shiftKey: false, ctrlKey: false, metaKey: false }), 'replace');
  assert.equal(resolveSelectionModifierMode({ shiftKey: true, ctrlKey: false, metaKey: false }), 'add');
  assert.equal(resolveSelectionModifierMode({ shiftKey: true, ctrlKey: true, metaKey: false }), 'toggle');

  assert.deepEqual(
    resolvePointerInteractionModifiers({
      shiftKey: true,
      ctrlKey: false,
      metaKey: false,
      altKey: true,
      pointerType: 'pen',
      pressure: 0.42,
    }),
    {
      appendSelection: true,
      toggleSelection: false,
      altKey: true,
      pressure: 0.42,
      pointerKind: 'pen',
      selectionMode: 'add',
    },
  );
  assert.equal(normalizePointerPressure(0), 1);
  assert.equal(normalizePointerPressure(4), 1);
  assert.ok(INTERACTION_INPUT_POLICY.accessibilityFallbacks.some((entry) => /Toolbar buttons/i.test(entry)));

  const canvasSource = await readFile(new URL('../src/components/workspace/Canvas.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  assert.match(canvasSource, /resolvePointerInteractionModifiers/);
  assert.match(canvasSource, /normalizePointerPressure/);
  assert.match(statusBarSource, /Select Mode:/);
});

test('high-DPI hit-test fixtures cover canvas coordinate mapping and pointer modifiers', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/high-dpi-hit-test-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<HighDpiHitTestFixture & { expected: ReturnType<typeof materializeHighDpiHitTestFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializeHighDpiHitTestFixture(fixture), fixture.expected);
  }

  assert.ok(fixtures.some((fixture) => fixture.devicePixelRatio > 1 && fixture.pointer.pointerType === 'pen'));
  assert.ok(fixtures.some((fixture) => fixture.pointer.pointerType === 'touch'));
  const scriptSource = await readFile(new URL('../scripts/generate-high-dpi-hit-test-fixtures.ts', import.meta.url), 'utf8');
  const canvasSource = await readFile(new URL('../src/components/workspace/Canvas.tsx', import.meta.url), 'utf8');
  assert.match(scriptSource, /materializeHighDpiHitTestFixture/);
  assert.match(canvasSource, /screenToCanvasPointFromStageRect/);
  assert.match(canvasSource, /resolvePointerInteractionModifiers/);
});

test('onboarding keyboard layout presets persist and expose coach marks honestly', async () => {
  const storage = new MemoryOnboardingStorage();
  assert.equal(writePersistedOnboardingState(storage, DEFAULT_ONBOARDING_STATE), true);
  assert.ok(storage.getItem(ONBOARDING_STORAGE_KEY));

  const reloaded = readPersistedOnboardingState(storage);
  assert.equal(reloaded.state.selectedKeyboardLayout, 'lumina');
  assert.equal(reloaded.state.wizardCompleted, false);

  const gimpPreset = validateKeyboardLayoutPreset('gimp');
  assert.equal(gimpPreset.validation.passed, true);
  assert.equal(resolveKeyboardLayoutMap('photoshop').move?.display, 'V');
  assert.equal(resolveKeyboardLayoutMap('gimp').move?.display, 'M');
  assert.ok(Object.values(KEYBOARD_LAYOUT_PRESETS).every((preset) => validateKeyboardLayoutPreset(preset.id).validation.passed));

  const coachMark = resolveNextOnboardingCoachMark(
    {
      wizardCompleted: true,
      dontShowAgain: false,
      coachMarksEnabled: true,
      selectedKeyboardLayout: 'photoshop',
      dismissedCoachMarks: [],
    } satisfies PersistedOnboardingState,
    {
      activeTool: 'move',
      colorPanelOpen: true,
      workspacePersisted: false,
      shortcutsPersisted: false,
    },
  );
  assert.equal(coachMark?.id, 'toolbar-shortcuts');

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/onboarding-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<
    {
      id: string;
      presetId: 'lumina' | 'photoshop' | 'gimp';
      state?: Partial<PersistedOnboardingState>;
      context: Parameters<typeof materializeOnboardingFixture>[0]['context'];
      expected: ReturnType<typeof materializeOnboardingFixture>;
    }
  >;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeOnboardingFixture(fixture), fixture.expected);
  }

  const appShellSource = await readFile(new URL('../src/components/layout/AppShell.tsx', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-onboarding-fixtures.ts', import.meta.url), 'utf8');
  assert.match(appShellSource, /WELCOME TO LUMINA/);
  assert.match(appShellSource, /resolveNextOnboardingCoachMark/);
  assert.match(menuBarSource, /Open Onboarding/);
  assert.match(statusBarSource, /Layout:/);
  assert.match(scriptSource, /materializeOnboardingFixture/);
});

test('network-link fixtures stay deterministic for downgrade, credential and localhost guards', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/network-link-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<NetworkLinkFixture & { expected: ReturnType<typeof materializeNetworkLinkFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializeNetworkLinkFixture(fixture), fixture.expected);
  }
});

test('workspace layout presets serialize panel state with bounded panel width', async () => {
  assert.equal(WORKSPACE_PANEL_WIDTH_POLICY.min, 240);
  assert.equal(validateWorkspaceLayout(WORKSPACE_PRESETS.photo).passed, true);
  assert.equal(validateWorkspaceLayout(WORKSPACE_PRESETS.painting).passed, true);
  assert.equal(validateWorkspaceLayout(WORKSPACE_PRESETS.ui).passed, true);

  const invalid = validateWorkspaceLayout({
    ...WORKSPACE_PRESETS.photo,
    panelColumnWidth: 120,
  });
  assert.equal(invalid.passed, false);
  assert.ok(invalid.failures.some((failure) => /Panel column width/i.test(failure)));

  const storage = new MemoryWorkspaceStorage();
  assert.equal(writePersistedWorkspaceLayout(storage, WORKSPACE_PRESETS.painting), true);
  assert.ok(storage.getItem(WORKSPACE_LAYOUT_STORAGE_KEY));
  const reloaded = readPersistedWorkspaceLayout(storage);
  assert.equal(reloaded.persisted, true);
  assert.equal(reloaded.layout.presetId, 'painting');
  assert.equal(reloaded.layout.panelColumnWidth, 304);

  const reordered = reorderWorkspacePanel(WORKSPACE_PRESETS.painting, 'layers', 'color');
  assert.deepEqual(
    Object.values(reordered.panels)
      .sort((a, b) => a.order - b.order)
      .map((panel) => panel.id),
    ['layers', 'color', 'properties', 'history', 'trust', 'navigator'],
  );

  const compact = resolveWorkspaceLayoutForViewport(WORKSPACE_PRESETS.photo, {
    width: 640,
    height: 720,
    devicePixelRatio: 2,
    monitorCount: 1,
  });
  assert.equal(compact.mode, 'compact');
  assert.equal(compact.panelColumnWidth, WORKSPACE_PANEL_WIDTH_POLICY.min);

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/workspace-layout-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<WorkspaceLayoutFixture & { expected: ReturnType<typeof materializeWorkspaceLayoutFixture> }>;
  for (const fixture of fixtures) {
    assert.deepEqual(materializeWorkspaceLayoutFixture(fixture), fixture.expected);
  }

  const panelsAreaSource = await readFile(new URL('../src/components/layout/PanelsArea.tsx', import.meta.url), 'utf8');
  const menuBarSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  const statusBarSource = await readFile(new URL('../src/components/layout/StatusBar.tsx', import.meta.url), 'utf8');
  const storeSource = await readFile(new URL('../src/store/editorStore.ts', import.meta.url), 'utf8');
  const engineSource = await readFile(new URL('../src/core/engine.ts', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-workspace-layout-fixtures.ts', import.meta.url), 'utf8');
  assert.match(panelsAreaSource, /panelColumnWidth/);
  assert.match(panelsAreaSource, /draggable/);
  assert.match(menuBarSource, /Workspace: Photo/);
  assert.match(statusBarSource, /Workspace:/);
  assert.match(storeSource, /reorderWorkspacePanel/);
  assert.match(storeSource, /readPersistedWorkspaceLayout/);
  assert.match(engineSource, /applyPanelLayout/);
  assert.match(scriptSource, /materializeWorkspaceLayoutFixture/);
});

test('trust inspector reports honest format color export and performance limits', () => {
  const report = createTrustInspectorReport({
    document: {
      id: 'doc-psd',
      name: 'client.psd',
      width: 5000,
      height: 4000,
      resolution: 300,
      zoom: 100,
      panX: 0,
      panY: 0,
      activeEditTarget: 'layer',
      selectionCombineMode: 'replace',
      quickMaskEnabled: false,
      interactionMode: 'idle',
      selection: {
        mode: 'none',
        bounds: null,
        feather: 0,
        inverted: false,
      },
      cropPreview: null,
      layerMarqueePreview: null,
      cloneSourcePoint: null,
      pendingPath: null,
      interactionPreview: {
        paintStroke: null,
        retouchStroke: null,
        lassoPoints: null,
      },
      compositeVersion: 'test',
      guides: [],
      scene: {
        width: 5000,
        height: 4000,
        effects: {
          brightness: 0,
          contrast: 0,
          saturation: 0,
          hueRotate: 0,
          vibrance: 0,
        },
        layers: [],
      },
      layers: [
        {
          id: 'layer-1',
          parentId: null,
          name: 'Layer 1',
          visible: true,
          locked: false,
          opacity: 100,
          blendMode: 'normal',
          type: 'image',
          kind: 'raster',
          depth: 0,
          transform: {
            x: 0,
            y: 0,
            width: 5000,
            height: 4000,
            rotation: 0,
          },
        },
      ],
      activeLayerId: 'layer-1',
      selectedLayerIds: ['layer-1'],
      history: [
        {
          id: 'rev-1',
          name: 'Import PSD Shell',
          timestamp: 1,
        },
      ],
      activeHistoryIndex: 0,
      dirty: false,
    },
    performanceMetrics: {
      lastFrameMs: 33,
      averageFrameMs: 20,
      jankCount: 2,
      longFrameCount: 1,
      estimatedMemoryMb: 640,
      tileCount: 120,
      shell: 'browser',
      compositePath: 'cpu',
      brushPreviewPath: 'cpu',
      shaderCompileMs: 0,
      brushPreviewMs: 0,
      previewLodTier: 'half',
    },
    colorManagement: createDefaultColorManagementState(),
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
  });

  assert.equal(report.summarySeverity, 'critical');
  assert.ok(report.format.some((item) => item.value === 'PSD metadata shell' && item.severity === 'critical'));
  assert.ok(report.color.some((item) => /sRGB assumptions/i.test(item.detail)));
  assert.ok(report.export.some((item) => /Flattened raster wrapper/i.test(item.value)));
  assert.ok(report.performance.some((item) => item.id === 'composite-path' && item.value === 'CPU'));
});

test('export contract validator reports passed raster and SVG wrapper contracts', async () => {
  const baseDocument = {
    id: 'doc-export',
    name: 'poster.lumina',
    width: 1280,
    height: 720,
    resolution: 72,
    zoom: 100,
    panX: 0,
    panY: 0,
    activeEditTarget: 'layer' as const,
    selectionCombineMode: 'replace' as const,
    quickMaskEnabled: false,
    interactionMode: 'idle' as const,
    selection: {
      mode: 'none' as const,
      bounds: null,
      feather: 0,
      inverted: false,
    },
    cropPreview: null,
    layerMarqueePreview: null,
    cloneSourcePoint: null,
    pendingPath: null,
    interactionPreview: {
      paintStroke: null,
      retouchStroke: null,
      lassoPoints: null,
    },
    compositeVersion: 'test',
    guides: [],
    scene: {
      width: 1280,
      height: 720,
      effects: {
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hueRotate: 0,
        vibrance: 0,
      },
      layers: [],
    },
    layers: [],
    activeLayerId: null,
    selectedLayerIds: [],
    history: [
      {
        id: 'rev-1',
        name: 'New Document',
        timestamp: 1,
      },
    ],
    activeHistoryIndex: 0,
    dirty: false,
  };

  const pngReport = validateExportContract({
    document: baseDocument,
    format: 'png',
    filename: 'poster.png',
    blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
    saved: true,
    createdAt: '2026-04-18T00:00:00.000Z',
  });
  assert.equal(pngReport.status, 'passed');
  assert.ok(pngReport.passedChecks.some((check) => /MIME type is image\/png/i.test(check)));
  assert.ok(pngReport.warnings.some((warning) => /flattened output/i.test(warning)));

  const svgReport = validateExportContract({
    document: baseDocument,
    format: 'svg',
    filename: 'poster.svg',
    blob: new Blob(['<svg><image href="data:image/png;base64,AA==" /></svg>'], { type: 'image/svg+xml;charset=utf-8' }),
    svgMarkup: '<svg><image href="data:image/png;base64,AA==" /></svg>',
    saved: true,
    createdAt: '2026-04-18T00:00:00.000Z',
  });
  assert.equal(svgReport.status, 'passed');
  assert.ok(svgReport.passedChecks.some((check) => /embedded flattened PNG/i.test(check)));
  assert.ok(svgReport.warnings.some((warning) => /not editable vector/i.test(warning)));

  const failedReport = validateExportContract({
    document: baseDocument,
    format: 'jpeg',
    filename: 'poster.png',
    blob: new Blob([], { type: 'image/png' }),
    saved: false,
    createdAt: '2026-04-18T00:00:00.000Z',
  });
  assert.equal(failedReport.status, 'failed');
  assert.ok(failedReport.failedChecks.length >= 3);
});

test('visual diff reports revision snapshot changes without pixel rendering', () => {
  const beforeSnapshot = {
    canvasWidth: 800,
    canvasHeight: 600,
    resolution: 72,
    rootLayerIds: ['layer-1'],
    layersById: {
      'layer-1': {
        id: 'layer-1',
        parentId: null,
        name: 'Base',
        kind: 'raster' as const,
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal' as const,
        transform: {
          x: 0,
          y: 0,
          width: 800,
          height: 600,
          rotation: 0,
        },
        fill: '#ffffff',
        strokes: [],
        gradients: [],
        retouches: [],
      },
    },
    selection: {
      mode: 'none' as const,
      bounds: null,
      feather: 0,
      inverted: false,
    },
  };
  const afterSnapshot = structuredClone(beforeSnapshot);
  afterSnapshot.layersById['layer-1'].opacity = 80;
  afterSnapshot.layersById['layer-2'] = {
    id: 'layer-2',
    parentId: null,
    name: 'Text block',
    kind: 'text' as const,
    visible: true,
    locked: false,
    opacity: 100,
    blendMode: 'normal' as const,
    transform: {
      x: 20,
      y: 24,
      width: 240,
      height: 80,
      rotation: 0,
    },
    text: 'Hello',
    color: '#111111',
    fontFamily: 'Inter',
    fontSize: 32,
    align: 'left' as const,
    mode: 'point' as const,
    tracking: 0,
    leading: 1.1,
  };
  afterSnapshot.rootLayerIds.push('layer-2');
  afterSnapshot.selection = {
    mode: 'bounds',
    bounds: {
      x: 10,
      y: 10,
      width: 100,
      height: 120,
    },
    feather: 0,
    inverted: false,
  };

  const unchanged = createVisualDiffReport(
    {
      id: 'rev-before',
      name: 'Before',
      timestamp: 1,
      snapshot: beforeSnapshot,
    },
    {
      id: 'rev-before-copy',
      name: 'Before Copy',
      timestamp: 2,
      snapshot: structuredClone(beforeSnapshot),
    },
  );
  assert.equal(unchanged.status, 'empty');

  const changed = createVisualDiffReport(
    {
      id: 'rev-before',
      name: 'Before',
      timestamp: 1,
      snapshot: beforeSnapshot,
    },
    {
      id: 'rev-after',
      name: 'After',
      timestamp: 2,
      snapshot: afterSnapshot,
    },
  );
  assert.equal(changed.status, 'changed');
  assert.equal(changed.layerDelta, 1);
  assert.equal(changed.selectionChanged, true);
  assert.ok(changed.changedLayers.some((layer) => layer.layerId === 'layer-1' && layer.fields.includes('opacity')));
  assert.ok(changed.changedLayers.some((layer) => layer.layerId === 'layer-2' && layer.changeType === 'added'));
  assert.match(changed.summary, /2 layer changes/);
});

test('performance risk classifier escalates canvas layer memory and frame pressure', () => {
  const document = {
    id: 'doc-risk',
    name: 'huge.lumina',
    width: 9000,
    height: 8000,
    resolution: 300,
    zoom: 100,
    panX: 0,
    panY: 0,
    activeEditTarget: 'layer' as const,
    selectionCombineMode: 'replace' as const,
    quickMaskEnabled: false,
    interactionMode: 'paint' as const,
    selection: {
      mode: 'none' as const,
      bounds: null,
      feather: 0,
      inverted: false,
    },
    cropPreview: null,
    layerMarqueePreview: null,
    cloneSourcePoint: null,
    pendingPath: null,
    interactionPreview: {
      paintStroke: null,
      retouchStroke: null,
      lassoPoints: null,
    },
    compositeVersion: 'risk',
    guides: [],
    scene: {
      width: 9000,
      height: 8000,
      effects: {
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hueRotate: 0,
        vibrance: 0,
      },
      layers: [],
    },
    layers: Array.from({ length: 130 }, (_, index) => ({
      id: `layer-${index}`,
      parentId: null,
      name: `Layer ${index}`,
      visible: true,
      locked: false,
      opacity: 100,
      blendMode: 'normal' as const,
      type: 'image' as const,
      kind: 'raster' as const,
      depth: 0,
      transform: {
        x: 0,
        y: 0,
        width: 9000,
        height: 8000,
        rotation: 0,
      },
    })),
    activeLayerId: 'layer-0',
    selectedLayerIds: ['layer-0'],
    history: [],
    activeHistoryIndex: 0,
    dirty: false,
  };
  const report = classifyPerformanceRisk({
    document,
    performanceMetrics: {
      lastFrameMs: 120,
      averageFrameMs: 70,
      jankCount: 12,
      longFrameCount: 24,
      estimatedMemoryMb: 1400,
      tileCount: 900,
      shell: 'browser',
      compositePath: 'cpu',
      brushPreviewPath: 'cpu',
      shaderCompileMs: 0,
      brushPreviewMs: 0,
      previewLodTier: 'quarter',
    },
  });

  assert.equal(report.level, 'critical');
  assert.ok(report.reasons.some((reason) => reason.id === 'canvas-size' && reason.level === 'critical'));
  assert.ok(report.reasons.some((reason) => reason.id === 'layer-count' && reason.level === 'critical'));
  assert.ok(report.reasons.some((reason) => reason.id === 'memory' && reason.level === 'critical'));
  assert.match(report.summary, /CRITICAL risk/);

  const lightweight = classifyPerformanceRisk({
    document: {
      ...document,
      width: 800,
      height: 600,
      layers: document.layers.slice(0, 2),
    },
    performanceMetrics: {
      lastFrameMs: 8,
      averageFrameMs: 10,
      jankCount: 0,
      longFrameCount: 0,
      estimatedMemoryMb: 24,
      tileCount: 8,
      shell: 'browser',
      compositePath: 'cpu',
      brushPreviewPath: 'cpu',
      shaderCompileMs: 0,
      brushPreviewMs: 0,
      previewLodTier: 'full',
    },
  });
  assert.equal(lightweight.level, 'ok');
});

test('workspace layout fixtures include compact and multi-monitor cases', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/workspace-layout-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<WorkspaceLayoutFixture & { expected: ReturnType<typeof materializeWorkspaceLayoutFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializeWorkspaceLayoutFixture(fixture), fixture.expected);
  }

  assert.ok(fixtures.some((fixture) => fixture.viewport.monitorCount > 1));
  assert.ok(fixtures.some((fixture) => fixture.viewport.width < 900));
});

test('panel performance policy keeps long layer lists virtualized and panel alerts actionable', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/panel-performance-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<PanelPerformanceFixture & { expected: ReturnType<typeof materializePanelPerformanceFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializePanelPerformanceFixture(fixture), fixture.expected);
  }

  const virtualized = materializePanelPerformanceFixture({
    id: 'ten-k-layer-scroll',
    totalRows: 10_000,
    scrollTop: 160_000,
    viewportHeight: 720,
  });
  assert.equal(virtualized.virtualWindow.enabled, true);
  assert.ok(virtualized.virtualWindow.endIndex - virtualized.virtualWindow.startIndex < 80);
  assert.equal(PANEL_PERFORMANCE_POLICY.panelUpdateThrottleMs, 50);

  const notice = resolvePanelAlertNotice('Workspace layout failed validation.');
  assert.equal(notice?.severity, 'warning');
  assert.match(notice?.action ?? '', /panel open|workspace preset/i);

  const benchmark = runPanelPerformanceBenchmark();
  assert.equal(benchmark.failures.length, 0);
  assert.ok(benchmark.reductionRatio > 50);

  const layersPanelSource = await readFile(new URL('../src/components/panels/LayersPanel.tsx', import.meta.url), 'utf8');
  const propertiesSource = await readFile(new URL('../src/components/panels/PropertiesPanel.tsx', import.meta.url), 'utf8');
  const historySource = await readFile(new URL('../src/components/panels/HistoryPanel.tsx', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-panel-performance-fixtures.ts', import.meta.url), 'utf8');
  const benchmarkSource = await readFile(new URL('../scripts/run-panel-performance-benchmark.ts', import.meta.url), 'utf8');
  assert.match(layersPanelSource, /resolveVirtualPanelWindow/);
  assert.match(layersPanelSource, /PanelNotice/);
  assert.match(propertiesSource, /usePanelThrottledValue/);
  assert.match(historySource, /usePanelThrottledValue/);
  assert.match(scriptSource, /materializePanelPerformanceFixture/);
  assert.match(benchmarkSource, /runPanelPerformanceBenchmark/);
});

test('hybrid render policy blacklists known low-tier adapters and keeps numeric tolerance executable', async () => {
  assert.equal(HYBRID_RENDER_SURFACE_POLICY.documentComposite.preferredPath, 'cpu');
  assert.equal(HYBRID_RENDER_SURFACE_POLICY.brushPreview.preferredPath, 'gpu');
  assert.ok(GPU_RENDERER_BLACKLIST.some((entry) => entry.match === 'swiftshader'));

  const blocked = shouldBlacklistGpuAdapter({
    vendor: 'Google Inc.',
    renderer: 'ANGLE (Google, SwiftShader Device)',
  });
  assert.equal(blocked.blocked, true);

  const supported = detectHybridRenderSupportFromAdapter(
    {
      vendor: 'Intel',
      renderer: 'Intel Iris Xe',
    },
    { webgl2Available: true },
  );
  assert.equal(supported.path, 'gpu');

  const fallback = detectHybridRenderSupportFromAdapter(
    {
      vendor: null,
      renderer: null,
    },
    { webgl2Available: false },
  );
  assert.equal(fallback.path, 'cpu');
  assert.equal(isWithinNumericTolerance([1, 0.8, 0.25], [0.98, 0.77, 0.3], CPU_GPU_NUMERIC_TOLERANCE), true);
  assert.equal(isWithinNumericTolerance([1, 0.8, 0.25], [0.6, 0.3, 0.9], CPU_GPU_NUMERIC_TOLERANCE), false);

  const canvasSource = await readFile(new URL('../src/components/workspace/Canvas.tsx', import.meta.url), 'utf8');
  const previewRendererSource = await readFile(new URL('../src/core/brushPreviewRenderer.ts', import.meta.url), 'utf8');
  assert.match(canvasSource, /createBrushPreviewRenderer/);
  assert.match(previewRendererSource, /validateGpuPreviewParity/);
  assert.match(previewRendererSource, /ShaderProgramCache/);
});

test('brush engine smooths input and records dab-based committed strokes', () => {
  const start = appendBrushStrokePoint(
    {
      id: 'stroke-1',
      mode: 'paint',
      color: '#ff0000',
      size: 24,
      hardness: 36,
      opacity: 82,
      points: [],
    },
    { x: 10, y: 10, pressure: 1 },
    { spacing: 12, smoothing: 32 },
    { final: true },
  );

  const extended = appendBrushStrokePoint(
    start,
    { x: 46, y: 22, pressure: 0.7 },
    { spacing: 12, smoothing: 32 },
  );

  assert.ok((extended.dabs?.length ?? 0) >= 2);
  assert.equal(extended.spacing, 12);
  assert.equal(extended.smoothing, 32);
  assert.ok(resolveBrushSpacingPx(24, 12, 1) > 0);

  const smoothed = smoothBrushPoint(
    { x: 10, y: 10, pressure: 1 },
    { x: 30, y: 10, pressure: 0.5 },
    50,
  );
  assert.ok(smoothed.x > 10 && smoothed.x < 30);
  assert.ok(smoothed.pressure < 1 && smoothed.pressure > 0.5);
});

test('selection and mask runtime keeps quick mask, feather preview, and combined raster/vector masks wired', async () => {
  const engineSource = await readFile(new URL('../src/core/engine.ts', import.meta.url), 'utf8');
  const selectionSource = await readFile(new URL('../src/core/selection.ts', import.meta.url), 'utf8');
  const canvasSource = await readFile(new URL('../src/components/workspace/Canvas.tsx', import.meta.url), 'utf8');
  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');

  assert.match(engineSource, /setSelectionFeather/);
  assert.match(engineSource, /Math\.max\(0, Math\.min\(250, feather\)\)/);
  assert.match(engineSource, /toggleQuickMask/);
  assert.match(engineSource, /selectFromActiveMask/);
  assert.match(selectionSource, /renderSelectionMaskToCanvas/);
  assert.match(selectionSource, /selection\.feather/);
  assert.match(selectionSource, /resolveSelectionPreviewSize/);
  assert.match(selectionSource, /resolveSelectionContourSampleStep/);
  assert.match(canvasSource, /renderSelectionMaskToCanvas/);
  assert.match(canvasSource, /resolveSelectionStressProfile/);
  assert.match(canvasSource, /quickMaskEnabled/);
  assert.match(compositorSource, /layer\.mask\?\.enabled/);
  assert.match(compositorSource, /layer\.vectorMask\?\.enabled/);
});

test('selection parity fixtures lock anti-aliased edges and large-preview scaling contracts', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/selection-parity-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<Parameters<typeof materializeSelectionFixture>[0] & { expected: ReturnType<typeof materializeSelectionFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializeSelectionFixture(fixture), fixture.expected);
  }

  const scriptSource = await readFile(new URL('../scripts/generate-selection-parity-fixtures.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /materializeSelectionFixture/);
  assert.ok(SELECTION_RENDER_POLICY.previewPixelBudget > 0);
});

test('large selection stress profile keeps preview bytes bounded and contour sampling adaptive', async () => {
  const profile = resolveSelectionStressProfile(8192, 8192);
  const metrics = runSelectionStressBenchmark(8192, 8192, 5);

  assert.equal(profile.scaledPreview, true);
  assert.ok(profile.previewBytes < profile.sourceBytes);
  assert.ok(profile.contourSampleStep >= 2);
  assert.equal(metrics.previewBytes, profile.previewBytes);
  assert.equal(metrics.totalPreviewBytesAllocated, profile.previewBytes * 5);

  const scriptSource = await readFile(new URL('../scripts/run-selection-stress.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /runSelectionStressBenchmark/);
});

test('tile LOD policy centralizes preview-vs-full-resolution render tiers', () => {
  assert.equal(TILE_LOD_POLICY.tileSize, 256);

  const idle = resolvePreviewLod({
    width: 1200,
    height: 900,
    interactionMode: 'idle',
  });
  assert.equal(idle.tier, 'full');

  const medium = resolvePreviewLod({
    width: 3200,
    height: 2400,
    interactionMode: 'moveLayer',
  });
  assert.equal(medium.maxPreviewPixels, TILE_LOD_POLICY.mediumInteractionPreviewBudget);
  assert.ok(medium.tier === 'half' || medium.tier === 'quarter');

  const low = resolvePreviewLod({
    width: 6000,
    height: 4000,
    interactionMode: 'paint',
  });
  assert.equal(low.maxPreviewPixels, TILE_LOD_POLICY.lowInteractionPreviewBudget);
  assert.equal(low.tier, 'quarter');
});

test('transform sampling policy centralizes current resize interpolation contracts', async () => {
  assert.equal(TRANSFORM_SAMPLING_POLICY.runtimeDefault, 'bilinear');
  assert.deepEqual(TRANSFORM_SAMPLING_POLICY.supportedModes, ['nearest', 'bilinear']);
  assert.deepEqual(TRANSFORM_SAMPLING_POLICY.cpuSupportedModes, ['nearest', 'bilinear', 'bicubic', 'lanczos3']);
  assert.ok(TRANSFORM_SAMPLING_POLICY.unsupportedCanvasModes.includes('lanczos3'));
  assert.equal(resolveCpuTransformSampling('lanczos3').mode, 'lanczos3');
  assert.equal(TRANSFORM_SAMPLING_POLICY.nonDestructiveScale.support, 'transform-only-layer-model');
  assert.equal(TRANSFORM_SAMPLING_POLICY.contentAwareScale.support, 'not-supported-yet');
  assert.deepEqual(resolveTransformSampling('nearest', 'final-composite'), {
    mode: 'nearest',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
  });
  assert.deepEqual(resolveTransformSampling('lanczos3', 'downscale-preview'), {
    mode: 'bilinear',
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
  });

  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');
  const exportSource = await readFile(new URL('../src/core/export.ts', import.meta.url), 'utf8');
  assert.match(compositorSource, /configureCanvasTransformResize/);
  assert.match(exportSource, /configureCanvasTransformResize/);
});

test('transform sampling fixtures validate deterministic nearest and bilinear behavior', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/transform-sampling-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<TransformSamplingFixture & { expected: ReturnType<typeof materializeTransformSamplingFixture> }>;

  for (const fixture of fixtures) {
    const materialized = materializeTransformSamplingFixture(fixture);
    assert.deepEqual(materialized, fixture.expected);
    assert.equal(materialized.ringingDetected, false);
  }

  const scriptSource = await readFile(new URL('../scripts/generate-transform-sampling-fixtures.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /materializeTransformSamplingFixture/);
});

test('text and vector policy keeps font loading license and editable text expectations explicit', async () => {
  const defaultFont = resolveTextFontFamily('Inter');
  assert.equal(defaultFont.fontFamily, 'Inter');
  assert.equal(defaultFont.licenseStatus, 'user-or-system-provided');
  assert.equal(TEXT_VECTOR_POLICY.fontLoading.networkFontFetch, false);
  assert.equal(TEXT_VECTOR_POLICY.rasterizeText.supported, true);
  assert.equal(TEXT_VECTOR_POLICY.psdTextImport.support, 'metadata-only-no-native-editable-text');

  const unsafeFont = resolveTextFontFamily('url(https://example.invalid/font.woff2)');
  assert.equal(unsafeFont.fontFamily, TEXT_VECTOR_POLICY.defaultFontFamily);
  assert.equal(unsafeFont.source, 'substituted-default');
  assert.ok(unsafeFont.warnings.length > 0);

  const canvasFont = resolveCanvasTextFont('Segoe UI', 900);
  assert.equal(canvasFont.fontSize, TEXT_VECTOR_POLICY.fontSize.max);
  assert.match(canvasFont.cssFont, /Segoe UI/);

  const contract = resolveTextLayerRuntimeContract({
    kind: 'text',
    fontFamily: 'Inter',
    fontSize: 48,
  });
  assert.equal(contract.editability, 'editable-text-layer');
  assert.equal(contract.rasterizeBehavior, 'explicit-conversion-required');
  assert.equal(TEXT_VECTOR_POLICY.rasterizeText.supported, true);

  const highDpiPlan = planTextRasterization({
    text: 'Headline\nSubhead',
    fontFamily: 'Inter',
    fontSize: 32,
    leading: 1.25,
    textMode: 'box',
    transform: { width: 240, height: 96 },
  }, 2);
  assert.equal(highDpiPlan.pixelWidth, 480);
  assert.equal(highDpiPlan.pixelHeight, 192);
  assert.equal(highDpiPlan.withinPixelBudget, true);

  const pathFixture = {
    id: 'pen-path-cubic-commit-contract',
    path: {
      closed: true,
      points: [
        { x: 20, y: 30, handleOut: { x: 48, y: 12 } },
        { x: 120, y: 44, handleIn: { x: 92, y: 18 }, handleOut: { x: 152, y: 72 } },
        { x: 96, y: 140, handleIn: { x: 128, y: 120 } },
      ],
    },
  };
  assert.deepEqual(materializeVectorPathFixture(pathFixture), {
    id: 'pen-path-cubic-commit-contract',
    closed: true,
    pointCount: 3,
    handleCount: 4,
    bounds: {
      x: 20,
      y: 30,
      width: 100,
      height: 110,
    },
    canCommitAsShapePath: true,
  });

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/text-vector-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<{
    id: string;
    family?: string;
    layer?: { kind: string; fontFamily?: string; fontSize?: number };
    rasterize?: {
      text: string;
      fontFamily: string;
      fontSize: number;
      leading: number;
      textMode: 'point' | 'box';
      transform: { width: number; height: number };
      devicePixelRatio: number;
    };
    path?: typeof pathFixture.path;
    expected: unknown;
  }>;

  for (const fixture of fixtures) {
    let materialized: unknown;
    if (fixture.layer) {
      materialized = resolveTextLayerRuntimeContract(fixture.layer);
    } else if (fixture.rasterize) {
      materialized = planTextRasterization(fixture.rasterize, fixture.rasterize.devicePixelRatio);
    } else if (fixture.path) {
      materialized = materializeVectorPathFixture({ id: fixture.id, path: fixture.path });
    } else {
      materialized = {
        family: resolveTextFontFamily(fixture.family),
        canvasFont: resolveCanvasTextFont(fixture.family, 48).cssFont,
      };
    }
    assert.deepEqual(materialized, fixture.expected);
  }

  const engineSource = await readFile(new URL('../src/core/engine.ts', import.meta.url), 'utf8');
  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');
  const menuSource = await readFile(new URL('../src/components/layout/MenuBar.tsx', import.meta.url), 'utf8');
  assert.match(engineSource, /resolveTextFontFamily/);
  assert.match(engineSource, /rasterizeTextLayer/);
  assert.match(compositorSource, /resolveCanvasTextFont/);
  assert.match(menuSource, /Rasterize Text Layer/);
});

test('text rasterize helper and pen path commit contract stay executable', async () => {
  const textLayer = {
    id: 'text-1',
    parentId: null,
    name: 'Headline',
    kind: 'text' as const,
    visible: true,
    locked: false,
    opacity: 100,
    blendMode: 'normal' as const,
    transform: { x: 10, y: 20, width: 240, height: 96, rotation: 0 },
    text: 'Headline',
    color: '#ffffff',
    fontFamily: 'Inter',
    fontSize: 32,
    align: 'left' as const,
    mode: 'box' as const,
    tracking: 0,
    leading: 1.2,
  };
  const rasterizedLayer = createRasterizedTextLayerNode(
    textLayer,
    'data:image/png;base64,AAAA',
    textLayer.transform,
  );
  assert.equal(rasterizedLayer.kind, 'raster');
  assert.equal(rasterizedLayer.imageDataUrl, 'data:image/png;base64,AAAA');
  assert.equal(rasterizedLayer.fill, '#ffffff');
  assert.deepEqual(rasterizedLayer.strokes, []);

  const path = {
    id: 'path-test',
    closed: false,
    points: [
      { x: 24, y: 36, handleOut: { x: 48, y: 42 } },
      { x: 128, y: 80, handleIn: { x: 96, y: 52 } },
      { x: 96, y: 148 },
    ],
  };
  assert.deepEqual(materializeVectorPathFixture({ id: path.id, path }), {
    id: 'path-test',
    closed: false,
    pointCount: 3,
    handleCount: 2,
    bounds: {
      x: 24,
      y: 36,
      width: 104,
      height: 112,
    },
    canCommitAsShapePath: true,
  });

  const engineSource = await readFile(new URL('../src/core/engine.ts', import.meta.url), 'utf8');
  assert.match(engineSource, /commitPendingPath/);
  assert.match(engineSource, /createRasterizedTextLayerNode/);
});

test('text effects parity policy aligns effect order font substitution and rasterize aftermath', async () => {
  assert.deepEqual(TEXT_EFFECTS_PARITY_POLICY.supportedLayerEffects, ['drop-shadow', 'stroke']);
  assert.deepEqual(TEXT_EFFECTS_PARITY_POLICY.unsupportedLayerEffects, ['bevel']);
  assert.equal(resolveTextEffectSupport('bevel').supported, false);
  assert.equal(resolveTextEffectSupport('stroke').supported, true);
  assert.equal(describeRasterizeAftermath(true).editableTextPreserved, false);
  assert.equal(describeRasterizeAftermath(false).editableTextPreserved, true);

  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/text-effects-parity-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<TextEffectsParityFixture & { expected: ReturnType<typeof materializeTextEffectsParityFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializeTextEffectsParityFixture(fixture), fixture.expected);
  }

  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-text-effects-parity-fixtures.ts', import.meta.url), 'utf8');
  assert.match(compositorSource, /dropShadow/);
  assert.match(compositorSource, /stroke/);
  assert.match(scriptSource, /materializeTextEffectsParityFixture/);
});

test('CPU RGBA resampler supports deterministic bicubic and Lanczos output', () => {
  const sourcePixels = new Uint8ClampedArray([
    0, 0, 0, 255,
    64, 0, 128, 255,
    128, 0, 64, 255,
    255, 255, 255, 255,
  ]);
  const bicubic = resampleRgbaPixels({
    mode: 'bicubic',
    sourceWidth: 2,
    sourceHeight: 2,
    destinationWidth: 4,
    destinationHeight: 4,
    sourcePixels,
  });
  const lanczos = resampleRgbaPixels({
    mode: 'lanczos3',
    sourceWidth: 2,
    sourceHeight: 2,
    destinationWidth: 4,
    destinationHeight: 4,
    sourcePixels,
  });

  assert.equal(bicubic.surface, 'cpu-rgba');
  assert.equal(lanczos.surface, 'cpu-rgba');
  assert.equal(bicubic.pixels.length, 64);
  assert.equal(lanczos.pixels.length, 64);
  assert.notDeepEqual(Array.from(bicubic.pixels), Array.from(lanczos.pixels));
});

test('large transform resize planning keeps memory and performance guards executable', async () => {
  const plan = assertTransformResizeWithinPolicy(
    {
      sourceWidth: 8192,
      sourceHeight: 8192,
      destinationWidth: 1024,
      destinationHeight: 1024,
    },
    'bilinear',
    'downscale-preview',
  );

  assert.equal(plan.withinMemoryBudget, true);
  assert.ok(plan.estimatedPeakBytes <= plan.memoryBudgetBytes);
  assert.ok(plan.tileCount > 0);
  assert.throws(
    () =>
      assertTransformResizeWithinPolicy(
        {
          sourceWidth: 16384,
          sourceHeight: 16384,
          destinationWidth: 4096,
          destinationHeight: 4096,
        },
        'bilinear',
        'downscale-preview',
      ),
    /memory budget/i,
  );

  const unsupported = resolveTransformResizePlan(
    {
      sourceWidth: 4000,
      sourceHeight: 3000,
      destinationWidth: 1000,
      destinationHeight: 750,
    },
    'lanczos3',
    'final-composite',
  );
  assert.equal(unsupported.resolvedMode, 'bilinear');

  const metrics = runTransformSamplingBenchmark();
  assert.equal(metrics.failures.length, 0);
  assert.ok(metrics.cases.some((entry) => entry.id === 'large-downscale-memory'));
  assert.ok(metrics.cases.some((entry) => entry.id === 'lanczos3-cpu-rgba-resample'));
  assert.ok(metrics.checksum > 0);
  assert.ok(metrics.cpuResampleChecksum > 0);

  const benchmarkSource = await readFile(new URL('../scripts/run-transform-sampling-benchmark.ts', import.meta.url), 'utf8');
  assert.match(benchmarkSource, /runTransformSamplingBenchmark/);
  assert.match(benchmarkSource, /process\.exitCode = 1/);
});

test('tile canvas cache policy exposes eviction and runtime cache contracts', async () => {
  assert.equal(TILE_CANVAS_CACHE_POLICY.tileSize, 256);

  const grid = buildTileGrid(520, 300, TILE_CANVAS_CACHE_POLICY.tileSize);
  assert.equal(grid.length, 6);
  assert.deepEqual(grid.at(-1), {
    tileX: 2,
    tileY: 1,
    x: 512,
    y: 256,
    width: 8,
    height: 44,
  });

  const evictions = planTileEvictions(
    [
      { key: 'a', bytes: 20, lastUsedAt: 1 },
      { key: 'b', bytes: 20, lastUsedAt: 2 },
      { key: 'c', bytes: 20, lastUsedAt: 3 },
    ],
    2,
    45,
  );
  assert.deepEqual(evictions, ['a']);

  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');
  const tileCacheSource = await readFile(new URL('../src/core/tileCanvasCache.ts', import.meta.url), 'utf8');
  assert.match(compositorSource, /documentTileCanvasCache\.getCanvas/);
  assert.match(compositorSource, /documentTileCanvasCache\?\.putCanvas/);
  assert.match(tileCacheSource, /indexedDB/);
  assert.match(tileCacheSource, /planTileEvictions/);
});

test('runtime tile canvas cache evicts old entries and restores previews from persisted tiles', async () => {
  let now = 1;
  const nextNow = () => {
    now += 1;
    return now;
  };
  const persistence = new FixtureTilePersistence(8, Infinity, nextNow);
  const cache = new RuntimeTileCanvasCache(
    {
      ...TILE_CANVAS_CACHE_POLICY,
      tileSize: 2,
      maxMemoryEntries: 2,
      maxMemoryBytes: 32,
      maxDiskEntries: 8,
      maxDiskBytes: Infinity,
    },
    {
      canvasBackend: FIXTURE_TILE_CANVAS_BACKEND,
      persistence,
      now: nextNow,
    },
  );

  const canvasA = createFixtureCanvas(4, 2);
  paintFixtureRect(canvasA, 0, 0, 2, 2, [255, 0, 0, 255]);
  paintFixtureRect(canvasA, 2, 0, 2, 2, [0, 255, 0, 255]);
  cache.putCanvas('doc-a', canvasA);
  await cache.flush();
  assert.deepEqual(cache.getMemoryEntryKeys().sort(), ['doc-a:tile:0:0', 'doc-a:tile:1:0']);

  const canvasB = createFixtureCanvas(4, 2);
  paintFixtureRect(canvasB, 0, 0, 2, 2, [0, 0, 255, 255]);
  paintFixtureRect(canvasB, 2, 0, 2, 2, [255, 255, 0, 255]);
  cache.putCanvas('doc-b', canvasB);
  await cache.flush();

  assert.deepEqual(cache.getMemoryEntryKeys().sort(), ['doc-b:tile:0:0', 'doc-b:tile:1:0']);
  assert.equal(cache.getMemoryBytes(), 32);
  assert.deepEqual(persistence.getKeys(), [
    'doc-a:tile:0:0',
    'doc-a:tile:1:0',
    'doc-b:tile:0:0',
    'doc-b:tile:1:0',
  ]);

  cache.clearMemory();
  const restored = await cache.getCanvas('doc-a', 4, 2);
  assert.ok(restored);
  assert.deepEqual(readFixturePixel(restored!, 0, 0), [255, 0, 0, 255]);
  assert.deepEqual(readFixturePixel(restored!, 3, 1), [0, 255, 0, 255]);
});

test('persisted tile cache honors eviction policy for optional disk-backed storage', async () => {
  let now = 10;
  const nextNow = () => {
    now += 1;
    return now;
  };
  const persistence = new FixtureTilePersistence(2, 32, nextNow);
  const cache = new RuntimeTileCanvasCache(
    {
      ...TILE_CANVAS_CACHE_POLICY,
      tileSize: 2,
      maxMemoryEntries: 1,
      maxMemoryBytes: 16,
      maxDiskEntries: 2,
      maxDiskBytes: 32,
    },
    {
      canvasBackend: FIXTURE_TILE_CANVAS_BACKEND,
      persistence,
      now: nextNow,
    },
  );

  const first = createFixtureCanvas(4, 2);
  paintFixtureRect(first, 0, 0, 4, 2, [12, 24, 36, 255]);
  cache.putCanvas('first', first);
  await cache.flush();

  const second = createFixtureCanvas(4, 2);
  paintFixtureRect(second, 0, 0, 4, 2, [90, 120, 150, 255]);
  cache.putCanvas('second', second);
  await cache.flush();

  assert.deepEqual(persistence.getKeys(), ['second:tile:0:0', 'second:tile:1:0']);

  cache.clearMemory();
  assert.equal(await cache.getCanvas('first', 4, 2), null);

  const restored = await cache.getCanvas('second', 4, 2);
  assert.ok(restored);
  assert.deepEqual(readFixturePixel(restored!, 1, 1), [90, 120, 150, 255]);
});

test('brush parity fixtures stay stable for CPU and GPU alpha sampling models', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/brush-parity-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<Parameters<typeof materializeBrushParityFixture>[0] & { expected: ReturnType<typeof materializeBrushParityFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializeBrushParityFixture(fixture), fixture.expected);
  }

  const scriptSource = await readFile(new URL('../scripts/generate-brush-parity-fixtures.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /materializeBrushParityFixture/);
});

test('compositing parity fixtures stay stable for exposed blend modes and group isolation policy', async () => {
  const fixtures = JSON.parse(
    await readFile(new URL('./fixtures/compositing-parity-fixtures.json', import.meta.url), 'utf8'),
  ) as Array<Parameters<typeof materializeCompositingFixture>[0] & { expected: ReturnType<typeof materializeCompositingFixture> }>;

  for (const fixture of fixtures) {
    assert.deepEqual(materializeCompositingFixture(fixture), fixture.expected);
  }

  assert.equal(shouldIsolateGroupComposite('normal', 100), false);
  assert.equal(shouldIsolateGroupComposite('multiply', 100), true);
  assert.equal(shouldIsolateGroupComposite('normal', 75), true);

  const compositorSource = await readFile(new URL('../src/core/compositor.ts', import.meta.url), 'utf8');
  const scriptSource = await readFile(new URL('../scripts/generate-compositing-parity-fixtures.ts', import.meta.url), 'utf8');
  assert.match(compositorSource, /shouldIsolateGroupComposite/);
  assert.match(scriptSource, /materializeCompositingFixture/);
});

test('brush benchmark harness produces deterministic throughput metrics', async () => {
  const metrics = runBrushStrokeBenchmark(4, 24);

  assert.equal(metrics.traceCount, 4);
  assert.equal(metrics.pointsPerTrace, 24);
  assert.equal(metrics.rawPointCount, 96);
  assert.ok(metrics.generatedDabCount >= 96);
  assert.ok(metrics.synthesisMs >= 0);
  assert.ok(metrics.dabsPerMs > 0);
  assert.equal(metrics.failures.length, 0);
  assert.equal(metrics.budgets.maxSynthesisMs, BRUSH_BENCHMARK_BUDGETS.maxSynthesisMs);

  const scriptSource = await readFile(new URL('../scripts/run-brush-benchmark.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /runBrushStrokeBenchmark/);
  assert.match(scriptSource, /process\.exitCode = 1/);
});

test('property regression suite keeps current selection and compositing invariants executable', async () => {
  const metrics = runPropertyRegressionSuite(8, 8);

  assert.equal(metrics.failures.length, 0);
  assert.equal(metrics.selectionIterations, 8);
  assert.equal(metrics.blendIterations, 8);

  const scriptSource = await readFile(new URL('../scripts/run-property-regression.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /runPropertyRegressionSuite/);
});

test('format roundtrip properties cover project, psdlite, PSD metadata and TIFF metadata paths', async () => {
  const metrics = await runFormatRoundtripPropertySuite(3);

  assert.equal(metrics.failures.length, 0);
  assert.equal(metrics.projectIterations, 3);
  assert.equal(metrics.psdLiteIterations, 3);
  assert.equal(metrics.metadataIterations, 6);

  const scriptSource = await readFile(new URL('../scripts/run-property-regression.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /runFormatRoundtripPropertySuite/);
});

test('parser fuzz suite has executable targets and bounded runtime guards', async () => {
  const metrics = await runParserFuzzSuite(8);

  assert.deepEqual(metrics.map((entry) => entry.target).sort(), ['project', 'psd', 'psdlite', 'raw', 'tiff', 'xcf']);
  assert.equal(metrics.flatMap((entry) => entry.crashes).length, 0);
  assert.throws(
    () => createRuntimeGuard({ label: 'fixture guard', timeoutMs: 10_000, memoryBytes: 4 }).checkpoint('oversized', 8),
    /memory budget/i,
  );
  assert.ok(IMPORT_EXPORT_RUNTIME_BUDGETS.psdMetadata.timeoutMs > 0);
  assert.ok(IMPORT_EXPORT_RUNTIME_BUDGETS.tiffMetadata.memoryBytes > 0);

  const scriptSource = await readFile(new URL('../scripts/run-parser-fuzz.ts', import.meta.url), 'utf8');
  const psdSource = await readFile(new URL('../src/core/psd.ts', import.meta.url), 'utf8');
  const tiffSource = await readFile(new URL('../src/core/tiff.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /runParserFuzzSuite/);
  assert.match(psdSource, /guard\.checkpoint/);
  assert.match(tiffSource, /guard\.checkpoint/);
});

test('file import/export performance benchmark records budgets and export encoding policy is runtime-visible', async () => {
  const metrics = await runFileIoPerformanceBenchmark();

  assert.equal(metrics.failures.length, 0);
  assert.ok(metrics.cases.some((entry) => entry.id === 'psd-metadata-parse'));
  assert.ok(metrics.cases.some((entry) => entry.id === 'tiff-metadata-parse'));
  assert.ok(metrics.cases.some((entry) => entry.id === 'project-serialize'));
  assert.ok(FILE_IO_PERFORMANCE_BUDGETS.projectBytes > 0);
  assert.equal(resolveExportEncodingOptions('jpeg').quality, EXPORT_ENCODING_POLICY.jpeg.quality);

  const scriptSource = await readFile(new URL('../scripts/run-file-io-benchmark.ts', import.meta.url), 'utf8');
  const exportSource = await readFile(new URL('../src/core/export.ts', import.meta.url), 'utf8');
  assert.match(scriptSource, /runFileIoPerformanceBenchmark/);
  assert.match(exportSource, /resolveExportEncodingOptions/);
  assert.match(exportSource, /withTimeout/);
});

test('flaky test policy is executable and release-safe quarantine has an owner and deadline', () => {
  assert.equal(
    resolveFlakyTestAction({
      failuresInLastTenRuns: 2,
      quarantined: false,
      daysInQuarantine: 0,
      hasOwner: true,
    }),
    'quarantine-with-owner',
  );
  assert.equal(
    resolveFlakyTestAction({
      failuresInLastTenRuns: 0,
      quarantined: true,
      daysInQuarantine: 1,
      hasOwner: true,
    }),
    'remove-quarantine',
  );
  assert.doesNotThrow(() =>
    assertFlakyQuarantineIsReleaseSafe({
      failuresInLastTenRuns: 1,
      quarantined: true,
      daysInQuarantine: FLAKY_TEST_POLICY.maxQuarantineDays,
      hasOwner: true,
    }),
  );
  assert.throws(
    () =>
      assertFlakyQuarantineIsReleaseSafe({
        failuresInLastTenRuns: 1,
        quarantined: true,
        daysInQuarantine: FLAKY_TEST_POLICY.maxQuarantineDays + 1,
        hasOwner: true,
      }),
    /quarantine exceeded/i,
  );
});
