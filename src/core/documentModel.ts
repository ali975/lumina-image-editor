import type { DocumentSnapshot, LayerKind, LayerTransform } from './types';

export const DOCUMENT_MODEL_VERSION = 1;
const MAX_LAYER_TRANSFORM_DIMENSION = 32768;

export type LayerSchemaCapability =
  | 'pixels'
  | 'children'
  | 'text'
  | 'vector-path'
  | 'adjustment'
  | 'external-source'
  | 'mask'
  | 'effects';

export interface LayerKindSchema {
  kind: LayerKind;
  label: string;
  capabilities: LayerSchemaCapability[];
  serializableFields: string[];
}

export const LAYER_KIND_SCHEMAS: Record<LayerKind, LayerKindSchema> = {
  raster: {
    kind: 'raster',
    label: 'Raster layer',
    capabilities: ['pixels', 'mask', 'effects'],
    serializableFields: ['fill', 'imageDataUrl', 'strokes', 'gradients', 'retouches'],
  },
  text: {
    kind: 'text',
    label: 'Text layer',
    capabilities: ['text', 'mask', 'effects'],
    serializableFields: ['text', 'color', 'fontFamily', 'fontSize', 'align', 'mode', 'tracking', 'leading'],
  },
  shape: {
    kind: 'shape',
    label: 'Shape layer',
    capabilities: ['vector-path', 'mask', 'effects'],
    serializableFields: ['fill', 'stroke', 'shape', 'strokeWidth', 'path', 'booleanOperation'],
  },
  group: {
    kind: 'group',
    label: 'Group layer',
    capabilities: ['children'],
    serializableFields: ['childIds', 'expanded'],
  },
  adjustment: {
    kind: 'adjustment',
    label: 'Adjustment layer',
    capabilities: ['adjustment', 'mask'],
    serializableFields: ['adjustment', 'accentColor', 'strength', 'settings'],
  },
  smartObject: {
    kind: 'smartObject',
    label: 'Smart object shell',
    capabilities: ['external-source', 'mask', 'effects'],
    serializableFields: ['sourceName', 'fill'],
  },
};

export const getLayerKindSchema = (kind: LayerKind) => LAYER_KIND_SCHEMAS[kind];

export const normalizeDocumentSnapshot = (snapshot: DocumentSnapshot): DocumentSnapshot => ({
  ...structuredClone(snapshot),
  modelVersion: snapshot.modelVersion ?? DOCUMENT_MODEL_VERSION,
});

export const estimateDocumentModelMemory = (snapshot: DocumentSnapshot) => {
  const normalized = normalizeDocumentSnapshot(snapshot);
  const encoded = new TextEncoder().encode(JSON.stringify(normalized));

  return {
    modelVersion: normalized.modelVersion ?? DOCUMENT_MODEL_VERSION,
    rootLayerCount: normalized.rootLayerIds.length,
    layerCount: Object.keys(normalized.layersById).length,
    estimatedJsonBytes: encoded.byteLength,
    largeDocumentMode: normalized.canvasWidth * normalized.canvasHeight > 16_000_000,
  };
};

export const assertSupportedDocumentModelVersion = (
  snapshot: DocumentSnapshot,
  label: string,
) => {
  const modelVersion = snapshot.modelVersion ?? DOCUMENT_MODEL_VERSION;
  if (!Number.isInteger(modelVersion) || modelVersion < 1) {
    throw new Error(`${label} has an invalid document model version`);
  }

  if (modelVersion > DOCUMENT_MODEL_VERSION) {
    throw new Error(`${label} was created by a newer document model`);
  }
};

export const clampFiniteRange = (
  value: number,
  min: number,
  max: number,
  fallback: number,
) => {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.max(min, Math.min(max, value));
};

export const clampLayerOpacity = (value: number, fallback: number) =>
  clampFiniteRange(value, 0, 100, fallback);

export const clampMaskDensity = (value: number, fallback: number) =>
  clampFiniteRange(value, 0, 100, fallback);

export const clampMaskFeather = (value: number, fallback: number) =>
  clampFiniteRange(value, 0, 250, fallback);

export const sanitizeLayerTransformPatch = (
  current: LayerTransform,
  patch: Partial<LayerTransform>,
): LayerTransform => {
  const next: LayerTransform = {
    ...current,
    x: patch.x !== undefined && Number.isFinite(patch.x) ? Math.round(patch.x) : current.x,
    y: patch.y !== undefined && Number.isFinite(patch.y) ? Math.round(patch.y) : current.y,
    width:
      patch.width !== undefined && Number.isFinite(patch.width)
        ? Math.max(1, Math.min(MAX_LAYER_TRANSFORM_DIMENSION, Math.round(Math.abs(patch.width))))
        : current.width,
    height:
      patch.height !== undefined && Number.isFinite(patch.height)
        ? Math.max(1, Math.min(MAX_LAYER_TRANSFORM_DIMENSION, Math.round(Math.abs(patch.height))))
        : current.height,
    rotation: patch.rotation !== undefined && Number.isFinite(patch.rotation) ? patch.rotation : current.rotation,
  };

  if (patch.flipX !== undefined) {
    next.flipX = patch.flipX;
  }

  if (patch.flipY !== undefined) {
    next.flipY = patch.flipY;
  }

  return next;
};
