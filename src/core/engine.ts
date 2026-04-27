import { cloneSnapshot, createRevision, createRevisionFromSnapshot, getActiveSnapshot } from './history';
import { applyHistoryBudget } from './historyPolicy';
import {
  DOCUMENT_MODEL_VERSION,
  clampLayerOpacity,
  clampMaskDensity,
  clampMaskFeather,
  sanitizeLayerTransformPatch,
} from './documentModel';
import { markDocumentsSavedInState } from './documentSave';
import { assertSafeDocumentDimensions } from './fileGuards';
import { appendBrushStrokePoint } from './brushEngine';
import { translateLayerSpatialData } from './layerMovement';
import { createEmptyCoreDocument } from './mockDocuments';
import {
  createSelectionRegionFromBounds,
  createSelectionRegionFromPolygon,
  createSelectionStateFromRegion,
  pointInSelection,
  readBoundsFromMask,
  traceSelectionPolygonFromMask,
  translateSelection,
} from './selection';
import {
  resolveSnappedMoveBounds,
  resolveSnappedMoveTransform,
  resolveSnappedResizeGroupTransform,
  resolveSnappedResizeTransform,
} from './snapping';
import { getTransformBounds, resizeLayerTransformWithFlip, scaleTransformWithinBoundsWithFlip } from './transform';
import {
  clampTextFontSize,
  clampTextLeading,
  clampTextTracking,
  createRasterizedTextLayerNode,
  resolveTextFontFamily,
} from './textVectorPolicy';
import { clampZoom } from './viewport';
import { renderMaskToCanvas } from './mask';
import type {
  BrushPoint,
  BrushPresetId,
  CanvasPoint,
  CoreDocument,
  DocumentSnapshot,
  EditorCoreState,
  EditorRuntimeBridge,
  LayerKind,
  LayerNode,
  LayerTransform,
  PanelState,
  ResizeHandle,
  SelectionRegion,
  SelectionBounds,
  ToolId,
} from './types';

let commandId = 0;

interface PreparedRasterCrop {
  layerId: string;
  imageDataUrl: string;
  transform: LayerTransform;
}

const createId = (prefix: string) => `${prefix}-${(++commandId).toString(36)}-${Date.now().toString(36)}`;

const createLayerTransform = (document: DocumentSnapshot, widthRatio: number, heightRatio: number): LayerTransform => ({
  x: Math.round(document.canvasWidth * 0.2),
  y: Math.round(document.canvasHeight * 0.2),
  width: Math.max(220, Math.round(document.canvasWidth * widthRatio)),
  height: Math.max(140, Math.round(document.canvasHeight * heightRatio)),
  rotation: 0,
});

const pickFallbackLayerId = (snapshot: DocumentSnapshot): string | null =>
  flattenLayerIds(snapshot)
    .filter((layerId) => snapshot.layersById[layerId]?.kind !== 'group')
    .at(-1) ?? snapshot.rootLayerIds.at(-1) ?? null;

const clampHistoryIndex = (document: CoreDocument, index: number) =>
  Math.max(0, Math.min(document.revisions.length - 1, index));

const syncDirtyState = (document: CoreDocument) => {
  const activeRevisionId = document.revisions[document.activeRevisionIndex]?.id ?? null;
  document.isDirty = Boolean(activeRevisionId && activeRevisionId !== document.savedRevisionId);
};

const cloneDocumentViewState = (view: CoreDocument['view']): CoreDocument['view'] => structuredClone(view);

const cloneDocumentForMutation = (document: CoreDocument): CoreDocument => ({
  ...document,
  view: cloneDocumentViewState(document.view),
});

const hasTransformChanged = (current: LayerTransform, next: LayerTransform) =>
  current.x !== next.x ||
  current.y !== next.y ||
  current.width !== next.width ||
  current.height !== next.height ||
  Boolean(current.flipX) !== Boolean(next.flipX) ||
  Boolean(current.flipY) !== Boolean(next.flipY) ||
  current.rotation !== next.rotation;

const getLayerSelectionMode = (options: { appendSelection?: boolean; toggleSelection?: boolean }) =>
  options.toggleSelection ? 'toggle' : options.appendSelection ? 'add' : 'replace';

const layerNameFromKind = (kind: LayerKind, count: number): string => {
  switch (kind) {
    case 'text':
      return `Text Layer ${count}`;
    case 'shape':
      return `Shape Layer ${count}`;
    case 'group':
      return `Group ${count}`;
    case 'adjustment':
      return `Adjustment ${count}`;
    case 'smartObject':
      return `Smart Object ${count}`;
    default:
      return `Layer ${count}`;
  }
};

const countLayersByKind = (snapshot: DocumentSnapshot, kind: LayerKind): number =>
  Object.values(snapshot.layersById).filter((layer) => layer.kind === kind).length + 1;

const getContainerChildren = (snapshot: DocumentSnapshot, parentId: string | null) =>
  parentId ? snapshot.layersById[parentId]?.kind === 'group' ? [...snapshot.layersById[parentId].childIds] : [] : [...snapshot.rootLayerIds];

const setContainerChildren = (snapshot: DocumentSnapshot, parentId: string | null, childIds: string[]) => {
  if (parentId) {
    const parent = snapshot.layersById[parentId];
    if (parent?.kind === 'group') {
      parent.childIds = childIds;
    }
    return;
  }

  snapshot.rootLayerIds = childIds;
};

const flattenLayerIds = (snapshot: DocumentSnapshot, parentId: string | null = null): string[] =>
  getContainerChildren(snapshot, parentId).flatMap((layerId) => {
    const layer = snapshot.layersById[layerId];
    if (!layer) {
      return [];
    }

    if (layer.kind === 'group') {
      return [layer.id, ...flattenLayerIds(snapshot, layer.id)];
    }

    return [layer.id];
  });

const findClipTargetId = (snapshot: DocumentSnapshot, layerId: string) => {
  const orderedIds = flattenLayerIds(snapshot).filter((id) => snapshot.layersById[id]?.kind !== 'group');
  const currentIndex = orderedIds.indexOf(layerId);
  if (currentIndex <= 0) {
    return null;
  }

  for (let index = currentIndex - 1; index >= 0; index -= 1) {
    const candidate = snapshot.layersById[orderedIds[index]];
    if (!candidate || candidate.kind === 'adjustment' || candidate.kind === 'group') {
      continue;
    }

    return candidate.id;
  }

  return null;
};

const collectDescendantIds = (snapshot: DocumentSnapshot, groupId: string): string[] => {
  const group = snapshot.layersById[groupId];
  if (!group || group.kind !== 'group') {
    return [];
  }

  return group.childIds.flatMap((childId) => {
    const child = snapshot.layersById[childId];
    if (!child) {
      return [];
    }

    if (child.kind === 'group') {
      return [childId, ...collectDescendantIds(snapshot, childId)];
    }

    return [childId];
  });
};

const isDescendantGroup = (snapshot: DocumentSnapshot, possibleAncestorId: string, targetGroupId: string): boolean => {
  if (possibleAncestorId === targetGroupId) {
    return true;
  }

  const descendants = collectDescendantIds(snapshot, possibleAncestorId);
  return descendants.includes(targetGroupId);
};

const filterTopLevelSelection = (snapshot: DocumentSnapshot, selectedLayerIds: string[]) =>
  selectedLayerIds.filter((layerId) => {
    const layer = snapshot.layersById[layerId];
    return layer && !selectedLayerIds.includes(layer.parentId ?? '__root__');
  });

const isMovableLayer = (layer: LayerNode | null | undefined) =>
  Boolean(layer && layer.kind !== 'group' && layer.kind !== 'adjustment' && !layer.locked);

const deleteLayerSubtree = (snapshot: DocumentSnapshot, layerId: string) => {
  const layer = snapshot.layersById[layerId];
  if (!layer) {
    return;
  }

  const siblings = getContainerChildren(snapshot, layer.parentId);
  setContainerChildren(
    snapshot,
    layer.parentId,
    siblings.filter((id) => id !== layerId),
  );

  if (layer.kind === 'group') {
    collectDescendantIds(snapshot, layer.id).forEach((childId) => {
      delete snapshot.layersById[childId];
    });
  }

  delete snapshot.layersById[layerId];
};

const cloneLayerSubtree = (
  snapshot: DocumentSnapshot,
  layerId: string,
  parentId: string | null,
): string | null => {
  const layer = snapshot.layersById[layerId];
  if (!layer) {
    return null;
  }

  const nextId = createId('layer');

  if (layer.kind === 'group') {
    const clonedGroup = {
      ...structuredClone(layer),
      id: nextId,
      parentId,
      name: `${layer.name} Copy`,
      childIds: [] as string[],
    };

    snapshot.layersById[nextId] = clonedGroup;
    clonedGroup.childIds = layer.childIds
      .map((childId) => cloneLayerSubtree(snapshot, childId, nextId))
      .filter((childId): childId is string => Boolean(childId));

    return nextId;
  }

  snapshot.layersById[nextId] = {
    ...structuredClone(layer),
    id: nextId,
    parentId,
    name: `${layer.name} Copy`,
    transform: {
      ...layer.transform,
      x: Math.round(layer.transform.x + 16),
      y: Math.round(layer.transform.y + 16),
    },
  };

  return nextId;
};

const clampSelectionBounds = (snapshot: DocumentSnapshot, bounds: SelectionBounds): SelectionBounds => {
  const x = Math.max(0, Math.min(snapshot.canvasWidth, bounds.x));
  const y = Math.max(0, Math.min(snapshot.canvasHeight, bounds.y));
  const maxWidth = Math.max(0, snapshot.canvasWidth - x);
  const maxHeight = Math.max(0, snapshot.canvasHeight - y);

  return {
    x,
    y,
    width: Math.max(0, Math.min(maxWidth, bounds.width)),
    height: Math.max(0, Math.min(maxHeight, bounds.height)),
  };
};

const normalizeBounds = (start: CanvasPoint, end: CanvasPoint): SelectionBounds => ({
  x: Math.min(start.x, end.x),
  y: Math.min(start.y, end.y),
  width: Math.abs(end.x - start.x),
  height: Math.abs(end.y - start.y),
});

const getBoundsFromPoints = (points: CanvasPoint[]): SelectionBounds | null => {
  if (points.length === 0) {
    return null;
  }

  const x = Math.min(...points.map((point) => point.x));
  const y = Math.min(...points.map((point) => point.y));
  const right = Math.max(...points.map((point) => point.x));
  const bottom = Math.max(...points.map((point) => point.y));

  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
};

const boundsIntersect = (a: SelectionBounds, b: SelectionBounds) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

const uniqueLayerIds = (layerIds: string[]) => [...new Set(layerIds)];

const collectLayersInBounds = (snapshot: DocumentSnapshot, bounds: SelectionBounds) =>
  flattenLayerIds(snapshot)
    .map((layerId) => snapshot.layersById[layerId])
    .filter(
      (layer): layer is LayerNode =>
        Boolean(layer) &&
        layer.kind !== 'group' &&
        layer.visible &&
        layer.name !== 'Background' &&
        boundsIntersect(bounds, layer.transform),
    )
    .map((layer) => layer.id);

const pointDistance = (a: CanvasPoint, b: CanvasPoint) => Math.hypot(a.x - b.x, a.y - b.y);

const simplifyPolygonPoints = (points: CanvasPoint[]) => {
  if (points.length <= 3) {
    return points;
  }

  const deduped = points.filter((point, index, entries) => {
    if (index === 0) {
      return true;
    }

    return pointDistance(point, entries[index - 1]) >= 1;
  });

  if (deduped.length <= 3) {
    return deduped;
  }

  const simplified: CanvasPoint[] = [deduped[0]];
  for (let index = 1; index < deduped.length - 1; index += 1) {
    const previous = simplified[simplified.length - 1];
    const current = deduped[index];
    const next = deduped[index + 1];
    const previousVector = { x: current.x - previous.x, y: current.y - previous.y };
    const nextVector = { x: next.x - current.x, y: next.y - current.y };
    const cross = previousVector.x * nextVector.y - previousVector.y * nextVector.x;

    if (Math.abs(cross) <= 0.25 && pointDistance(previous, current) <= 2) {
      continue;
    }

    simplified.push(current);
  }

  simplified.push(deduped[deduped.length - 1]);
  return simplified;
};

const createDefaultMask = () => ({
  enabled: true,
  linked: true,
  density: 100,
  feather: 0,
  selectionBounds: null,
  strokes: [],
});

const createDefaultAdjustmentSettings = () => ({
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  vibrance: 0,
  levels: {
    inputBlack: 0,
    gamma: 1,
    inputWhite: 255,
  },
  lutPreset: 'none' as const,
});

const estimateTextTransform = (
  currentTransform: LayerTransform,
  settings: {
    text?: string;
    fontSize?: number;
    leading?: number;
    mode?: 'point' | 'box';
  },
) => {
  const text = settings.text ?? '';
  const lines = text.split('\n');
  const fontSize = settings.fontSize ?? 48;
  const leading = settings.leading ?? 1.1;
  const mode = settings.mode ?? 'point';
  const longestLine = Math.max(1, ...lines.map((line) => line.length));
  const measuredWidth = Math.max(120, Math.round(longestLine * fontSize * 0.56 + 32));
  const measuredHeight = Math.max(48, Math.round(lines.length * fontSize * leading + 24));

  return {
    ...currentTransform,
    width: mode === 'box' ? currentTransform.width : measuredWidth,
    height: measuredHeight,
  };
};

const createSmoothedPathPoint = (
  previousPoint: CanvasPoint | null,
  point: CanvasPoint,
  isTerminal = false,
) => {
  if (!previousPoint) {
    return {
      ...point,
      handleIn: null,
      handleOut: null,
    };
  }

  const deltaX = point.x - previousPoint.x;
  const deltaY = point.y - previousPoint.y;
  const smoothing = isTerminal ? 0 : 0.25;

  return {
    ...point,
    handleIn: {
      x: point.x - deltaX * smoothing,
      y: point.y - deltaY * smoothing,
    },
    handleOut: isTerminal
      ? null
      : {
          x: point.x + deltaX * smoothing,
          y: point.y + deltaY * smoothing,
        },
  };
};

const getSelectionBounds = (transforms: LayerTransform[]): SelectionBounds | null => {
  if (transforms.length === 0) {
    return null;
  }

  const bounds = transforms.map((transform) => getTransformBounds(transform));
  const x = Math.min(...bounds.map((transform) => transform.x));
  const y = Math.min(...bounds.map((transform) => transform.y));
  const right = Math.max(...bounds.map((transform) => transform.right));
  const bottom = Math.max(...bounds.map((transform) => transform.bottom));

  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
};

const applyCropToSnapshot = (snapshot: DocumentSnapshot, bounds: SelectionBounds) => {
  const croppedBounds = clampSelectionBounds(snapshot, bounds);
  if (croppedBounds.width < 1 || croppedBounds.height < 1) {
    return false;
  }

  snapshot.canvasWidth = croppedBounds.width;
  snapshot.canvasHeight = croppedBounds.height;
  snapshot.selection = {
    mode: 'none',
    bounds: null,
    polygonPoints: null,
    regions: null,
    feather: 0,
    inverted: false,
  };

  Object.values(snapshot.layersById).forEach((layer) => {
    if (layer.kind === 'group') {
      return;
    }

    if (layer.name === 'Background') {
      layer.transform = {
        ...layer.transform,
        x: 0,
        y: 0,
        width: croppedBounds.width,
        height: croppedBounds.height,
      };
      return;
    }

    if (layer.kind === 'adjustment') {
      layer.transform = {
        ...layer.transform,
        x: 0,
        y: 0,
        width: croppedBounds.width,
        height: croppedBounds.height,
      };
      return;
    }

    layer.transform = {
      ...layer.transform,
      x: Math.round(layer.transform.x - croppedBounds.x),
      y: Math.round(layer.transform.y - croppedBounds.y),
    };
  });

  return true;
};

const createImportedDocument = (
  name: string,
  width: number,
  height: number,
  dataUrl: string,
): CoreDocument => {
  const backgroundId = createId('layer');
  const importedLayerId = createId('layer');

  const snapshot: DocumentSnapshot = {
    modelVersion: DOCUMENT_MODEL_VERSION,
    canvasWidth: width,
    canvasHeight: height,
    resolution: 72,
    rootLayerIds: [backgroundId, importedLayerId],
    layersById: {
      [backgroundId]: {
        id: backgroundId,
        parentId: null,
        name: 'Background',
        kind: 'raster',
        visible: true,
        locked: true,
        opacity: 100,
        blendMode: 'normal',
        transform: { x: 0, y: 0, width, height, rotation: 0 },
        fill: '#ffffff',
        strokes: [],
        gradients: [],
        retouches: [],
      },
      [importedLayerId]: {
        id: importedLayerId,
        parentId: null,
        name: 'Imported Image',
        kind: 'raster',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        transform: { x: 0, y: 0, width, height, rotation: 0 },
        fill: '#ffffff',
        imageDataUrl: dataUrl,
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
  };

  const initialRevision = createRevision('Import Image', snapshot, createId('history'));

  return {
    id: createId('doc'),
    name,
    view: {
      zoom: 100,
      panX: 0,
      panY: 0,
      activeLayerId: importedLayerId,
      selectedLayerIds: [importedLayerId],
      pendingCropBounds: null,
      selectionCombineMode: 'replace',
      quickMaskEnabled: false,
      cloneSourcePoint: null,
      pendingPath: null,
      activeEditTarget: 'layer',
      interaction: { mode: 'idle' },
    },
    revisions: [initialRevision],
    activeRevisionIndex: 0,
    savedRevisionId: initialRevision.id,
    isDirty: false,
  };
};

const createMetadataShellDocument = (
  name: string,
  width: number,
  height: number,
  metadataKind: 'PSD' | 'PSB' | 'TIFF',
  shellLayerName: string,
  metadataTitle: string,
  metadataBody: string[],
): CoreDocument => {
  const backgroundId = createId('layer');
  const smartObjectId = createId('layer');
  const textLayerId = createId('layer');

  const snapshot: DocumentSnapshot = {
    modelVersion: DOCUMENT_MODEL_VERSION,
    canvasWidth: width,
    canvasHeight: height,
    resolution: 72,
    rootLayerIds: [backgroundId, smartObjectId, textLayerId],
    layersById: {
      [backgroundId]: {
        id: backgroundId,
        parentId: null,
        name: 'Background',
        kind: 'raster',
        visible: true,
        locked: true,
        opacity: 100,
        blendMode: 'normal',
        transform: { x: 0, y: 0, width, height, rotation: 0 },
        fill: '#ffffff',
        strokes: [],
        gradients: [],
        retouches: [],
      },
      [smartObjectId]: {
        id: smartObjectId,
        parentId: null,
        name: shellLayerName,
        kind: 'smartObject',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        transform: { x: Math.round(width * 0.12), y: Math.round(height * 0.12), width: Math.round(width * 0.76), height: Math.round(height * 0.62), rotation: 0 },
        sourceName: name,
        fill: '#94a3b8',
      },
      [textLayerId]: {
        id: textLayerId,
        parentId: null,
        name: `${metadataKind} Metadata`,
        kind: 'text',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        transform: { x: Math.round(width * 0.14), y: Math.round(height * 0.78), width: Math.round(width * 0.72), height: 180, rotation: 0 },
        text: `${metadataTitle}\n${metadataBody.join('\n')}`,
        color: '#0f172a',
        fontFamily: resolveTextFontFamily('Inter').fontFamily,
        fontSize: 28,
        align: 'left',
        mode: 'box',
        tracking: 0,
        leading: 1.2,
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
  };

  const initialRevision = createRevision(`Import ${metadataKind} Shell`, snapshot, createId('history'));

  return {
    id: createId('doc'),
    name,
    view: {
      zoom: 100,
      panX: 0,
      panY: 0,
      activeLayerId: smartObjectId,
      selectedLayerIds: [smartObjectId],
      pendingCropBounds: null,
      selectionCombineMode: 'replace',
      quickMaskEnabled: false,
      cloneSourcePoint: null,
      pendingPath: null,
      activeEditTarget: 'layer',
      interaction: { mode: 'idle' },
    },
    revisions: [initialRevision],
    activeRevisionIndex: 0,
    savedRevisionId: initialRevision.id,
    isDirty: false,
  };
};

const createPsdShellDocument = (
  name: string,
  width: number,
  height: number,
  formatLabel: 'PSD' | 'PSB',
  colorModeLabel: string,
  depth: number,
  channels: number,
  resolution: number | null,
  hasLayerAndMaskData: boolean,
  diagnostics: string[] = [],
): CoreDocument =>
  createMetadataShellDocument(
    `${name} (${formatLabel} metadata shell)`,
    width,
    height,
    formatLabel,
    `Imported ${formatLabel} Shell`,
    `${formatLabel} HEADER IMPORT`,
    [
      `${colorModeLabel} | ${depth}-bit | ${channels} channels`,
      `${resolution ? `${resolution} dpi | ` : ''}${hasLayerAndMaskData ? 'Layer/Mask section detected' : 'No layer/mask section detected'}`,
      ...diagnostics,
    ],
  );

const createTiffShellDocument = (
  name: string,
  width: number,
  height: number,
  colorModeLabel: string,
  bitDepth: number,
  samplesPerPixel: number,
  compressionLabel: string,
  resolution: number | null,
  pages: number,
  bigTiff: boolean,
  diagnostics: string[] = [],
): CoreDocument =>
  createMetadataShellDocument(
    `${name} (TIFF metadata shell)`,
    width,
    height,
    'TIFF',
    'Imported TIFF Shell',
    'TIFF HEADER IMPORT',
    [
      `${colorModeLabel} | ${bitDepth}-bit | ${samplesPerPixel} samples`,
      `${compressionLabel}${resolution ? ` | ${resolution} dpi` : ''}${pages > 1 ? ` | ${pages} pages` : ''}${bigTiff ? ' | BigTIFF' : ''}`,
      ...diagnostics,
    ],
  );

const buildLayer = (
  snapshot: DocumentSnapshot,
  kind: LayerKind,
  primaryColor: string,
  secondaryColor: string,
  toolPresets: {
    textMode: 'point' | 'box';
    shapePrimitive: 'rectangle' | 'ellipse' | 'line' | 'path';
    magicWandTolerance: number;
    gradientReverse: boolean;
    backgroundRemovalTolerance: number;
  },
): LayerNode => {
  const id = createId('layer');
  const name = layerNameFromKind(kind, countLayersByKind(snapshot, kind));

  switch (kind) {
    case 'text':
      return {
        id,
        parentId: null,
        name,
        kind: 'text',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        isClippingMask: false,
        clippedToLayerId: null,
        transform: createLayerTransform(snapshot, 0.32, 0.12),
        text: 'Editable headline',
        color: primaryColor,
        fontFamily: resolveTextFontFamily('Inter').fontFamily,
        fontSize: 48,
        align: 'left',
        mode: toolPresets.textMode,
        tracking: 0,
        leading: 1.1,
      };
    case 'shape':
      return {
        id,
        parentId: null,
        name,
        kind: 'shape',
        visible: true,
        locked: false,
        opacity: 92,
        blendMode: 'normal',
        isClippingMask: false,
        clippedToLayerId: null,
        transform: createLayerTransform(snapshot, 0.28, 0.18),
        fill: primaryColor,
        stroke: secondaryColor,
        shape: toolPresets.shapePrimitive,
        strokeWidth: 0,
        booleanOperation: 'add',
      };
    case 'group':
      return {
        id,
        parentId: null,
        name,
        kind: 'group',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        isClippingMask: false,
        clippedToLayerId: null,
        transform: { x: 0, y: 0, width: 0, height: 0, rotation: 0 },
        childIds: [],
        expanded: true,
      };
    case 'adjustment':
      return {
        id,
        parentId: null,
        name,
        kind: 'adjustment',
        visible: true,
        locked: false,
        opacity: 35,
        blendMode: 'soft-light',
        isClippingMask: false,
        clippedToLayerId: null,
        transform: { x: 0, y: 0, width: snapshot.canvasWidth, height: snapshot.canvasHeight, rotation: 0 },
        adjustment: 'curves',
        accentColor: primaryColor,
        strength: 50,
        settings: {
          ...createDefaultAdjustmentSettings(),
          brightness: 4,
          contrast: 8,
          saturation: 4,
          vibrance: 10,
        },
      };
    case 'smartObject':
      return {
        id,
        parentId: null,
        name,
        kind: 'smartObject',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        isClippingMask: false,
        clippedToLayerId: null,
        transform: createLayerTransform(snapshot, 0.36, 0.28),
        sourceName: 'Embedded Graphic',
        fill: primaryColor,
      };
    default:
      return {
        id,
        parentId: null,
        name,
        kind: 'raster',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        isClippingMask: false,
        clippedToLayerId: null,
        transform: {
          x: 0,
          y: 0,
          width: snapshot.canvasWidth,
          height: snapshot.canvasHeight,
          rotation: 0,
        },
        fill: 'rgba(0,0,0,0)',
        imageDataUrl: undefined,
        strokes: [],
        gradients: [],
        retouches: [],
      };
  }
};

export class EditorEngine {
  private state: EditorCoreState;
  private readonly bridge?: EditorRuntimeBridge;

  constructor(initialState: EditorCoreState, bridge?: EditorRuntimeBridge) {
    this.state = structuredClone(initialState);
    this.bridge = bridge;
  }

  getState(): EditorCoreState {
    return this.state;
  }

  replaceState(nextState: EditorCoreState) {
    this.commitState(structuredClone(nextState), 'replace-state');
  }

  private commitState(nextState: EditorCoreState, reason: string) {
    this.state = nextState;
    this.bridge?.onStateChanged?.(nextState);
    this.bridge?.onCommandCommitted?.(reason, nextState);
  }

  private mutateDocumentState(
    documentId: string,
    reason: string,
    mutator: (document: CoreDocument, previousDocument: CoreDocument, nextState: EditorCoreState) => boolean,
  ) {
    const previousDocument = this.state.documentsById[documentId];
    if (!previousDocument) {
      return;
    }

    const nextDocument = cloneDocumentForMutation(previousDocument);
    const nextState: EditorCoreState = {
      ...this.state,
      documentsById: {
        ...this.state.documentsById,
        [documentId]: nextDocument,
      },
    };

    const changed = mutator(nextDocument, previousDocument, nextState);
    if (!changed) {
      return;
    }

    this.commitState(nextState, reason);
  }

  private mutateState(reason: string, mutator: (draft: EditorCoreState) => void) {
    const nextState = structuredClone(this.state);
    mutator(nextState);
    this.commitState(nextState, reason);
  }

  private mutateSessionState(reason: string, mutator: (state: EditorCoreState) => void) {
    const nextState = this.state;
    mutator(nextState);
    this.commitState(nextState, reason);
  }

  private ensureActiveLayer(document: CoreDocument) {
    const snapshot = getActiveSnapshot(document);
    if (document.view.activeLayerId && snapshot.layersById[document.view.activeLayerId]) {
      return;
    }

    document.view.activeLayerId = pickFallbackLayerId(snapshot);
    document.view.selectedLayerIds = document.view.activeLayerId ? [document.view.activeLayerId] : [];
  }

  private clearInteraction(documentId: string) {
    this.mutateSessionState('clear-interaction', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.interaction = { mode: 'idle' };
    });
  }

  private commitDocumentChange(
    documentId: string,
    historyName: string,
    mutator: (snapshot: DocumentSnapshot, document: CoreDocument) => boolean,
  ) {
    this.mutateDocumentState(documentId, historyName, (document, previousDocument) => {
      const nextSnapshot = cloneSnapshot(getActiveSnapshot(previousDocument));
      const changed = mutator(nextSnapshot, document);
      if (!changed) {
        return false;
      }

      const nextRevision = createRevisionFromSnapshot(historyName, nextSnapshot, createId('history'));
      document.revisions = [...document.revisions.slice(0, document.activeRevisionIndex + 1), nextRevision];
      document.activeRevisionIndex = document.revisions.length - 1;
      applyHistoryBudget(document);
      syncDirtyState(document);
      this.ensureActiveLayer(document);
      return true;
    });
  }

  setActiveTool(tool: ToolId) {
    this.mutateSessionState('tool', (draft) => {
      draft.activeTool = tool;
    });
  }

  setPrimaryColor(color: string) {
    this.mutateSessionState('primary-color', (draft) => {
      draft.primaryColor = color;
    });
  }

  setSecondaryColor(color: string) {
    this.mutateSessionState('secondary-color', (draft) => {
      draft.secondaryColor = color;
    });
  }

  setBrushSettings(
    settings: Partial<{
      presetId: BrushPresetId;
      size: number;
      hardness: number;
      opacity: number;
      flow: number;
      spacing: number;
      smoothing: number;
    }>,
  ) {
    this.mutateSessionState('brush-settings', (draft) => {
      draft.brush = {
        presetId: settings.presetId ?? draft.brush.presetId,
        size: settings.size !== undefined ? Math.max(1, Math.min(1000, settings.size)) : draft.brush.size,
        hardness: settings.hardness !== undefined ? Math.max(0, Math.min(100, settings.hardness)) : draft.brush.hardness,
        opacity: settings.opacity !== undefined ? Math.max(1, Math.min(100, settings.opacity)) : draft.brush.opacity,
        flow: settings.flow !== undefined ? Math.max(1, Math.min(100, settings.flow)) : draft.brush.flow,
        spacing: settings.spacing !== undefined ? Math.max(1, Math.min(100, settings.spacing)) : draft.brush.spacing,
        smoothing: settings.smoothing !== undefined ? Math.max(0, Math.min(100, settings.smoothing)) : draft.brush.smoothing,
      };
    });
  }

  setTextToolMode(mode: 'point' | 'box') {
    this.mutateSessionState('text-tool-mode', (draft) => {
      draft.toolPresets.textMode = mode;
    });
  }

  setShapePrimitive(primitive: 'rectangle' | 'ellipse' | 'line' | 'path') {
    this.mutateSessionState('shape-primitive', (draft) => {
      draft.toolPresets.shapePrimitive = primitive;
    });
  }

  setMagicWandTolerance(tolerance: number) {
    this.mutateSessionState('wand-tolerance', (draft) => {
      draft.toolPresets.magicWandTolerance = Math.max(0, Math.min(255, Math.round(tolerance)));
    });
  }

  setGradientReverse(reverse: boolean) {
    this.mutateSessionState('gradient-reverse', (draft) => {
      draft.toolPresets.gradientReverse = reverse;
    });
  }

  setBackgroundRemovalTolerance(tolerance: number) {
    this.mutateSessionState('background-removal-tolerance', (draft) => {
      draft.toolPresets.backgroundRemovalTolerance = Math.max(0, Math.min(255, Math.round(tolerance)));
    });
  }

  setActiveEditTarget(documentId: string, target: 'layer' | 'mask') {
    this.mutateSessionState('active-edit-target', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.activeEditTarget = target;
    });
  }

  updateAdjustmentLayer(
    documentId: string,
    layerId: string,
    settings: Partial<{
      adjustment: 'levels' | 'curves' | 'hue-saturation' | 'vibrance';
      strength: number;
      brightness: number;
      contrast: number;
      saturation: number;
      hue: number;
      vibrance: number;
      levels: { inputBlack: number; gamma: number; inputWhite: number };
      lutPreset: 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange';
    }>,
  ) {
    this.commitDocumentChange(documentId, 'Adjust Layer Settings', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'adjustment') {
        return false;
      }

      if (settings.adjustment !== undefined) {
        layer.adjustment = settings.adjustment;
      }

      if (settings.strength !== undefined) {
        layer.strength = Math.max(0, Math.min(100, settings.strength));
      }

      layer.settings = {
        brightness:
          settings.brightness !== undefined ? Math.max(-100, Math.min(100, settings.brightness)) : layer.settings.brightness,
        contrast:
          settings.contrast !== undefined ? Math.max(-100, Math.min(100, settings.contrast)) : layer.settings.contrast,
        saturation:
          settings.saturation !== undefined ? Math.max(-100, Math.min(100, settings.saturation)) : layer.settings.saturation,
        hue: settings.hue !== undefined ? Math.max(-180, Math.min(180, settings.hue)) : layer.settings.hue,
        vibrance:
          settings.vibrance !== undefined ? Math.max(-100, Math.min(100, settings.vibrance)) : layer.settings.vibrance,
        levels:
          settings.levels !== undefined
            ? {
                inputBlack: Math.max(0, Math.min(254, settings.levels.inputBlack)),
                gamma: Math.max(0.1, Math.min(9.99, settings.levels.gamma)),
                inputWhite: Math.max(1, Math.min(255, settings.levels.inputWhite)),
              }
            : layer.settings.levels,
        lutPreset: settings.lutPreset !== undefined ? settings.lutPreset : layer.settings.lutPreset,
      };

      return true;
    });
  }

  updateLayerTransform(
    documentId: string,
    layerId: string,
    transform: Partial<{ x: number; y: number; width: number; height: number; rotation: number; flipX: boolean; flipY: boolean }>,
  ) {
    this.commitDocumentChange(documentId, 'Transform Layer', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.locked) {
        return false;
      }

      const nextTransform = sanitizeLayerTransformPatch(layer.transform, transform);

      if (!hasTransformChanged(layer.transform, nextTransform)) {
        return false;
      }

      layer.transform = nextTransform;
      return true;
    });
  }

  promoteMovedSelectionToFloatingLayer(
    documentId: string,
    sourceLayerId: string,
    sourceImageDataUrl: string,
    floatingImageDataUrl: string,
    floatingBounds: SelectionBounds,
  ) {
    this.commitDocumentChange(documentId, 'Move Selected Pixels', (snapshot, document) => {
      const sourceLayer = snapshot.layersById[sourceLayerId];
      if (!sourceLayer || sourceLayer.kind !== 'raster' || sourceLayer.locked) {
        return false;
      }

      sourceLayer.imageDataUrl = sourceImageDataUrl;
      sourceLayer.fill = 'rgba(0,0,0,0)';
      sourceLayer.transform = {
        x: 0,
        y: 0,
        width: snapshot.canvasWidth,
        height: snapshot.canvasHeight,
        rotation: 0,
      };
      sourceLayer.strokes = [];
      sourceLayer.gradients = [];
      sourceLayer.retouches = [];

      const floatingLayer = buildLayer(
        snapshot,
        'raster',
        this.state.primaryColor,
        this.state.secondaryColor,
        this.state.toolPresets,
      );
      if (floatingLayer.kind !== 'raster') {
        return false;
      }

      floatingLayer.name = 'Floating Selection';
      floatingLayer.imageDataUrl = floatingImageDataUrl;
      floatingLayer.fill = 'rgba(0,0,0,0)';
      floatingLayer.isFloatingSelection = true;
      floatingLayer.floatingSelectionSourceLayerId = sourceLayerId;
      floatingLayer.transform = {
        x: floatingBounds.x,
        y: floatingBounds.y,
        width: floatingBounds.width,
        height: floatingBounds.height,
        rotation: 0,
      };

      snapshot.layersById[floatingLayer.id] = floatingLayer;

      const siblings = getContainerChildren(snapshot, sourceLayer.parentId);
      const sourceIndex = siblings.indexOf(sourceLayer.id);
      const nextSiblings = [...siblings];
      nextSiblings.splice(Math.max(0, sourceIndex) + 1, 0, floatingLayer.id);
      setContainerChildren(snapshot, sourceLayer.parentId, nextSiblings);

      document.view.activeLayerId = floatingLayer.id;
      document.view.selectedLayerIds = [floatingLayer.id];
      return true;
    });
  }

  anchorFloatingSelection(documentId: string, floatingLayerId: string, mergedSourceImageDataUrl: string) {
    this.commitDocumentChange(documentId, 'Anchor Floating Selection', (snapshot, document) => {
      const floatingLayer = snapshot.layersById[floatingLayerId];
      if (!floatingLayer || floatingLayer.kind !== 'raster' || !floatingLayer.isFloatingSelection) {
        return false;
      }

      const sourceLayerId = floatingLayer.floatingSelectionSourceLayerId;
      if (!sourceLayerId) {
        return false;
      }

      const sourceLayer = snapshot.layersById[sourceLayerId];
      if (!sourceLayer || sourceLayer.kind !== 'raster') {
        return false;
      }

      sourceLayer.imageDataUrl = mergedSourceImageDataUrl;
      sourceLayer.fill = 'rgba(0,0,0,0)';
      sourceLayer.transform = {
        x: 0,
        y: 0,
        width: snapshot.canvasWidth,
        height: snapshot.canvasHeight,
        rotation: 0,
      };
      sourceLayer.strokes = [];
      sourceLayer.gradients = [];
      sourceLayer.retouches = [];

      deleteLayerSubtree(snapshot, floatingLayer.id);
      document.view.activeLayerId = sourceLayer.id;
      document.view.selectedLayerIds = [sourceLayer.id];
      return true;
    });
  }

  updateLayerAppearance(
    documentId: string,
    layerId: string,
    appearance: Partial<{
      opacity: number;
      blendMode: 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';
      isClippingMask: boolean;
    }>,
  ) {
    this.commitDocumentChange(documentId, 'Layer Appearance', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer) {
        return false;
      }

      let changed = false;

      if (appearance.opacity !== undefined) {
        const nextOpacity = clampLayerOpacity(appearance.opacity, layer.opacity);
        if (layer.opacity !== nextOpacity) {
          layer.opacity = nextOpacity;
          changed = true;
        }
      }

      if (appearance.blendMode !== undefined && layer.blendMode !== appearance.blendMode) {
        layer.blendMode = appearance.blendMode;
        changed = true;
      }

      if (appearance.isClippingMask !== undefined) {
        if (appearance.isClippingMask) {
          const clipTargetId = findClipTargetId(snapshot, layerId);
          if (!clipTargetId) {
            return false;
          }

          if (!layer.isClippingMask || layer.clippedToLayerId !== clipTargetId) {
            layer.isClippingMask = true;
            layer.clippedToLayerId = clipTargetId;
            changed = true;
          }
        } else {
          if (layer.isClippingMask || layer.clippedToLayerId !== null) {
            layer.isClippingMask = false;
            layer.clippedToLayerId = null;
            changed = true;
          }
        }
      }

      return changed;
    });
  }

  updateLayerAppearanceMany(
    documentId: string,
    layerIds: string[],
    appearance: Partial<{
      opacity: number;
      blendMode: 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';
      isClippingMask: boolean;
    }>,
  ) {
    this.commitDocumentChange(documentId, 'Layer Appearance', (snapshot) => {
      const topLevelLayerIds = filterTopLevelSelection(snapshot, layerIds);
      let changed = false;

      topLevelLayerIds.forEach((layerId) => {
        const layer = snapshot.layersById[layerId];
        if (!layer) {
          return;
        }

        if (appearance.opacity !== undefined) {
          const nextOpacity = clampLayerOpacity(appearance.opacity, layer.opacity);
          if (layer.opacity !== nextOpacity) {
            layer.opacity = nextOpacity;
            changed = true;
          }
        }

        if (appearance.blendMode !== undefined && layer.blendMode !== appearance.blendMode) {
          layer.blendMode = appearance.blendMode;
          changed = true;
        }

        if (appearance.isClippingMask !== undefined) {
          if (appearance.isClippingMask) {
            const clipTargetId = findClipTargetId(snapshot, layerId);
            if (clipTargetId && (!layer.isClippingMask || layer.clippedToLayerId !== clipTargetId)) {
              layer.isClippingMask = true;
              layer.clippedToLayerId = clipTargetId;
              changed = true;
            }
          } else {
            if (layer.isClippingMask || layer.clippedToLayerId !== null) {
              layer.isClippingMask = false;
              layer.clippedToLayerId = null;
              changed = true;
            }
          }
        }
      });

      return changed;
    });
  }

  updateLayerEffects(
    documentId: string,
    layerId: string,
    effects: Partial<{
      dropShadow: { enabled: boolean; color: string; opacity: number; blur: number; offsetX: number; offsetY: number };
      stroke: { enabled: boolean; color: string; size: number };
    }>,
  ) {
    this.commitDocumentChange(documentId, 'Layer Effects', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind === 'group' || layer.kind === 'adjustment') {
        return false;
      }

      const nextEffects = structuredClone(layer.effects ?? {});
      if (effects.dropShadow) {
        nextEffects.dropShadow = {
          enabled: effects.dropShadow.enabled,
          color: effects.dropShadow.color,
          opacity: Math.max(0, Math.min(100, effects.dropShadow.opacity)),
          blur: Math.max(0, Math.min(128, effects.dropShadow.blur)),
          offsetX: Math.max(-512, Math.min(512, effects.dropShadow.offsetX)),
          offsetY: Math.max(-512, Math.min(512, effects.dropShadow.offsetY)),
        };
      }

      if (effects.stroke) {
        nextEffects.stroke = {
          enabled: effects.stroke.enabled,
          color: effects.stroke.color,
          size: Math.max(0, Math.min(64, effects.stroke.size)),
        };
      }

      layer.effects = nextEffects;
      return true;
    });
  }

  setLayerVisibilityMany(documentId: string, layerIds: string[], visible: boolean) {
    this.commitDocumentChange(documentId, visible ? 'Show Layers' : 'Hide Layers', (snapshot) => {
      const topLevelLayerIds = filterTopLevelSelection(snapshot, layerIds);
      let changed = false;

      topLevelLayerIds.forEach((layerId) => {
        const layer = snapshot.layersById[layerId];
        if (!layer) {
          return;
        }

        if (layer.visible !== visible) {
          layer.visible = visible;
          changed = true;
        }
      });

      return changed;
    });
  }

  setLayerLockMany(documentId: string, layerIds: string[], locked: boolean) {
    this.commitDocumentChange(documentId, locked ? 'Lock Layers' : 'Unlock Layers', (snapshot) => {
      const topLevelLayerIds = filterTopLevelSelection(snapshot, layerIds);
      let changed = false;

      topLevelLayerIds.forEach((layerId) => {
        const layer = snapshot.layersById[layerId];
        if (!layer) {
          return;
        }

        if (layer.locked !== locked) {
          layer.locked = locked;
          changed = true;
        }
      });

      return changed;
    });
  }

  updateLayerMask(
    documentId: string,
    layerId: string,
    mask: Partial<{ enabled: boolean; linked: boolean; density: number; feather: number }>,
  ) {
    this.commitDocumentChange(documentId, 'Layer Mask Settings', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer) {
        return false;
      }

      const nextMask = layer.mask ?? createDefaultMask();
      const normalizedMask = {
        enabled: mask.enabled !== undefined ? mask.enabled : nextMask.enabled,
        linked: mask.linked !== undefined ? mask.linked : nextMask.linked,
        density: mask.density !== undefined ? clampMaskDensity(mask.density, nextMask.density) : nextMask.density,
        feather: mask.feather !== undefined ? clampMaskFeather(mask.feather, nextMask.feather) : nextMask.feather,
        selectionBounds: nextMask.selectionBounds ?? null,
        strokes: nextMask.strokes,
      };

      if (
        layer.mask &&
        layer.mask.enabled === normalizedMask.enabled &&
        layer.mask.linked === normalizedMask.linked &&
        layer.mask.density === normalizedMask.density &&
        layer.mask.feather === normalizedMask.feather &&
        layer.mask.selectionBounds === normalizedMask.selectionBounds &&
        layer.mask.strokes === normalizedMask.strokes
      ) {
        return false;
      }

      layer.mask = normalizedMask;

      return true;
    });
  }

  updateTextLayer(
    documentId: string,
    layerId: string,
    settings: Partial<{
      text: string;
      fontFamily: string;
      fontSize: number;
      color: string;
      align: 'left' | 'center' | 'right';
      tracking: number;
      leading: number;
      mode: 'point' | 'box';
    }>,
  ) {
    this.commitDocumentChange(documentId, 'Edit Text Layer', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'text') {
        return false;
      }

      if (settings.text !== undefined) {
        layer.text = settings.text;
      }

      if (settings.fontFamily !== undefined) {
        layer.fontFamily = resolveTextFontFamily(settings.fontFamily).fontFamily;
      }

      if (settings.fontSize !== undefined) {
        layer.fontSize = clampTextFontSize(settings.fontSize);
      }

      if (settings.color !== undefined) {
        layer.color = settings.color;
      }

      if (settings.align !== undefined) {
        layer.align = settings.align;
      }

      if (settings.tracking !== undefined) {
        layer.tracking = clampTextTracking(settings.tracking);
      }

      if (settings.leading !== undefined) {
        layer.leading = clampTextLeading(settings.leading);
      }

      if (settings.mode !== undefined) {
        layer.mode = settings.mode;
      }

      layer.transform = estimateTextTransform(layer.transform, {
        text: layer.text,
        fontSize: layer.fontSize,
        leading: layer.leading,
        mode: layer.mode,
      });

      return true;
    });
  }

  rasterizeTextLayer(
    documentId: string,
    layerId: string,
    imageDataUrl: string,
    transform: LayerTransform,
  ) {
    this.commitDocumentChange(documentId, 'Rasterize Text Layer', (snapshot, document) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'text' || layer.locked) {
        return false;
      }

      snapshot.layersById[layerId] = createRasterizedTextLayerNode(layer, imageDataUrl, transform);
      document.view.activeLayerId = layerId;
      document.view.selectedLayerIds = [layerId];
      return true;
    });
  }

  updateShapeLayer(
    documentId: string,
    layerId: string,
    settings: Partial<{
      shape: 'rectangle' | 'ellipse' | 'line' | 'path';
      strokeWidth: number;
      booleanOperation: 'add' | 'subtract' | 'intersect' | 'exclude';
    }>,
  ) {
    this.commitDocumentChange(documentId, 'Edit Shape Layer', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'shape') {
        return false;
      }

      if (settings.shape !== undefined) {
        layer.shape = settings.shape;
      }

      if (settings.strokeWidth !== undefined) {
        layer.strokeWidth = Math.max(0, Math.min(128, settings.strokeWidth));
      }

      if (settings.booleanOperation !== undefined) {
        layer.booleanOperation = settings.booleanOperation;
      }

      return true;
    });
  }

  replaceShapePath(
    documentId: string,
    layerId: string,
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    },
  ) {
    this.commitDocumentChange(documentId, 'Edit Shape Path', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'shape') {
        return false;
      }

      layer.path = structuredClone(path);
      layer.shape = 'path';
      const xs = path.points.map((entry) => entry.x);
      const ys = path.points.map((entry) => entry.y);
      layer.transform = {
        ...layer.transform,
        x: Math.min(...xs),
        y: Math.min(...ys),
        width: Math.max(1, Math.max(...xs) - Math.min(...xs)),
        height: Math.max(1, Math.max(...ys) - Math.min(...ys)),
      };
      return true;
    });
  }

  replaceVectorMaskPath(
    documentId: string,
    layerId: string,
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    },
  ) {
    this.commitDocumentChange(documentId, 'Edit Vector Mask', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind === 'group') {
        return false;
      }

      layer.vectorMask = {
        enabled: true,
        path: structuredClone(path),
      };
      return true;
    });
  }

  replacePendingPath(
    documentId: string,
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    },
  ) {
    this.mutateState('edit-pending-path', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.pendingPath = structuredClone(path);
    });
  }

  createDocument(name: string, width: number, height: number) {
    assertSafeDocumentDimensions(width, height, 'New document');
    this.mutateState('create-document', (draft) => {
      const document = createEmptyCoreDocument(name, width, height);
      draft.documentsById[document.id] = document;
      draft.documentOrder.push(document.id);
      draft.activeDocumentId = document.id;
    });
  }

  createTextLayerAt(
    documentId: string,
    point: CanvasPoint,
    text = 'Text',
    options: Partial<{ width: number; height: number; mode: 'point' | 'box' }> = {},
  ) {
    let createdLayerId: string | null = null;

    this.commitDocumentChange(documentId, 'Add Text Layer', (snapshot, document) => {
      const layer = buildLayer(snapshot, 'text', this.state.primaryColor, this.state.secondaryColor, this.state.toolPresets);
      if (layer.kind !== 'text') {
        return false;
      }

      layer.text = text;
      layer.mode = options.mode ?? this.state.toolPresets.textMode;
      const seededTransform = {
        ...layer.transform,
        width:
          options.width !== undefined
            ? Math.min(Math.max(24, Math.round(options.width)), snapshot.canvasWidth)
            : layer.mode === 'box'
              ? Math.min(Math.max(260, layer.transform.width), snapshot.canvasWidth)
              : Math.min(Math.max(120, layer.transform.width * 0.8), snapshot.canvasWidth),
        height:
          options.height !== undefined
            ? Math.min(Math.max(24, Math.round(options.height)), snapshot.canvasHeight)
            : Math.min(Math.max(96, layer.transform.height), snapshot.canvasHeight),
      };
      const measuredTransform = estimateTextTransform(seededTransform, {
        text: layer.text,
        fontSize: layer.fontSize,
        leading: layer.leading,
        mode: layer.mode,
      });
      layer.transform = {
        ...measuredTransform,
        x: Math.max(0, Math.min(snapshot.canvasWidth - measuredTransform.width, point.x)),
        y: Math.max(0, Math.min(snapshot.canvasHeight - measuredTransform.height, point.y)),
      };

      snapshot.layersById[layer.id] = layer;
      snapshot.rootLayerIds.push(layer.id);
      document.view.activeLayerId = layer.id;
      document.view.selectedLayerIds = [layer.id];
      createdLayerId = layer.id;
      return true;
    });

    return createdLayerId;
  }

  commitPendingPath(documentId: string) {
    this.commitDocumentChange(documentId, 'Commit Path', (snapshot, document) => {
      const pendingPath = document.view.pendingPath;
      if (!pendingPath || pendingPath.points.length < 2) {
        return false;
      }

      const finalizedPath = structuredClone(pendingPath);
      const lastPoint = finalizedPath.points.at(-1);
      if (lastPoint) {
        lastPoint.handleOut = null;
      }

      if (document.view.activeEditTarget === 'mask' && document.view.activeLayerId) {
        const targetLayer = snapshot.layersById[document.view.activeLayerId];
        if (targetLayer && targetLayer.kind !== 'group') {
          targetLayer.vectorMask = {
            enabled: true,
            path: {
              ...finalizedPath,
              closed: true,
            },
          };
          document.view.pendingPath = null;
          return true;
        }
      }

      const layer = buildLayer(snapshot, 'shape', this.state.primaryColor, this.state.secondaryColor, this.state.toolPresets);
      if (layer.kind !== 'shape') {
        return false;
      }

      const xs = pendingPath.points.map((entry) => entry.x);
      const ys = pendingPath.points.map((entry) => entry.y);
      layer.shape = 'path';
      layer.path = {
        ...finalizedPath,
        closed: true,
      };
      layer.transform = {
        x: Math.min(...xs),
        y: Math.min(...ys),
        width: Math.max(1, Math.max(...xs) - Math.min(...xs)),
        height: Math.max(1, Math.max(...ys) - Math.min(...ys)),
        rotation: 0,
      };
      layer.strokeWidth = 2;

      snapshot.layersById[layer.id] = layer;
      snapshot.rootLayerIds.push(layer.id);
      document.view.activeLayerId = layer.id;
      document.view.selectedLayerIds = [layer.id];
      document.view.pendingPath = null;
      return true;
    });
  }

  clearPendingPath(documentId: string) {
    this.mutateState('clear-pending-path', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.pendingPath = null;
    });
  }

  bakeRasterLayer(documentId: string, layerId: string, imageDataUrl: string) {
    this.mutateState('bake-raster-layer', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      const snapshot = getActiveSnapshot(document);
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'raster') {
        return;
      }

      layer.imageDataUrl = imageDataUrl;
      layer.fill = '#ffffff';
      layer.strokes = [];
      layer.gradients = [];
      layer.retouches = [];
    });
  }

  importImageDocument(name: string, width: number, height: number, dataUrl: string) {
    assertSafeDocumentDimensions(width, height, 'Imported image document');
    this.mutateState('import-image-document', (draft) => {
      const document = createImportedDocument(name, width, height, dataUrl);
      draft.documentsById[document.id] = document;
      draft.documentOrder.push(document.id);
      draft.activeDocumentId = document.id;
    });
  }

  importPsdShellDocument(
    name: string,
    width: number,
    height: number,
    formatLabel: 'PSD' | 'PSB',
    colorModeLabel: string,
    depth: number,
    channels: number,
    resolution: number | null,
    hasLayerAndMaskData: boolean,
    diagnostics: string[] = [],
  ) {
    assertSafeDocumentDimensions(width, height, 'PSD metadata shell document');
    this.mutateState('import-psd-shell-document', (draft) => {
      const document = createPsdShellDocument(
        name,
        width,
        height,
        formatLabel,
        colorModeLabel,
        depth,
        channels,
        resolution,
        hasLayerAndMaskData,
        diagnostics,
      );
      draft.documentsById[document.id] = document;
      draft.documentOrder.push(document.id);
      draft.activeDocumentId = document.id;
    });
  }

  importTiffShellDocument(
    name: string,
    width: number,
    height: number,
    colorModeLabel: string,
    bitDepth: number,
    samplesPerPixel: number,
    compressionLabel: string,
    resolution: number | null,
    pages: number,
    bigTiff: boolean,
    diagnostics: string[] = [],
  ) {
    assertSafeDocumentDimensions(width, height, 'TIFF metadata shell document');
    this.mutateState('import-tiff-shell-document', (draft) => {
      const document = createTiffShellDocument(
        name,
        width,
        height,
        colorModeLabel,
        bitDepth,
        samplesPerPixel,
        compressionLabel,
        resolution,
        pages,
        bigTiff,
        diagnostics,
      );
      draft.documentsById[document.id] = document;
      draft.documentOrder.push(document.id);
      draft.activeDocumentId = document.id;
    });
  }

  setActiveDocument(documentId: string | null) {
    this.mutateState('active-document', (draft) => {
      draft.activeDocumentId = documentId;
    });
  }

  closeDocument(documentId: string) {
    this.mutateState('close-document', (draft) => {
      delete draft.documentsById[documentId];
      draft.documentOrder = draft.documentOrder.filter((id) => id !== documentId);

      if (draft.activeDocumentId === documentId) {
        draft.activeDocumentId = draft.documentOrder[0] ?? null;
      }
    });
  }

  markDocumentsSaved(documentIds: string[]) {
    if (documentIds.length === 0) {
      return;
    }

    this.mutateState('mark-documents-saved', (draft) => {
      markDocumentsSavedInState(draft, documentIds);
    });
  }

  setZoom(documentId: string, zoom: number) {
    this.mutateState('zoom', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.zoom = clampZoom(zoom);
    });
  }

  setViewport(documentId: string, viewport: Partial<{ zoom: number; panX: number; panY: number }>) {
    this.mutateSessionState('viewport', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      if (viewport.zoom !== undefined) {
        document.view.zoom = clampZoom(viewport.zoom);
      }

      if (viewport.panX !== undefined) {
        document.view.panX = viewport.panX;
      }

      if (viewport.panY !== undefined) {
        document.view.panY = viewport.panY;
      }
    });
  }

  setActiveLayer(documentId: string, layerId: string, options: { preserveSelection?: boolean } = {}) {
    this.mutateSessionState('active-layer', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      const snapshot = getActiveSnapshot(document);
      if (!snapshot.layersById[layerId]) {
        return;
      }

      document.view.activeLayerId = layerId;
      if (options.preserveSelection && document.view.selectedLayerIds.includes(layerId)) {
        return;
      }

      document.view.selectedLayerIds = [layerId];
    });
  }

  setSelectedLayers(documentId: string, layerIds: string[], activeLayerId?: string | null) {
    this.mutateSessionState('selected-layers', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      const snapshot = getActiveSnapshot(document);
      const validLayerIds = uniqueLayerIds(layerIds.filter((layerId) => Boolean(snapshot.layersById[layerId])));
      document.view.selectedLayerIds = validLayerIds;
      document.view.activeLayerId =
        activeLayerId && snapshot.layersById[activeLayerId]
          ? activeLayerId
          : validLayerIds.at(-1) ?? null;
    });
  }

  beginLayerResizeInteraction(documentId: string, layerId: string, handle: ResizeHandle, point: CanvasPoint) {
    this.mutateSessionState('begin-resize-interaction', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      const snapshot = getActiveSnapshot(document);
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.locked || layer.kind === 'group' || layer.kind === 'adjustment') {
        return;
      }

      const selectedLayerIds = document.view.selectedLayerIds.includes(layerId)
        ? filterTopLevelSelection(snapshot, document.view.selectedLayerIds)
        : [layerId];
      const selectionTransforms = Object.fromEntries(
        selectedLayerIds
          .map((selectedLayerId) => {
            const selectedLayer = snapshot.layersById[selectedLayerId];
            if (!selectedLayer || selectedLayer.kind === 'group' || selectedLayer.kind === 'adjustment') {
              return null;
            }

            return [selectedLayerId, selectedLayer.transform] as const;
          })
          .filter((entry): entry is readonly [string, LayerTransform] => Boolean(entry)),
      );
      const selectionBounds = getSelectionBounds(Object.values(selectionTransforms));

      document.view.activeLayerId = layerId;
      document.view.interaction = {
        mode: 'resizeLayer',
        origin: point,
        current: point,
        layerId,
        handle,
        initialTransform: layer.transform,
        selectionBounds: selectedLayerIds.length > 1 ? selectionBounds : null,
        selectionTransforms: selectedLayerIds.length > 1 ? selectionTransforms : undefined,
      };
    });
  }

  beginCanvasInteraction(
    documentId: string,
    point: CanvasPoint,
    hitLayerId?: string | null,
    options: { appendSelection?: boolean; toggleSelection?: boolean; altKey?: boolean; screenPoint?: { x: number; y: number }; pressure?: number } = {},
  ) {
    this.mutateSessionState('begin-interaction', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      const snapshot = getActiveSnapshot(document);
      const activeTool = draft.activeTool;
      const activeLayer = document.view.activeLayerId ? snapshot.layersById[document.view.activeLayerId] : null;
      const hitLayer = hitLayerId ? snapshot.layersById[hitLayerId] : null;
      const targetLayerId = hitLayerId ?? document.view.activeLayerId;
      const targetLayer = targetLayerId ? snapshot.layersById[targetLayerId] : null;

      if ((activeTool === 'clone' || activeTool === 'healing') && options.altKey && targetLayer?.kind === 'raster') {
        document.view.cloneSourcePoint = point;
        document.view.interaction = { mode: 'idle' };
        return;
      }

      if (targetLayerId && targetLayer) {
        if (activeTool !== 'move') {
          document.view.activeLayerId = targetLayerId;
          if (!document.view.selectedLayerIds.includes(targetLayerId)) {
            document.view.selectedLayerIds = [targetLayerId];
          }
        }
      }

      if (activeTool === 'hand') {
        document.view.interaction = {
          mode: 'pan',
          origin: options.screenPoint ?? point,
          current: options.screenPoint ?? point,
          initialPanX: document.view.panX,
          initialPanY: document.view.panY,
        };
        return;
      }

      if ((activeTool === 'brush' || activeTool === 'eraser' || activeTool === 'pencil') && targetLayer && !targetLayer.locked) {
        const paintTarget = document.view.activeEditTarget;
        const canPaintLayer = paintTarget === 'layer' && targetLayer.kind === 'raster';
        const canPaintMask = paintTarget === 'mask' && targetLayer.kind !== 'group';

        if (!canPaintLayer && !canPaintMask) {
          document.view.interaction = { mode: 'idle' };
          return;
        }

        const strokeMode = activeTool === 'eraser' ? 'erase' : 'paint';
        const isPencil = activeTool === 'pencil';
        document.view.interaction = {
          mode: 'paint',
          layerId: targetLayer.id,
          target: paintTarget,
          stroke: appendBrushStrokePoint({
            id: createId('stroke'),
            mode: strokeMode,
            color: strokeMode === 'erase' ? '#000000' : draft.primaryColor,
            size: isPencil ? 1 : draft.brush.size,
            hardness: isPencil ? 100 : draft.brush.hardness,
            opacity: isPencil ? 100 : Math.max(1, Math.round((draft.brush.opacity * draft.brush.flow) / 100)),
            points: [],
          }, {
            x: point.x,
            y: point.y,
            pressure: options.pressure ?? 1,
          }, draft.brush, { final: true }),
        };
        return;
      }

      if (
        (activeTool === 'clone' || activeTool === 'healing' || activeTool === 'blur' || activeTool === 'dodge' || activeTool === 'historyBrush') &&
        targetLayer &&
        !targetLayer.locked &&
        targetLayer.kind === 'raster'
      ) {
        if (activeTool === 'clone' && !document.view.cloneSourcePoint) {
          document.view.interaction = { mode: 'idle' };
          return;
        }

        document.view.interaction = {
          mode: 'retouch',
          layerId: targetLayer.id,
          stroke: {
            id: createId('retouch'),
            tool: activeTool,
            size: draft.brush.size,
            opacity: Math.max(1, Math.round((draft.brush.opacity * draft.brush.flow) / 100)),
            sourcePoint: activeTool === 'clone' || activeTool === 'healing' ? document.view.cloneSourcePoint : null,
            points: [{ x: point.x, y: point.y, pressure: 1 }],
          },
        };
        return;
      }

      if (activeTool === 'gradient' && targetLayer && !targetLayer.locked && targetLayer.kind === 'raster') {
        document.view.interaction = {
          mode: 'gradient',
          layerId: targetLayer.id,
          origin: point,
          current: point,
        };
        return;
      }

      if (activeTool === 'rectangle') {
        document.view.interaction = {
          mode: 'drawShape',
          origin: point,
          current: point,
          primitive: draft.toolPresets.shapePrimitive,
        };
        return;
      }

      if (activeTool === 'pen') {
        const pendingPath = document.view.pendingPath ?? {
          id: createId('path'),
          closed: false,
          points: [],
        };
        const previousPoint = pendingPath.points.at(-1) ?? null;
        if (previousPoint) {
          previousPoint.handleOut = {
            x: previousPoint.x + (point.x - previousPoint.x) * 0.25,
            y: previousPoint.y + (point.y - previousPoint.y) * 0.25,
          };
        }
        pendingPath.points = [...pendingPath.points, createSmoothedPathPoint(previousPoint, point)];
        document.view.pendingPath = pendingPath;
        document.view.interaction = { mode: 'idle' };
        return;
      }

      if (activeTool === 'move') {
        const layerSelectionMode = getLayerSelectionMode(options);
        const selectionContainsPoint =
          snapshot.selection.mode !== 'none' &&
          snapshot.selection.bounds &&
          pointInSelection(snapshot.selection, point);
        const canMovePixelSelection =
          activeLayer?.kind === 'raster' &&
          !activeLayer.locked &&
          !activeLayer.isFloatingSelection &&
          document.view.activeEditTarget === 'layer';

        if (selectionContainsPoint) {
          document.view.interaction = {
            mode: 'moveSelection',
            origin: point,
            current: point,
            initialBounds: snapshot.selection.bounds as SelectionBounds,
            target: canMovePixelSelection ? 'pixels' : 'selection',
            layerId: canMovePixelSelection ? activeLayer.id : undefined,
          };
          return;
        }

        if (hitLayer) {
          const hitLayerIsSelected = document.view.selectedLayerIds.includes(hitLayer.id);

          if (layerSelectionMode === 'add') {
            document.view.selectedLayerIds = uniqueLayerIds([...document.view.selectedLayerIds, hitLayer.id]);
            document.view.activeLayerId = hitLayer.id;
            document.view.interaction = { mode: 'idle' };
            return;
          }

          if (layerSelectionMode === 'toggle') {
            document.view.selectedLayerIds = hitLayerIsSelected
              ? document.view.selectedLayerIds.filter((layerId) => layerId !== hitLayer.id)
              : uniqueLayerIds([...document.view.selectedLayerIds, hitLayer.id]);
            document.view.activeLayerId = document.view.selectedLayerIds.includes(hitLayer.id) && hitLayerIsSelected
              ? document.view.selectedLayerIds.at(-1) ?? null
              : hitLayer.id;
            document.view.interaction = { mode: 'idle' };
            return;
          }

          document.view.activeLayerId = hitLayer.id;
          if (!hitLayerIsSelected) {
            document.view.selectedLayerIds = [hitLayer.id];
          }

          if (!isMovableLayer(hitLayer)) {
            document.view.interaction = { mode: 'idle' };
            return;
          }

          document.view.interaction = {
            mode: 'moveLayer',
            origin: point,
            current: point,
            layerId: hitLayer.id,
            initialTransform: hitLayer.transform,
          };
          return;
        }

        document.view.interaction = {
          mode: 'layerMarquee',
          origin: point,
          current: point,
          selectionMode: layerSelectionMode,
        };
        return;
      }

      if (activeTool === 'crop') {
        document.view.pendingCropBounds = null;
        document.view.interaction = {
          mode: 'crop',
          origin: point,
          current: point,
        };
        return;
      }

      if (activeTool === 'lasso') {
        document.view.interaction = {
          mode: 'lasso',
          origin: point,
          current: point,
          points: [point],
        };
        return;
      }

      if (activeTool === 'marquee' || activeTool === 'wand') {
        document.view.interaction = {
          mode: 'marquee',
          origin: point,
          current: point,
        };
        return;
      }

      document.view.interaction = { mode: 'idle' };
    });
  }

  updateCanvasInteraction(
    documentId: string,
    point: CanvasPoint,
    screenPoint?: { x: number; y: number },
    pressure = 1,
  ) {
    this.mutateSessionState('update-interaction', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      const interaction = document.view.interaction;
      if (interaction.mode === 'idle') {
        return;
      }

      if (interaction.mode === 'paint') {
        interaction.stroke = appendBrushStrokePoint(
          interaction.stroke,
          {
            x: point.x,
            y: point.y,
            pressure,
          },
          draft.brush,
        );
        return;
      }

      if (interaction.mode === 'retouch') {
        const lastPoint = interaction.stroke.points.at(-1);
        const minSpacing = Math.max(1, interaction.stroke.size * (draft.brush.spacing / 100));
        if (!lastPoint) {
          interaction.stroke.points = [{ x: point.x, y: point.y, pressure: 1 }];
          return;
        }

        const distance = pointDistance(lastPoint, point);
        if (distance <= 0) {
          return;
        }

        const steps = Math.max(1, Math.ceil(distance / minSpacing));
        const nextPoints: BrushPoint[] = [];
        for (let index = 1; index <= steps; index += 1) {
          const t = index / steps;
          nextPoints.push({
            x: Math.round(lastPoint.x + (point.x - lastPoint.x) * t),
            y: Math.round(lastPoint.y + (point.y - lastPoint.y) * t),
            pressure: 1,
          });
        }
        interaction.stroke.points.push(...nextPoints);
        return;
      }

      if (interaction.mode === 'lasso') {
        const lastPoint = interaction.points.at(-1);
        if (!lastPoint || pointDistance(lastPoint, point) >= 1) {
          interaction.points.push(point);
        } else {
          interaction.points[interaction.points.length - 1] = point;
        }
        interaction.current = point;
        return;
      }

      if (interaction.mode === 'pan') {
        interaction.current = screenPoint ?? interaction.current;
        return;
      }

      interaction.current = point;
    });
  }

  endCanvasInteraction(documentId: string) {
    const document = this.state.documentsById[documentId];
    if (!document) {
      return;
    }

    const interaction = document.view.interaction;
    if (interaction.mode === 'idle') {
      return;
    }

    if (interaction.mode === 'moveLayer') {
      const deltaX = interaction.current.x - interaction.origin.x;
      const deltaY = interaction.current.y - interaction.origin.y;

      if (deltaX === 0 && deltaY === 0) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, 'Move Layer', (snapshot, draftDocument) => {
        const layer = snapshot.layersById[interaction.layerId];
        if (!isMovableLayer(layer)) {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        const selectedLayerIds = draftDocument.view.selectedLayerIds.includes(interaction.layerId)
          ? filterTopLevelSelection(snapshot, draftDocument.view.selectedLayerIds)
          : [interaction.layerId];
        const initialSelectionBounds =
          selectedLayerIds.length > 1
            ? getSelectionBounds(
                selectedLayerIds
                  .map((selectedLayerId) => snapshot.layersById[selectedLayerId])
                  .filter((selectedLayer): selectedLayer is LayerNode => Boolean(selectedLayer))
                  .map((selectedLayer) => selectedLayer.transform),
              )
            : null;
        const actualDelta =
          initialSelectionBounds
            ? (() => {
                const snappedBounds = resolveSnappedMoveBounds(snapshot, selectedLayerIds, {
                  ...initialSelectionBounds,
                  x: initialSelectionBounds.x + deltaX,
                  y: initialSelectionBounds.y + deltaY,
                }).bounds;

                return {
                  x: snappedBounds.x - initialSelectionBounds.x,
                  y: snappedBounds.y - initialSelectionBounds.y,
                };
              })()
            : (() => {
                const snappedAnchor = resolveSnappedMoveTransform(snapshot, interaction.layerId, {
                  ...interaction.initialTransform,
                  x: interaction.initialTransform.x + deltaX,
                  y: interaction.initialTransform.y + deltaY,
                }).transform;

                return {
                  x: snappedAnchor.x - interaction.initialTransform.x,
                  y: snappedAnchor.y - interaction.initialTransform.y,
                };
              })();
        const actualDeltaX = actualDelta.x;
        const actualDeltaY = actualDelta.y;

        if (actualDeltaX === 0 && actualDeltaY === 0) {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        selectedLayerIds.forEach((selectedLayerId) => {
          const targetLayer = snapshot.layersById[selectedLayerId];
          if (!isMovableLayer(targetLayer)) {
            return;
          }

          translateLayerSpatialData(targetLayer, actualDeltaX, actualDeltaY);
        });

        draftDocument.view.interaction = { mode: 'idle' };
        return true;
      });
      return;
    }

    if (interaction.mode === 'moveSelection') {
      const deltaX = interaction.current.x - interaction.origin.x;
      const deltaY = interaction.current.y - interaction.origin.y;

      if (deltaX === 0 && deltaY === 0) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, 'Move Selection', (snapshot, draftDocument) => {
        if (snapshot.selection.mode === 'none' || !snapshot.selection.bounds) {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        snapshot.selection = translateSelection(
          snapshot.selection,
          snapshot.canvasWidth,
          snapshot.canvasHeight,
          deltaX,
          deltaY,
        );
        draftDocument.view.interaction = { mode: 'idle' };
        return true;
      });
      return;
    }

    if (interaction.mode === 'resizeLayer') {
      const deltaX = interaction.current.x - interaction.origin.x;
      const deltaY = interaction.current.y - interaction.origin.y;

      if (deltaX === 0 && deltaY === 0) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, 'Transform Layer', (snapshot, draftDocument) => {
        const layer = snapshot.layersById[interaction.layerId];
        if (!layer || layer.kind === 'group' || layer.kind === 'adjustment') {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        if (interaction.selectionBounds && interaction.selectionTransforms) {
          const selectedLayerIds = Object.keys(interaction.selectionTransforms);
          const initialSelectionTransform = {
            ...interaction.selectionBounds,
            rotation: 0,
          };
          const resizedSelectionTransform = resizeLayerTransformWithFlip(
            initialSelectionTransform,
            interaction.handle,
            deltaX,
            deltaY,
          );
          const snappedSelectionTransform = resolveSnappedResizeGroupTransform(
            snapshot,
            selectedLayerIds,
            resizedSelectionTransform,
            interaction.handle,
            initialSelectionTransform,
          ).transform;

          selectedLayerIds.forEach((selectedLayerId) => {
            const targetLayer = snapshot.layersById[selectedLayerId];
            const initialSelectionTransform = interaction.selectionTransforms?.[selectedLayerId];
            if (!targetLayer || !initialSelectionTransform || targetLayer.kind === 'group' || targetLayer.kind === 'adjustment') {
              return;
            }

            targetLayer.transform = scaleTransformWithinBoundsWithFlip(
              interaction.selectionBounds as SelectionBounds,
              snappedSelectionTransform,
              initialSelectionTransform,
            );
          });

          draftDocument.view.interaction = { mode: 'idle' };
          return true;
        }

        const resizedTransform = resizeLayerTransformWithFlip(interaction.initialTransform, interaction.handle, deltaX, deltaY);
        layer.transform = resolveSnappedResizeTransform(
          snapshot,
          layer.id,
          resizedTransform,
          interaction.handle,
          interaction.initialTransform,
        ).transform;
        draftDocument.view.interaction = { mode: 'idle' };
        return true;
      });
      return;
    }

    if (interaction.mode === 'paint') {
      if (interaction.stroke.points.length < 1) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, interaction.stroke.mode === 'erase' ? 'Erase Stroke' : 'Brush Stroke', (snapshot, draftDocument) => {
        const layer = snapshot.layersById[interaction.layerId];
        if (!layer) {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        if (interaction.target === 'layer') {
          if (layer.kind !== 'raster') {
            draftDocument.view.interaction = { mode: 'idle' };
            return false;
          }

          layer.strokes = [...layer.strokes, interaction.stroke];
        } else {
          const nextMask = layer.mask ?? createDefaultMask();
          layer.mask = {
            ...nextMask,
            enabled: true,
            strokes: [...nextMask.strokes, interaction.stroke],
          };
        }

        draftDocument.view.interaction = { mode: 'idle' };
        draftDocument.view.activeLayerId = layer.id;
        return true;
      });
      return;
    }

    if (interaction.mode === 'retouch') {
      if (interaction.stroke.points.length < 1) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, `Retouch ${interaction.stroke.tool}`, (snapshot, draftDocument) => {
        const layer = snapshot.layersById[interaction.layerId];
        if (!layer || layer.kind !== 'raster') {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        layer.retouches = [...layer.retouches, interaction.stroke];
        draftDocument.view.interaction = { mode: 'idle' };
        draftDocument.view.activeLayerId = layer.id;
        return true;
      });
      return;
    }

    if (interaction.mode === 'gradient') {
      const bounds = normalizeBounds(interaction.origin, interaction.current);
      if (bounds.width === 0 && bounds.height === 0) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, 'Gradient Fill', (snapshot, draftDocument) => {
        const layer = snapshot.layersById[interaction.layerId];
        if (!layer || layer.kind !== 'raster') {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        layer.gradients = [
          ...layer.gradients,
          {
            id: createId('gradient'),
            type: 'linear',
            start: interaction.origin,
            end: interaction.current,
            clipBounds: snapshot.selection.bounds ? { ...snapshot.selection.bounds } : null,
            stops: [
              this.state.toolPresets.gradientReverse
                ? { offset: 0, color: this.state.secondaryColor, opacity: 1 }
                : { offset: 0, color: this.state.primaryColor, opacity: 1 },
              this.state.toolPresets.gradientReverse
                ? { offset: 1, color: this.state.primaryColor, opacity: 1 }
                : { offset: 1, color: this.state.secondaryColor, opacity: 1 },
            ],
          },
        ];
        draftDocument.view.interaction = { mode: 'idle' };
        draftDocument.view.activeLayerId = layer.id;
        return true;
      });
      return;
    }

    if (interaction.mode === 'drawShape') {
      const bounds = normalizeBounds(interaction.origin, interaction.current);
      if (bounds.width === 0 && bounds.height === 0) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, 'Add Shape Layer', (snapshot, draftDocument) => {
        const layer = buildLayer(snapshot, 'shape', this.state.primaryColor, this.state.secondaryColor, this.state.toolPresets);
        if (layer.kind !== 'shape') {
          draftDocument.view.interaction = { mode: 'idle' };
          return false;
        }

        layer.shape = interaction.primitive;
        layer.transform = {
          x: bounds.x,
          y: bounds.y,
          width: Math.max(1, bounds.width),
          height: Math.max(1, bounds.height),
          rotation: 0,
        };
        layer.strokeWidth = interaction.primitive === 'line' ? 4 : 0;

        snapshot.layersById[layer.id] = layer;
        snapshot.rootLayerIds.push(layer.id);
        draftDocument.view.activeLayerId = layer.id;
        draftDocument.view.selectedLayerIds = [layer.id];
        draftDocument.view.interaction = { mode: 'idle' };
        return true;
      });
      return;
    }

    if (interaction.mode === 'marquee') {
      const bounds = normalizeBounds(interaction.origin, interaction.current);
      if (bounds.width === 0 && bounds.height === 0) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, 'Create Selection', (snapshot, draftDocument) => {
        snapshot.selection = createSelectionStateFromRegion(
          snapshot.canvasWidth,
          snapshot.canvasHeight,
          snapshot.selection,
          createSelectionRegionFromBounds(
            createId('selection'),
            clampSelectionBounds(snapshot, bounds),
          ),
          draftDocument.view.selectionCombineMode,
        );
        draftDocument.view.interaction = { mode: 'idle' };
        return true;
      });
      return;
    }

    if (interaction.mode === 'lasso') {
      const polygonPoints = simplifyPolygonPoints(interaction.points);
      const bounds = getBoundsFromPoints(polygonPoints);
      if (!bounds || polygonPoints.length < 3) {
        this.clearInteraction(documentId);
        return;
      }

      this.commitDocumentChange(documentId, 'Create Freeform Selection', (snapshot, draftDocument) => {
        snapshot.selection = createSelectionStateFromRegion(
          snapshot.canvasWidth,
          snapshot.canvasHeight,
          snapshot.selection,
          createSelectionRegionFromPolygon(
            createId('selection'),
            polygonPoints.map((entry) => ({
              x: Math.max(0, Math.min(snapshot.canvasWidth, Math.round(entry.x))),
              y: Math.max(0, Math.min(snapshot.canvasHeight, Math.round(entry.y))),
            })),
          ),
          draftDocument.view.selectionCombineMode,
        );

        draftDocument.view.interaction = { mode: 'idle' };
        return true;
      });
      return;
    }

    if (interaction.mode === 'layerMarquee') {
      const bounds = clampSelectionBounds(getActiveSnapshot(document), normalizeBounds(interaction.origin, interaction.current));

      this.mutateDocumentState(documentId, 'select-layers-in-canvas', (draftDocument) => {
        const snapshot = getActiveSnapshot(draftDocument);
        const matchedLayerIds =
          bounds.width > 0 || bounds.height > 0
            ? collectLayersInBounds(snapshot, bounds)
            : [];

        if (interaction.selectionMode === 'replace' && matchedLayerIds.length === 0) {
          draftDocument.view.selectedLayerIds = [];
          draftDocument.view.activeLayerId = null;
          draftDocument.view.interaction = { mode: 'idle' };
          return true;
        }

        let nextSelectedLayerIds = draftDocument.view.selectedLayerIds;
        if (interaction.selectionMode === 'replace') {
          nextSelectedLayerIds = matchedLayerIds;
        } else if (interaction.selectionMode === 'add') {
          nextSelectedLayerIds = uniqueLayerIds([...draftDocument.view.selectedLayerIds, ...matchedLayerIds]);
        } else {
          const matchedIds = new Set(matchedLayerIds);
          nextSelectedLayerIds = uniqueLayerIds(
            draftDocument.view.selectedLayerIds.filter((layerId) => !matchedIds.has(layerId)).concat(
              matchedLayerIds.filter((layerId) => !draftDocument.view.selectedLayerIds.includes(layerId)),
            ),
          );
        }

        draftDocument.view.selectedLayerIds = nextSelectedLayerIds;
        draftDocument.view.activeLayerId = nextSelectedLayerIds.at(-1) ?? null;
        draftDocument.view.interaction = { mode: 'idle' };
        return true;
      });
      return;
    }

    if (interaction.mode === 'crop') {
      const bounds = normalizeBounds(interaction.origin, interaction.current);
      if (bounds.width === 0 && bounds.height === 0) {
        this.clearInteraction(documentId);
        return;
      }

      this.mutateState('preview-crop', (draft) => {
        const draftDocument = draft.documentsById[documentId];
        if (!draftDocument) {
          return;
        }

        const snapshot = getActiveSnapshot(draftDocument);
        draftDocument.view.pendingCropBounds = clampSelectionBounds(snapshot, bounds);
        draftDocument.view.interaction = { mode: 'idle' };
      });
      return;
    }

    if (interaction.mode === 'pan') {
      const deltaX = interaction.current.x - interaction.origin.x;
      const deltaY = interaction.current.y - interaction.origin.y;

      this.mutateState('commit-pan', (draft) => {
        const draftDocument = draft.documentsById[documentId];
        if (!draftDocument) {
          return;
        }

        draftDocument.view.panX = interaction.initialPanX + deltaX;
        draftDocument.view.panY = interaction.initialPanY + deltaY;
        draftDocument.view.interaction = { mode: 'idle' };
      });
    }
  }

  cropToSelection(documentId: string) {
    this.mutateState('preview-crop-selection', (draft) => {
      const draftDocument = draft.documentsById[documentId];
      if (!draftDocument) {
        return;
      }

      const snapshot = getActiveSnapshot(draftDocument);
      if (snapshot.selection.mode !== 'bounds' || !snapshot.selection.bounds) {
        return;
      }

      draftDocument.view.pendingCropBounds = clampSelectionBounds(snapshot, snapshot.selection.bounds);
      draftDocument.view.interaction = { mode: 'idle' };
    });
  }

  commitPendingCrop(documentId: string) {
    this.commitDocumentChange(documentId, 'Crop Document', (snapshot, draftDocument) => {
      const pendingCropBounds = draftDocument.view.pendingCropBounds;
      if (!pendingCropBounds) {
        return false;
      }

      const changed = applyCropToSnapshot(snapshot, pendingCropBounds);
      draftDocument.view.pendingCropBounds = null;
      draftDocument.view.interaction = { mode: 'idle' };
      return changed;
    });
  }

  commitPreparedCrop(
    documentId: string,
    bounds: SelectionBounds,
    preparedRasterLayers: PreparedRasterCrop[],
    removedLayerIds: string[] = [],
  ) {
    this.commitDocumentChange(documentId, 'Crop Document', (snapshot, draftDocument) => {
      const changed = applyCropToSnapshot(snapshot, bounds);
      if (!changed) {
        return false;
      }

      removedLayerIds.forEach((layerId) => {
        const layer = snapshot.layersById[layerId];
        if (!layer || layer.locked || layer.name === 'Background') {
          return;
        }

        deleteLayerSubtree(snapshot, layerId);
      });

      preparedRasterLayers.forEach((preparedLayer) => {
        const layer = snapshot.layersById[preparedLayer.layerId];
        if (!layer || layer.kind !== 'raster' || layer.locked) {
          return;
        }

        layer.imageDataUrl = preparedLayer.imageDataUrl;
        layer.fill = 'rgba(0,0,0,0)';
        layer.strokes = [];
        layer.gradients = [];
        layer.retouches = [];
        layer.transform = preparedLayer.transform;
      });

      flattenLayerIds(snapshot).forEach((layerId) => {
        const layer = snapshot.layersById[layerId];
        if (!layer || layer.locked || layer.name === 'Background' || layer.kind === 'group' || layer.kind === 'adjustment') {
          return;
        }

        const intersectsCanvas =
          layer.transform.x < snapshot.canvasWidth &&
          layer.transform.y < snapshot.canvasHeight &&
          layer.transform.x + layer.transform.width > 0 &&
          layer.transform.y + layer.transform.height > 0;

        if (!intersectsCanvas) {
          deleteLayerSubtree(snapshot, layerId);
        }
      });

      draftDocument.view.pendingCropBounds = null;
      draftDocument.view.interaction = { mode: 'idle' };
      this.ensureActiveLayer(draftDocument);
      return true;
    });
  }

  cancelPendingCrop(documentId: string) {
    this.mutateState('cancel-crop-preview', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.pendingCropBounds = null;
      document.view.interaction = { mode: 'idle' };
    });
  }

  toggleLayerVisibility(documentId: string, layerId: string) {
    this.commitDocumentChange(documentId, 'Toggle Layer Visibility', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer) {
        return false;
      }

      layer.visible = !layer.visible;
      return true;
    });
  }

  toggleLayerLock(documentId: string, layerId: string) {
    this.commitDocumentChange(documentId, 'Toggle Layer Lock', (snapshot) => {
      const layer = snapshot.layersById[layerId];
      if (!layer) {
        return false;
      }

      layer.locked = !layer.locked;
      return true;
    });
  }

  reorderLayers(documentId: string, fromIndex: number, toIndex: number) {
    this.commitDocumentChange(documentId, 'Reorder Layers', (snapshot) => {
      const uiOrder = [...snapshot.rootLayerIds].reverse();
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= uiOrder.length ||
        toIndex >= uiOrder.length ||
        fromIndex === toIndex
      ) {
        return false;
      }

      const [moved] = uiOrder.splice(fromIndex, 1);
      uiOrder.splice(toIndex, 0, moved);
      snapshot.rootLayerIds = [...uiOrder].reverse();
      return true;
    });
  }

  moveLayerInTree(documentId: string, layerId: string, targetParentId: string | null, targetIndex: number) {
    this.commitDocumentChange(documentId, 'Move Layer In Tree', (snapshot, document) => {
      const layer = snapshot.layersById[layerId];
      if (!layer) {
        return false;
      }

      if (targetParentId && isDescendantGroup(snapshot, layerId, targetParentId)) {
        return false;
      }

      const sourceSiblings = getContainerChildren(snapshot, layer.parentId);
      const sourceIndex = sourceSiblings.indexOf(layerId);
      if (sourceIndex === -1) {
        return false;
      }

      const nextSourceSiblings = [...sourceSiblings];
      nextSourceSiblings.splice(sourceIndex, 1);
      setContainerChildren(snapshot, layer.parentId, nextSourceSiblings);

      const destinationSiblings = getContainerChildren(snapshot, targetParentId);
      const adjustedIndex =
        layer.parentId === targetParentId && sourceIndex < targetIndex
          ? targetIndex - 1
          : targetIndex;
      const boundedIndex = Math.max(0, Math.min(adjustedIndex, destinationSiblings.length));
      const nextDestinationSiblings = [...destinationSiblings];
      nextDestinationSiblings.splice(boundedIndex, 0, layerId);
      setContainerChildren(snapshot, targetParentId, nextDestinationSiblings);

      layer.parentId = targetParentId;
      if (layer.isClippingMask) {
        const nextClipTargetId = findClipTargetId(snapshot, layer.id);
        layer.clippedToLayerId = nextClipTargetId;
        layer.isClippingMask = Boolean(nextClipTargetId);
      }

      document.view.activeLayerId = layer.id;
      return true;
    });
  }

  addLayer(documentId: string, kind: LayerKind = 'raster') {
    this.commitDocumentChange(documentId, `Add ${kind === 'raster' ? 'Layer' : kind === 'group' ? 'Group' : 'Layer'}`, (snapshot, document) => {
      const layer = buildLayer(snapshot, kind, this.state.primaryColor, this.state.secondaryColor, this.state.toolPresets);
      snapshot.layersById[layer.id] = layer;
      snapshot.rootLayerIds.push(layer.id);
      document.view.activeLayerId = layer.id;
      return true;
    });
  }

  duplicateActiveLayer(documentId: string) {
    this.commitDocumentChange(documentId, 'Duplicate Layer', (snapshot, document) => {
      const targetId = document.view.activeLayerId;
      if (!targetId) {
        return false;
      }

      const targetLayer = snapshot.layersById[targetId];
      if (!targetLayer) {
        return false;
      }

      const parentId = targetLayer.parentId;
      const siblings = getContainerChildren(snapshot, parentId);
      const targetIndex = siblings.indexOf(targetId);
      if (targetIndex === -1) {
        return false;
      }

      const duplicatedRootId = cloneLayerSubtree(snapshot, targetId, parentId);
      if (!duplicatedRootId) {
        return false;
      }

      const nextSiblings = [...siblings];
      nextSiblings.splice(targetIndex + 1, 0, duplicatedRootId);
      setContainerChildren(snapshot, parentId, nextSiblings);
      document.view.activeLayerId = duplicatedRootId;
      document.view.selectedLayerIds = [duplicatedRootId];
      return true;
    });
  }

  groupActiveLayer(documentId: string) {
    this.commitDocumentChange(documentId, 'Group Layer', (snapshot, document) => {
      const topLevelSelection = filterTopLevelSelection(snapshot, document.view.selectedLayerIds)
        .filter((layerId) => Boolean(snapshot.layersById[layerId]));
      const targetIds =
        topLevelSelection.length > 1
          ? getContainerChildren(snapshot, snapshot.layersById[topLevelSelection[0]]?.parentId ?? null)
              .filter((layerId) => topLevelSelection.includes(layerId))
          : document.view.activeLayerId
            ? [document.view.activeLayerId]
            : [];

      if (targetIds.length === 0) {
        return false;
      }

      const targetLayers = targetIds
        .map((layerId) => snapshot.layersById[layerId])
        .filter((layer): layer is LayerNode => Boolean(layer));
      if (targetLayers.length !== targetIds.length) {
        return false;
      }
      if (targetLayers.some((layer) => layer.locked)) {
        return false;
      }
      if (targetLayers.length === 1 && targetLayers[0].kind === 'group') {
        return false;
      }

      const parentId = targetLayers[0].parentId;
      if (!targetLayers.every((layer) => layer.parentId === parentId)) {
        return false;
      }

      const group = buildLayer(snapshot, 'group', this.state.primaryColor, this.state.secondaryColor, this.state.toolPresets);
      if (group.kind !== 'group') {
        return false;
      }

      const siblings = getContainerChildren(snapshot, parentId);
      const orderedTargetIds = siblings.filter((layerId) => targetIds.includes(layerId));
      const targetIndex = siblings.indexOf(orderedTargetIds[0] ?? '');
      if (orderedTargetIds.length !== targetIds.length || targetIndex === -1) {
        return false;
      }

      const selectionBounds = getSelectionBounds(targetLayers.map((layer) => layer.transform));
      group.name = targetLayers.length > 1 ? `Group (${targetLayers.length})` : `${targetLayers[0].name} Group`;
      group.childIds = orderedTargetIds;
      group.parentId = parentId;
      group.transform = selectionBounds
        ? {
            ...group.transform,
            x: selectionBounds.x,
            y: selectionBounds.y,
            width: selectionBounds.width,
            height: selectionBounds.height,
            rotation: 0,
          }
        : { ...targetLayers[0].transform };

      orderedTargetIds.forEach((layerId) => {
        const targetLayer = snapshot.layersById[layerId];
        if (targetLayer) {
          targetLayer.parentId = group.id;
        }
      });
      snapshot.layersById[group.id] = group;

      const nextSiblings = siblings.filter((layerId) => !orderedTargetIds.includes(layerId));
      nextSiblings.splice(targetIndex, 0, group.id);
      setContainerChildren(snapshot, parentId, nextSiblings);

      document.view.activeLayerId = group.id;
      document.view.selectedLayerIds = [group.id];
      return true;
    });
  }

  ungroupActiveLayer(documentId: string) {
    this.commitDocumentChange(documentId, 'Ungroup Layer', (snapshot, document) => {
      const targetId = document.view.activeLayerId;
      if (!targetId) {
        return false;
      }

      const group = snapshot.layersById[targetId];
      if (!group || group.kind !== 'group') {
        return false;
      }

      const parentId = group.parentId;
      const siblings = getContainerChildren(snapshot, parentId);
      const groupIndex = siblings.indexOf(group.id);
      if (groupIndex === -1) {
        return false;
      }

      group.childIds.forEach((childId) => {
        const child = snapshot.layersById[childId];
        if (child) {
          child.parentId = parentId;
        }
      });

      const nextSiblings = [...siblings];
      nextSiblings.splice(groupIndex, 1, ...group.childIds);
      setContainerChildren(snapshot, parentId, nextSiblings);
      delete snapshot.layersById[group.id];
      document.view.activeLayerId = group.childIds.at(-1) ?? pickFallbackLayerId(snapshot);
      return true;
    });
  }

  toggleGroupExpanded(documentId: string, layerId: string) {
    this.mutateState('toggle-group-expanded', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      const snapshot = getActiveSnapshot(document);
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'group') {
        return;
      }

      layer.expanded = !layer.expanded;
    });
  }

  deleteLayer(documentId: string, layerId?: string) {
    this.commitDocumentChange(documentId, 'Delete Layer', (snapshot, document) => {
      const targetId = layerId ?? document.view.activeLayerId;
      if (!targetId) {
        return false;
      }

      const layer = snapshot.layersById[targetId];
      if (!layer || layer.locked) {
        return false;
      }

      deleteLayerSubtree(snapshot, targetId);
      document.view.activeLayerId = pickFallbackLayerId(snapshot);
      document.view.selectedLayerIds = document.view.activeLayerId ? [document.view.activeLayerId] : [];
      return true;
    });
  }

  deleteSelectedLayers(documentId: string) {
    this.commitDocumentChange(documentId, 'Delete Layers', (snapshot, document) => {
      const selectedLayerIds = filterTopLevelSelection(snapshot, document.view.selectedLayerIds);
      const deletableIds = selectedLayerIds.filter((layerId) => !snapshot.layersById[layerId]?.locked);
      if (deletableIds.length === 0) {
        return false;
      }

      deletableIds.forEach((layerId) => {
        deleteLayerSubtree(snapshot, layerId);
      });

      document.view.activeLayerId = pickFallbackLayerId(snapshot);
      document.view.selectedLayerIds = document.view.activeLayerId ? [document.view.activeLayerId] : [];
      return true;
    });
  }

  selectAll(documentId: string) {
    this.commitDocumentChange(documentId, 'Select All', (snapshot) => {
      snapshot.selection = {
        mode: 'bounds',
        bounds: {
          x: 0,
          y: 0,
          width: snapshot.canvasWidth,
          height: snapshot.canvasHeight,
        },
        polygonPoints: null,
        regions: [
          createSelectionRegionFromBounds(createId('selection'), {
            x: 0,
            y: 0,
            width: snapshot.canvasWidth,
            height: snapshot.canvasHeight,
          }),
        ],
        feather: 0,
        inverted: false,
      };
      return true;
    });
  }

  clearSelection(documentId: string) {
    this.commitDocumentChange(documentId, 'Clear Selection', (snapshot) => {
      if (snapshot.selection.mode === 'none') {
        return false;
      }

      snapshot.selection = {
        mode: 'none',
        bounds: null,
        polygonPoints: null,
        regions: null,
        feather: 0,
        inverted: false,
      };
      return true;
    });
  }

  invertSelection(documentId: string) {
    this.commitDocumentChange(documentId, 'Invert Selection', (snapshot) => {
      if (snapshot.selection.mode === 'none') {
        return false;
      }

      snapshot.selection = {
        ...snapshot.selection,
        inverted: !snapshot.selection.inverted,
      };
      return true;
    });
  }

  selectLayerBounds(documentId: string, layerId?: string) {
    this.commitDocumentChange(documentId, 'Select Layer Bounds', (snapshot, document) => {
      const targetId = layerId ?? document.view.activeLayerId;
      if (!targetId) {
        return false;
      }

      const layer = snapshot.layersById[targetId];
      if (!layer) {
        return false;
      }

      snapshot.selection = {
        mode: 'bounds',
        bounds: clampSelectionBounds(snapshot, layer.transform),
        polygonPoints: null,
        regions: [
          createSelectionRegionFromBounds(createId('selection'), clampSelectionBounds(snapshot, layer.transform)),
        ],
        feather: layer.mask?.feather ?? 0,
        inverted: false,
      };
      return true;
    });
  }

  setSelectionFeather(documentId: string, feather: number) {
    this.commitDocumentChange(documentId, 'Selection Feather', (snapshot) => {
      if (snapshot.selection.mode === 'none') {
        return false;
      }

      snapshot.selection = {
        ...snapshot.selection,
        feather: Math.max(0, Math.min(250, feather)),
      };
      return true;
    });
  }

  setSelectionCombineMode(documentId: string, mode: 'replace' | 'add' | 'subtract' | 'intersect') {
    this.mutateSessionState('selection-combine-mode', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.selectionCombineMode = mode;
    });
  }

  toggleQuickMask(documentId: string) {
    this.mutateSessionState('toggle-quick-mask', (draft) => {
      const document = draft.documentsById[documentId];
      if (!document) {
        return;
      }

      document.view.quickMaskEnabled = !document.view.quickMaskEnabled;
    });
  }

  expandSelection(documentId: string, amount: number) {
    this.commitDocumentChange(documentId, amount >= 0 ? 'Expand Selection' : 'Contract Selection', (snapshot) => {
      if (snapshot.selection.mode !== 'bounds' || !snapshot.selection.bounds) {
        return false;
      }

      const nextAmount = Math.max(-512, Math.min(512, amount));
      const nextBounds = clampSelectionBounds(snapshot, {
        x: snapshot.selection.bounds.x - nextAmount,
        y: snapshot.selection.bounds.y - nextAmount,
        width: snapshot.selection.bounds.width + nextAmount * 2,
        height: snapshot.selection.bounds.height + nextAmount * 2,
      });

      if (nextBounds.width < 1 || nextBounds.height < 1) {
        snapshot.selection = {
          mode: 'none',
          bounds: null,
          polygonPoints: null,
          regions: null,
          feather: snapshot.selection.feather,
          inverted: false,
        };
        return true;
      }

      snapshot.selection = {
        ...snapshot.selection,
        mode: 'bounds',
        bounds: nextBounds,
        polygonPoints: null,
        regions: [
          createSelectionRegionFromBounds(createId('selection'), nextBounds),
        ],
      };
      return true;
    });
  }

  contractSelection(documentId: string, amount: number) {
    this.expandSelection(documentId, -Math.abs(amount));
  }

  createMaskFromSelection(documentId: string) {
    this.commitDocumentChange(documentId, 'Mask From Selection', (snapshot, document) => {
      const targetId = document.view.activeLayerId;
      if (!targetId || snapshot.selection.mode === 'none' || !snapshot.selection.bounds) {
        return false;
      }

      const layer = snapshot.layersById[targetId];
      if (!layer || layer.kind === 'group') {
        return false;
      }

      const nextMask = layer.mask ?? createDefaultMask();
      layer.mask = {
        ...nextMask,
        enabled: true,
        selectionBounds: clampSelectionBounds(snapshot, snapshot.selection.bounds),
      };
      document.view.activeEditTarget = 'mask';
      return true;
    });
  }

  selectFromActiveMask(documentId: string) {
    this.commitDocumentChange(documentId, 'Selection From Mask', (snapshot, document) => {
      const targetId = document.view.activeLayerId;
      if (!targetId) {
        return false;
      }

      const layer = snapshot.layersById[targetId];
      if (!layer || layer.kind === 'group' || !layer.mask) {
        return false;
      }

      const maskCanvas = renderMaskToCanvas(
        layer.mask,
        layer.transform,
        snapshot.canvasWidth,
        snapshot.canvasHeight,
        { fillFullCanvas: layer.name === 'Background' },
      );
      const maskBounds = readBoundsFromMask(maskCanvas);
      if (!maskBounds) {
        snapshot.selection = {
          mode: 'none',
          bounds: null,
          polygonPoints: null,
          regions: null,
          feather: 0,
          inverted: false,
        };
        return true;
      }

      const polygon = traceSelectionPolygonFromMask(maskCanvas);
      const region = polygon && polygon.length >= 3
        ? createSelectionRegionFromPolygon(createId('selection'), polygon)
        : createSelectionRegionFromBounds(createId('selection'), maskBounds);

      snapshot.selection = {
        mode: region.kind === 'polygon' ? 'polygon' : 'bounds',
        bounds: maskBounds,
        polygonPoints: region.kind === 'polygon' ? region.points ?? null : null,
        regions: [region],
        feather: layer.mask.feather,
        inverted: false,
      };
      return true;
    });
  }

  togglePanel(panelId: string) {
    this.mutateSessionState('toggle-panel', (draft) => {
      const panel = draft.panels[panelId];
      if (!panel) {
        return;
      }

      panel.isOpen = !panel.isOpen;
    });
  }

  applyPanelLayout(panels: Record<string, PanelState>) {
    this.mutateSessionState('panel-layout', (draft) => {
      draft.panels = structuredClone(panels);
    });
  }

  applySelectionRegion(documentId: string, region: SelectionRegion, historyName = 'Create Selection') {
    this.commitDocumentChange(documentId, historyName, (snapshot, document) => {
      snapshot.selection = createSelectionStateFromRegion(
        snapshot.canvasWidth,
        snapshot.canvasHeight,
        snapshot.selection,
        region,
        document.view.selectionCombineMode,
      );
      document.view.interaction = { mode: 'idle' };
      return true;
    });
  }

  replaceRasterLayerImageData(documentId: string, layerId: string, imageDataUrl: string, historyName = 'Update Raster Layer') {
    this.commitDocumentChange(documentId, historyName, (snapshot, document) => {
      const layer = snapshot.layersById[layerId];
      if (!layer || layer.kind !== 'raster' || layer.locked) {
        return false;
      }

      const alreadySelected = document.view.activeLayerId === layer.id &&
        document.view.selectedLayerIds.length === 1 &&
        document.view.selectedLayerIds[0] === layer.id;
      const alreadyFlattened =
        layer.imageDataUrl === imageDataUrl &&
        layer.fill === 'rgba(0,0,0,0)' &&
        layer.strokes.length === 0 &&
        layer.gradients.length === 0 &&
        layer.retouches.length === 0;

      if (alreadyFlattened && alreadySelected) {
        return false;
      }

      layer.imageDataUrl = imageDataUrl;
      layer.fill = 'rgba(0,0,0,0)';
      layer.strokes = [];
      layer.gradients = [];
      layer.retouches = [];
      document.view.activeLayerId = layer.id;
      document.view.selectedLayerIds = [layer.id];
      return true;
    });
  }

  setHistoryIndex(documentId: string, index: number) {
    this.mutateDocumentState(documentId, 'history-index', (document, previousDocument) => {
      document.activeRevisionIndex = clampHistoryIndex(previousDocument, index);
      syncDirtyState(document);
      document.view.pendingCropBounds = null;
      this.ensureActiveLayer(document);
      return true;
    });
  }

  undo(documentId: string) {
    this.mutateDocumentState(documentId, 'undo', (document, previousDocument) => {
      if (previousDocument.activeRevisionIndex === 0) {
        return false;
      }

      document.activeRevisionIndex = previousDocument.activeRevisionIndex - 1;
      syncDirtyState(document);
      document.view.pendingCropBounds = null;
      this.ensureActiveLayer(document);
      return true;
    });
  }

  redo(documentId: string) {
    this.mutateDocumentState(documentId, 'redo', (document, previousDocument) => {
      if (previousDocument.activeRevisionIndex >= previousDocument.revisions.length - 1) {
        return false;
      }

      document.activeRevisionIndex = previousDocument.activeRevisionIndex + 1;
      syncDirtyState(document);
      document.view.pendingCropBounds = null;
      this.ensureActiveLayer(document);
      return true;
    });
  }
}
