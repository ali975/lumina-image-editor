import type { EditorCoreState, LayerNode } from './types.ts';
import { desktopBridge } from '../native/desktopBridge.ts';
import {
  MAX_PROJECT_FILE_BYTES,
  assertFileSize,
  assertSafeDocumentDimensions,
} from './fileGuards.ts';
import { assertImportCapability } from './formatSupportPolicy.ts';
import { assertSupportedDocumentModelVersion, normalizeDocumentSnapshot } from './documentModel.ts';
import { createSnapshotIntegrity, verifySnapshotIntegrity, type SnapshotIntegrity } from './integrity.ts';
import type { OperationSignal } from './operation.ts';
import { IMPORT_EXPORT_RUNTIME_BUDGETS, createRuntimeGuard } from './runtimeGuards.ts';

export const PROJECT_VERSION = 3;

interface LuminaProjectFile {
  version: number;
  savedAt: string;
  state: EditorCoreState;
  integrity?: SnapshotIntegrity;
}

interface PsdLiteFile {
  version: number;
  savedAt: string;
  type: 'psd-lite';
  state: EditorCoreState;
  integrity?: SnapshotIntegrity;
}

interface ProjectReadOptions {
  signal?: OperationSignal;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

function assertProjectEnvelope(
  parsed: unknown,
  label: string,
  expectedType?: 'psd-lite',
): asserts parsed is Partial<LuminaProjectFile & PsdLiteFile> {
  if (!isRecord(parsed)) {
    throw new Error(`${label} is not a JSON object`);
  }

  if (expectedType && parsed.type !== expectedType) {
    throw new Error(`${label} is not a ${expectedType} snapshot`);
  }

  if (!Number.isInteger(parsed.version)) {
    throw new Error(`${label} is missing a numeric schema version`);
  }

  if ((parsed.version as number) > PROJECT_VERSION) {
    throw new Error(`${label} was created by a newer Lumina version`);
  }

  if (!isRecord(parsed.state)) {
    throw new Error(`${label} is missing editor state data`);
  }

  if (!isRecord(parsed.state.documentsById) || !Array.isArray(parsed.state.documentOrder)) {
    throw new Error(`${label} has an invalid document index`);
  }
}

const parseProjectJson = (raw: string, label: string): unknown => {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`${label} is not valid JSON`);
  }
};

const verifyProjectEnvelopeIntegrity = (
  parsed: Partial<LuminaProjectFile & PsdLiteFile>,
  expectedType?: 'psd-lite',
) => {
  const payload = expectedType === 'psd-lite'
    ? {
        version: parsed.version,
        savedAt: parsed.savedAt,
        type: 'psd-lite' as const,
        state: parsed.state,
      }
    : {
        version: parsed.version,
        savedAt: parsed.savedAt,
        state: parsed.state,
      };
  verifySnapshotIntegrity(payload, parsed.integrity);
};

const assertFiniteNumber = (value: unknown, label: string) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number`);
  }
};

const assertOptionalLayerRef = (
  layerId: string | null | undefined,
  layerIds: Set<string>,
  label: string,
) => {
  if (layerId && !layerIds.has(layerId)) {
    throw new Error(`${label} references missing layer ${layerId}`);
  }
};

export const validateEditorCoreState = (state: EditorCoreState, label = 'Lumina session snapshot') => {
  if (!Array.isArray(state.documentOrder)) {
    throw new Error(`${label} has an invalid document order`);
  }

  for (const documentId of state.documentOrder) {
    if (!state.documentsById[documentId]) {
      throw new Error(`${label} document order references missing document ${documentId}`);
    }
  }

  if (state.activeDocumentId && !state.documentsById[state.activeDocumentId]) {
    throw new Error(`${label} active document is missing`);
  }

  Object.entries(state.documentsById).forEach(([documentId, document]) => {
    if (!Array.isArray(document.revisions) || document.revisions.length === 0) {
      throw new Error(`${label} document ${documentId} has no revisions`);
    }

    if (
      !Number.isInteger(document.activeRevisionIndex) ||
      document.activeRevisionIndex < 0 ||
      document.activeRevisionIndex >= document.revisions.length
    ) {
      throw new Error(`${label} document ${documentId} has an invalid active revision index`);
    }

    const revisionIds = new Set(document.revisions.map((revision) => revision.id));
    if (document.savedRevisionId && !revisionIds.has(document.savedRevisionId)) {
      throw new Error(`${label} document ${documentId} saved revision is missing`);
    }

    document.revisions.forEach((revision) => {
      const snapshot = revision.snapshot;
      assertSupportedDocumentModelVersion(snapshot, `${label} document ${documentId}`);
      assertSafeDocumentDimensions(snapshot.canvasWidth, snapshot.canvasHeight, `Document ${documentId}`);
      assertFiniteNumber(snapshot.resolution, `Document ${documentId} resolution`);

      const layerIds = new Set(Object.keys(snapshot.layersById));
      snapshot.rootLayerIds.forEach((layerId) => {
        if (!layerIds.has(layerId)) {
          throw new Error(`${label} document ${documentId} root layer ${layerId} is missing`);
        }
      });

      Object.entries(snapshot.layersById).forEach(([layerId, layer]) => {
        if (layer.id !== layerId) {
          throw new Error(`${label} document ${documentId} layer key ${layerId} does not match its id`);
        }

        assertOptionalLayerRef(layer.parentId, layerIds, `${label} document ${documentId} layer ${layerId}`);
        assertFiniteNumber(layer.transform.x, `${label} document ${documentId} layer ${layerId} x`);
        assertFiniteNumber(layer.transform.y, `${label} document ${documentId} layer ${layerId} y`);
        assertFiniteNumber(layer.transform.width, `${label} document ${documentId} layer ${layerId} width`);
        assertFiniteNumber(layer.transform.height, `${label} document ${documentId} layer ${layerId} height`);
        assertFiniteNumber(layer.transform.rotation, `${label} document ${documentId} layer ${layerId} rotation`);

        if (layer.kind === 'group') {
          layer.childIds.forEach((childId) => {
            if (!layerIds.has(childId)) {
              throw new Error(`${label} document ${documentId} group ${layerId} references missing child ${childId}`);
            }
          });
        }
      });
    });

    const activeSnapshot = document.revisions[document.activeRevisionIndex].snapshot;
    const activeLayerIds = new Set(Object.keys(activeSnapshot.layersById));
    assertOptionalLayerRef(document.view.activeLayerId, activeLayerIds, `${label} document ${documentId} active layer`);
    document.view.selectedLayerIds.forEach((layerId) => {
      if (!activeLayerIds.has(layerId)) {
        throw new Error(`${label} document ${documentId} selection references missing layer ${layerId}`);
      }
    });
  });
};

const normalizeLayer = (layer: LayerNode): LayerNode => {
  if (layer.kind === 'raster') {
    return {
      ...layer,
      gradients: layer.gradients ?? [],
      retouches: layer.retouches ?? [],
      vectorMask: layer.vectorMask ?? null,
      effects: layer.effects ?? {},
      mask: layer.mask
        ? {
            ...layer.mask,
            selectionBounds: layer.mask.selectionBounds ?? null,
          }
        : undefined,
    };
  }

  if (layer.kind === 'text') {
    return {
      ...layer,
      mode: layer.mode ?? 'point',
      tracking: layer.tracking ?? 0,
      leading: layer.leading ?? 1.1,
      vectorMask: layer.vectorMask ?? null,
      effects: layer.effects ?? {},
      mask: layer.mask
        ? {
            ...layer.mask,
            selectionBounds: layer.mask.selectionBounds ?? null,
          }
        : undefined,
    };
  }

  if (layer.kind === 'shape') {
    return {
      ...layer,
      strokeWidth: layer.strokeWidth ?? 0,
      path: layer.path,
      booleanOperation: layer.booleanOperation ?? 'add',
      vectorMask: layer.vectorMask ?? null,
      effects: layer.effects ?? {},
      mask: layer.mask
        ? {
            ...layer.mask,
            selectionBounds: layer.mask.selectionBounds ?? null,
          }
        : undefined,
    };
  }

  if (layer.kind === 'adjustment') {
    return {
      ...layer,
      vectorMask: layer.vectorMask ?? null,
      effects: layer.effects ?? {},
      mask: layer.mask
        ? {
            ...layer.mask,
            selectionBounds: layer.mask.selectionBounds ?? null,
          }
        : undefined,
      settings: {
        brightness: layer.settings.brightness ?? 0,
        contrast: layer.settings.contrast ?? 0,
        saturation: layer.settings.saturation ?? 0,
        hue: layer.settings.hue ?? 0,
        vibrance: layer.settings.vibrance ?? 0,
        levels: layer.settings.levels ?? {
          inputBlack: 0,
          gamma: 1,
          inputWhite: 255,
        },
        lutPreset: layer.settings.lutPreset ?? 'none',
      },
    };
  }

  return {
    ...layer,
    vectorMask: layer.vectorMask ?? null,
    effects: layer.effects ?? {},
    mask: layer.mask
      ? {
          ...layer.mask,
          selectionBounds: layer.mask.selectionBounds ?? null,
        }
      : undefined,
  };
};

const normalizeState = (state: EditorCoreState): EditorCoreState => ({
  ...structuredClone(state),
  toolPresets: {
    textMode: state.toolPresets?.textMode ?? 'point',
    shapePrimitive: state.toolPresets?.shapePrimitive ?? 'rectangle',
    magicWandTolerance: state.toolPresets?.magicWandTolerance ?? 28,
    gradientReverse: state.toolPresets?.gradientReverse ?? false,
    backgroundRemovalTolerance: state.toolPresets?.backgroundRemovalTolerance ?? 26,
  },
  documentsById: Object.fromEntries(
    Object.entries(state.documentsById).map(([documentId, document]) => [
      documentId,
      {
        ...structuredClone(document),
        savedRevisionId:
          document.savedRevisionId ??
          document.revisions[document.activeRevisionIndex]?.id ??
          document.revisions.at(-1)?.id ??
          null,
        view: {
          ...structuredClone(document.view),
          activeLayerId: document.view.activeLayerId ?? null,
          selectedLayerIds: document.view.selectedLayerIds ?? (document.view.activeLayerId ? [document.view.activeLayerId] : []),
          pendingCropBounds: document.view.pendingCropBounds ?? null,
          selectionCombineMode: document.view.selectionCombineMode ?? 'replace',
          quickMaskEnabled: document.view.quickMaskEnabled ?? false,
          cloneSourcePoint: document.view.cloneSourcePoint ?? null,
          pendingPath: document.view.pendingPath ?? null,
          activeEditTarget: document.view.activeEditTarget ?? 'layer',
          interaction: { mode: 'idle' },
        },
        isDirty:
          (document.revisions[document.activeRevisionIndex]?.id ?? null) !==
          (document.savedRevisionId ??
            document.revisions[document.activeRevisionIndex]?.id ??
            document.revisions.at(-1)?.id ??
            null),
        revisions: document.revisions.map((revision) => ({
          ...structuredClone(revision),
          snapshot: {
            ...normalizeDocumentSnapshot(revision.snapshot),
            layersById: Object.fromEntries(
              Object.entries(revision.snapshot.layersById).map(([layerId, layer]) => [layerId, normalizeLayer(layer)]),
            ),
          },
        })),
      },
    ]),
  ),
});

const sanitizeStateForSave = (state: EditorCoreState): EditorCoreState => normalizeState(state);

export const serializeProject = (state: EditorCoreState): string =>
  {
    const payload = {
      version: PROJECT_VERSION,
      savedAt: new Date().toISOString(),
      state: sanitizeStateForSave(state),
    };
    return JSON.stringify(
      {
        ...payload,
        integrity: createSnapshotIntegrity(payload),
      } satisfies LuminaProjectFile,
      null,
      2,
    );
  };

export const downloadProjectFile = (state: EditorCoreState, filename = 'lumina-project.lumina') => {
  const payload = serializeProject(state);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  return desktopBridge.saveBlob(blob, filename);
};

export const serializePsdLite = (state: EditorCoreState): string =>
  {
    const payload = {
      version: PROJECT_VERSION,
      savedAt: new Date().toISOString(),
      type: 'psd-lite' as const,
      state: sanitizeStateForSave(state),
    };
    return JSON.stringify(
      {
        ...payload,
        integrity: createSnapshotIntegrity(payload),
      } satisfies PsdLiteFile,
      null,
      2,
    );
  };

export const downloadPsdLiteFile = (state: EditorCoreState, filename = 'lumina-export.psdlite') => {
  const payload = serializePsdLite(state);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  return desktopBridge.saveBlob(blob, filename);
};

export const readProjectPayload = (raw: string, label = 'Lumina session snapshot'): EditorCoreState => {
  const guard = createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.projectSnapshot);
  guard.checkpoint('raw JSON input', raw.length * 2);
  const parsed = parseProjectJson(raw, label);

  assertProjectEnvelope(parsed, label);
  verifyProjectEnvelopeIntegrity(parsed);

  const normalized = normalizeState(parsed.state as EditorCoreState);
  validateEditorCoreState(normalized, label);
  guard.checkpoint('snapshot validated', raw.length * 2);
  return normalized;
};

export const readPsdLitePayload = (raw: string, label = 'PSD-lite JSON snapshot'): EditorCoreState => {
  const guard = createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.projectSnapshot);
  guard.checkpoint('raw JSON input', raw.length * 2);
  const parsed = parseProjectJson(raw, label);

  assertProjectEnvelope(parsed, label, 'psd-lite');
  verifyProjectEnvelopeIntegrity(parsed, 'psd-lite');

  const normalized = normalizeState(parsed.state as EditorCoreState);
  validateEditorCoreState(normalized, label);
  guard.checkpoint('snapshot validated', raw.length * 2);
  return normalized;
};

export const readProjectFile = async (file: File, options: ProjectReadOptions = {}): Promise<EditorCoreState> => {
  options.signal?.report('Checking snapshot size', 0.05);
  options.signal?.throwIfCancelled();
  assertImportCapability(file, 'project', ['lumina']);
  assertFileSize(file, MAX_PROJECT_FILE_BYTES, 'Lumina session snapshot');
  createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.projectSnapshot).checkpoint('file-size guard', file.size);
  options.signal?.report('Reading snapshot file', 0.25);
  const raw = await file.text();
  options.signal?.throwIfCancelled();
  options.signal?.report('Validating snapshot checksum', 0.65);
  const state = readProjectPayload(raw);
  options.signal?.report('Snapshot ready', 1);
  return state;
};

export const readPsdLiteFile = async (file: File, options: ProjectReadOptions = {}): Promise<EditorCoreState> => {
  options.signal?.report('Checking snapshot size', 0.05);
  options.signal?.throwIfCancelled();
  assertImportCapability(file, 'project', ['psdlite']);
  assertFileSize(file, MAX_PROJECT_FILE_BYTES, 'PSD-lite JSON snapshot');
  createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.projectSnapshot).checkpoint('file-size guard', file.size);
  options.signal?.report('Reading JSON snapshot file', 0.25);
  const raw = await file.text();
  options.signal?.throwIfCancelled();
  options.signal?.report('Validating JSON snapshot checksum', 0.65);
  const state = readPsdLitePayload(raw);
  options.signal?.report('JSON snapshot ready', 1);
  return state;
};
