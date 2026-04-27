import { getActiveSnapshot } from './history';
import { translateLayerSpatialData } from './layerMovement';
import { buildRendererScene } from './renderer';
import { createSelectionRegionFromBounds, translateSelection } from './selection';
import {
  resolveSnappedMoveBounds,
  resolveSnappedMoveTransform,
  resolveSnappedResizeGroupTransform,
  resolveSnappedResizeTransform,
  type SnapGuideLine,
} from './snapping';
import { getTransformBounds, resizeLayerTransformWithFlip, scaleTransformWithinBoundsWithFlip } from './transform';
import type {
  BlendMode,
  BrushPresetId,
  DocumentSnapshot,
  EditorCoreState,
  LayerKind,
  LayerTransform,
  PanelState,
  SelectionBounds,
  SelectionRegion,
  ShapePrimitive,
  TextMode,
  ToolId,
} from './types';

export interface ViewHistoryItem {
  id: string;
  name: string;
  timestamp: number;
}

export interface ViewLayer {
  id: string;
  parentId: string | null;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
  isFloatingSelection?: boolean;
  floatingSelectionSourceLayerId?: string | null;
  isClippingMask?: boolean;
  clippedToLayerId?: string | null;
  expanded?: boolean;
  type: 'image' | 'text' | 'shape' | 'group';
  kind: LayerKind;
  depth: number;
  transform: LayerTransform;
  previewColor?: string;
  imageDataUrl?: string;
  strokes?: Array<{
    id: string;
    mode: 'paint' | 'erase';
    color: string;
    size: number;
    hardness: number;
    opacity: number;
    points: Array<{ x: number; y: number; pressure: number }>;
    spacing?: number;
    smoothing?: number;
    dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
  }>;
  gradients?: Array<{
    id: string;
    type: 'linear';
    start: { x: number; y: number };
    end: { x: number; y: number };
    clipBounds?: { x: number; y: number; width: number; height: number } | null;
    stops: Array<{ offset: number; color: string; opacity: number }>;
  }>;
  retouches?: Array<{
    id: string;
    tool: 'clone' | 'healing' | 'blur' | 'dodge' | 'historyBrush';
    size: number;
    opacity: number;
    sourcePoint?: { x: number; y: number } | null;
    points: Array<{ x: number; y: number; pressure: number }>;
  }>;
  textContent?: string;
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  textMode?: TextMode;
  tracking?: number;
  leading?: number;
  shapePrimitive?: ShapePrimitive;
  strokeWidth?: number;
  booleanOperation?: 'add' | 'subtract' | 'intersect' | 'exclude';
  path?: {
    id: string;
    closed: boolean;
    points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
  };
  effects?: {
    dropShadow?: {
      enabled: boolean;
      color: string;
      opacity: number;
      blur: number;
      offsetX: number;
      offsetY: number;
    };
    stroke?: {
      enabled: boolean;
      color: string;
      size: number;
    };
  };
  mask?: {
    enabled: boolean;
    linked: boolean;
    density: number;
    feather: number;
    selectionBounds?: { x: number; y: number; width: number; height: number } | null;
    strokes: Array<{
      id: string;
      mode: 'paint' | 'erase';
      color: string;
      size: number;
      hardness: number;
      opacity: number;
      points: Array<{ x: number; y: number; pressure: number }>;
      spacing?: number;
      smoothing?: number;
      dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
    }>;
  };
  vectorMask?: {
    enabled: boolean;
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    };
  } | null;
  adjustment?: 'levels' | 'curves' | 'hue-saturation' | 'vibrance';
  adjustmentStrength?: number;
  adjustmentSettings?: {
    brightness: number;
    contrast: number;
    saturation: number;
    hue: number;
    vibrance: number;
    levels: {
      inputBlack: number;
      gamma: number;
      inputWhite: number;
    };
    lutPreset: 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange';
  };
  children?: string[];
}

export interface ViewDocument {
  id: string;
  name: string;
  width: number;
  height: number;
  resolution: number;
  zoom: number;
  panX: number;
  panY: number;
  activeEditTarget: 'layer' | 'mask';
  selectionCombineMode: 'replace' | 'add' | 'subtract' | 'intersect';
  quickMaskEnabled: boolean;
  interactionMode: 'idle' | 'moveLayer' | 'moveSelection' | 'resizeLayer' | 'marquee' | 'lasso' | 'layerMarquee' | 'crop' | 'pan' | 'paint' | 'retouch' | 'gradient' | 'drawShape';
  selection: {
    mode: 'none' | 'bounds' | 'polygon';
    bounds: { x: number; y: number; width: number; height: number } | null;
    polygonPoints?: Array<{ x: number; y: number }> | null;
    regions?: SelectionRegion[] | null;
    feather: number;
    inverted: boolean;
  };
  cropPreview: { x: number; y: number; width: number; height: number } | null;
  layerMarqueePreview: { x: number; y: number; width: number; height: number } | null;
  cloneSourcePoint: { x: number; y: number } | null;
  pendingPath: {
    id: string;
    closed: boolean;
    points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
  } | null;
  interactionPreview: {
    paintStroke: {
      mode: 'paint' | 'erase';
      color: string;
      size: number;
      hardness: number;
      opacity: number;
      points: Array<{ x: number; y: number; pressure: number }>;
      dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
      target: 'layer' | 'mask';
    } | null;
    retouchStroke: {
      tool: 'clone' | 'healing' | 'blur' | 'dodge' | 'historyBrush';
      size: number;
      points: Array<{ x: number; y: number; pressure: number }>;
      sourcePoint?: { x: number; y: number } | null;
    } | null;
    lassoPoints: Array<{ x: number; y: number }> | null;
  };
  compositeVersion: string;
  guides: SnapGuideLine[];
  scene: {
    width: number;
    height: number;
    effects: {
      brightness: number;
      contrast: number;
      saturation: number;
      hueRotate: number;
      vibrance: number;
    };
    layers: Array<{
      id: string;
      name: string;
      kind: LayerKind;
      visible: boolean;
      opacity: number;
      blendMode: string;
      isFloatingSelection?: boolean;
      floatingSelectionSourceLayerId?: string | null;
      depth: number;
      parentId: string | null;
      isClippingMask?: boolean;
      clippedToLayerId?: string | null;
      transform: LayerTransform;
      fill?: string;
      stroke?: string;
      shape?: ShapePrimitive;
      strokeWidth?: number;
      booleanOperation?: 'add' | 'subtract' | 'intersect' | 'exclude';
      path?: {
        id: string;
        closed: boolean;
        points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
      };
      imageDataUrl?: string;
      gradients?: Array<{
        id: string;
        type: 'linear';
        start: { x: number; y: number };
        end: { x: number; y: number };
        clipBounds?: { x: number; y: number; width: number; height: number } | null;
        stops: Array<{ offset: number; color: string; opacity: number }>;
      }>;
      strokes?: Array<{
        id: string;
        mode: 'paint' | 'erase';
        color: string;
        size: number;
        hardness: number;
        opacity: number;
        points: Array<{ x: number; y: number; pressure: number }>;
        spacing?: number;
        smoothing?: number;
        dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
      }>;
      retouches?: Array<{
        id: string;
        tool: 'clone' | 'healing' | 'blur' | 'dodge' | 'historyBrush';
        size: number;
        opacity: number;
        sourcePoint?: { x: number; y: number } | null;
        points: Array<{ x: number; y: number; pressure: number }>;
      }>;
      text?: string;
      fontFamily?: string;
      fontSize?: number;
      textColor?: string;
      textAlign?: 'left' | 'center' | 'right';
      textMode?: TextMode;
      tracking?: number;
      leading?: number;
      effects?: {
        dropShadow?: {
          enabled: boolean;
          color: string;
          opacity: number;
          blur: number;
          offsetX: number;
          offsetY: number;
        };
        stroke?: {
          enabled: boolean;
          color: string;
          size: number;
        };
      };
      mask?: {
        enabled: boolean;
        linked: boolean;
        density: number;
        feather: number;
        selectionBounds?: { x: number; y: number; width: number; height: number } | null;
        strokes: Array<{
          id: string;
          mode: 'paint' | 'erase';
          color: string;
          size: number;
          hardness: number;
          opacity: number;
          points: Array<{ x: number; y: number; pressure: number }>;
          spacing?: number;
          smoothing?: number;
          dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
        }>;
      };
      vectorMask?: {
        enabled: boolean;
        path: {
          id: string;
          closed: boolean;
          points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
        };
      } | null;
      adjustment?: 'levels' | 'curves' | 'hue-saturation' | 'vibrance';
      strength?: number;
      settings?: {
        brightness: number;
        contrast: number;
        saturation: number;
        hue: number;
        vibrance: number;
        levels: {
          inputBlack: number;
          gamma: number;
          inputWhite: number;
        };
        lutPreset: 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange';
      };
      buffer: {
        format: 'rgba8';
        layout: 'tiled';
        tileWidth: number;
        tileHeight: number;
        tilesX: number;
        tilesY: number;
        allocatedTiles: number;
        dirtyTiles: number;
        largeDocumentMode: boolean;
      };
    }>;
  };
  layers: ViewLayer[];
  activeLayerId: string | null;
  selectedLayerIds: string[];
  history: ViewHistoryItem[];
  activeHistoryIndex: number;
  dirty: boolean;
}

export interface EditorViewState {
  activeTool: ToolId;
  primaryColor: string;
  secondaryColor: string;
  brush: {
    presetId: BrushPresetId;
    size: number;
    hardness: number;
    opacity: number;
    flow: number;
    spacing: number;
    smoothing: number;
  };
  toolPresets: {
    textMode: TextMode;
    shapePrimitive: ShapePrimitive;
    magicWandTolerance: number;
    gradientReverse: boolean;
    backgroundRemovalTolerance: number;
  };
  documents: ViewDocument[];
  activeDocumentId: string | null;
  panels: Record<string, PanelState>;
  canUndo: boolean;
  canRedo: boolean;
}

const mapLayerType = (kind: LayerKind): ViewLayer['type'] => {
  switch (kind) {
    case 'text':
      return 'text';
    case 'shape':
      return 'shape';
    case 'group':
      return 'group';
    default:
      return 'image';
  }
};

const buildLayerList = (
  snapshot: DocumentSnapshot,
  layerIds: string[],
  depth = 0,
): ViewLayer[] =>
  [...layerIds].reverse().flatMap((layerId) => {
    const layer = snapshot.layersById[layerId];
    if (!layer) {
      return [];
    }

    const mappedLayer: ViewLayer = {
      id: layer.id,
      parentId: layer.parentId,
      name: layer.name,
      visible: layer.visible,
      locked: layer.locked,
      opacity: layer.opacity,
      blendMode: layer.blendMode,
      isFloatingSelection: layer.isFloatingSelection,
      floatingSelectionSourceLayerId: layer.floatingSelectionSourceLayerId,
      isClippingMask: layer.isClippingMask,
      clippedToLayerId: layer.clippedToLayerId,
      expanded: layer.kind === 'group' ? layer.expanded : undefined,
      type: mapLayerType(layer.kind),
      kind: layer.kind,
      depth,
      transform: layer.transform,
      previewColor:
        layer.kind === 'raster'
          ? layer.fill
          : layer.kind === 'shape'
            ? layer.fill
            : layer.kind === 'adjustment'
              ? layer.accentColor
              : layer.kind === 'smartObject'
                ? layer.fill
                : undefined,
      imageDataUrl: layer.kind === 'raster' ? layer.imageDataUrl : undefined,
      strokes: layer.kind === 'raster' ? layer.strokes : undefined,
      gradients: layer.kind === 'raster' ? layer.gradients : undefined,
      retouches: layer.kind === 'raster' ? layer.retouches : undefined,
      textContent: layer.kind === 'text' ? layer.text : undefined,
      fontFamily: layer.kind === 'text' ? layer.fontFamily : undefined,
      fontSize: layer.kind === 'text' ? layer.fontSize : undefined,
      textColor: layer.kind === 'text' ? layer.color : undefined,
      textAlign: layer.kind === 'text' ? layer.align : undefined,
      textMode: layer.kind === 'text' ? layer.mode : undefined,
      tracking: layer.kind === 'text' ? layer.tracking : undefined,
      leading: layer.kind === 'text' ? layer.leading : undefined,
      shapePrimitive: layer.kind === 'shape' ? layer.shape : undefined,
      strokeWidth: layer.kind === 'shape' ? layer.strokeWidth : undefined,
      booleanOperation: layer.kind === 'shape' ? (layer.booleanOperation ?? 'add') : undefined,
      path: layer.kind === 'shape' ? layer.path : undefined,
      effects: layer.effects ? structuredClone(layer.effects) : undefined,
      mask: layer.mask
        ? {
            ...layer.mask,
            selectionBounds: layer.mask.selectionBounds ?? null,
            strokes: [...layer.mask.strokes],
          }
        : undefined,
      vectorMask: layer.vectorMask ? structuredClone(layer.vectorMask) : null,
      adjustment: layer.kind === 'adjustment' ? layer.adjustment : undefined,
      adjustmentStrength: layer.kind === 'adjustment' ? layer.strength : undefined,
      adjustmentSettings: layer.kind === 'adjustment' ? layer.settings : undefined,
      children: layer.kind === 'group' ? [...layer.childIds] : undefined,
    };

    if (layer.kind === 'group') {
      if (!layer.expanded) {
        return [mappedLayer];
      }

      return [mappedLayer, ...buildLayerList(snapshot, layer.childIds, depth + 1)];
    }

    return [mappedLayer];
  });

const normalizeBounds = (startX: number, startY: number, endX: number, endY: number): SelectionBounds => ({
  x: Math.min(startX, endX),
  y: Math.min(startY, endY),
  width: Math.abs(endX - startX),
  height: Math.abs(endY - startY),
});

const filterTopLevelSelection = (snapshot: DocumentSnapshot, selectedLayerIds: string[]) =>
  selectedLayerIds.filter((layerId) => {
    const layer = snapshot.layersById[layerId];
    return layer && !selectedLayerIds.includes(layer.parentId ?? '__root__');
  });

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

const applyInteractionToSnapshot = (snapshot: DocumentSnapshot, documentId: string, state: EditorCoreState) => {
  const document = state.documentsById[documentId];
  const interaction = document.view.interaction;
  const scene = buildRendererScene(snapshot);
  let guides: SnapGuideLine[] = [];
  let interactionPreview: ViewDocument['interactionPreview'] = {
    paintStroke: null,
    retouchStroke: null,
    lassoPoints: null,
  };

  if (interaction.mode === 'moveLayer') {
    const deltaX = interaction.current.x - interaction.origin.x;
    const deltaY = interaction.current.y - interaction.origin.y;
    const selectedLayerIds = document.view.selectedLayerIds.includes(interaction.layerId)
      ? filterTopLevelSelection(snapshot, document.view.selectedLayerIds)
      : [interaction.layerId];
    const anchorTarget = scene.layers.find((layer) => layer.id === interaction.layerId && layer.kind !== 'group');

    if (anchorTarget) {
      const initialSelectionBounds =
        selectedLayerIds.length > 1
          ? getSelectionBounds(
              selectedLayerIds
                .map((selectedLayerId) => scene.layers.find((layer) => layer.id === selectedLayerId)?.transform ?? null)
                .filter((transform): transform is LayerTransform => Boolean(transform)),
            )
          : null;
      const snappedMove =
        initialSelectionBounds
          ? (() => {
              const snapResult = resolveSnappedMoveBounds(snapshot, selectedLayerIds, {
                ...initialSelectionBounds,
                x: initialSelectionBounds.x + deltaX,
                y: initialSelectionBounds.y + deltaY,
              });

              return {
                deltaX: snapResult.bounds.x - initialSelectionBounds.x,
                deltaY: snapResult.bounds.y - initialSelectionBounds.y,
                guides: snapResult.guides,
              };
            })()
          : (() => {
              const snapResult = resolveSnappedMoveTransform(snapshot, anchorTarget.id, {
                ...interaction.initialTransform,
                x: interaction.initialTransform.x + deltaX,
                y: interaction.initialTransform.y + deltaY,
              });

              return {
                deltaX: snapResult.transform.x - interaction.initialTransform.x,
                deltaY: snapResult.transform.y - interaction.initialTransform.y,
                guides: snapResult.guides,
              };
            })();

      selectedLayerIds.forEach((selectedLayerId) => {
        const targetLayer = scene.layers.find((layer) => layer.id === selectedLayerId);
        if (!targetLayer || targetLayer.kind === 'group' || targetLayer.kind === 'adjustment') {
          return;
        }

        translateLayerSpatialData(targetLayer, snappedMove.deltaX, snappedMove.deltaY);
      });
      guides = snappedMove.guides;
    }
  }

  if (interaction.mode === 'moveSelection' && snapshot.selection.bounds) {
    const deltaX = interaction.current.x - interaction.origin.x;
    const deltaY = interaction.current.y - interaction.origin.y;
    snapshot.selection = translateSelection(
      snapshot.selection,
      snapshot.canvasWidth,
      snapshot.canvasHeight,
      deltaX,
      deltaY,
    );
  }

  if (interaction.mode === 'resizeLayer') {
    const deltaX = interaction.current.x - interaction.origin.x;
    const deltaY = interaction.current.y - interaction.origin.y;
    if (interaction.selectionBounds && interaction.selectionTransforms) {
      const selectionLayerIds = Object.keys(interaction.selectionTransforms);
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
      const snapResult = resolveSnappedResizeGroupTransform(
        snapshot,
        selectionLayerIds,
        resizedSelectionTransform,
        interaction.handle,
        initialSelectionTransform,
      );

      Object.entries(interaction.selectionTransforms).forEach(([layerId, transform]) => {
        const targetLayer = scene.layers.find((layer) => layer.id === layerId);
        if (!targetLayer) {
          return;
        }

        targetLayer.transform = scaleTransformWithinBoundsWithFlip(
          interaction.selectionBounds as SelectionBounds,
          snapResult.transform,
          transform,
        );
      });
      guides = snapResult.guides;
    } else {
      const targetLayer = scene.layers.find((layer) => layer.id === interaction.layerId);

      if (targetLayer) {
        const resizedTransform = resizeLayerTransformWithFlip(interaction.initialTransform, interaction.handle, deltaX, deltaY);
        const snapResult = resolveSnappedResizeTransform(
          snapshot,
          targetLayer.id,
          resizedTransform,
          interaction.handle,
          interaction.initialTransform,
        );
        targetLayer.transform = snapResult.transform;
        guides = snapResult.guides;
      }
    }
  }

  if (interaction.mode === 'paint') {
    interactionPreview = {
      ...interactionPreview,
      paintStroke: {
        mode: interaction.stroke.mode,
        color: interaction.stroke.color,
        size: interaction.stroke.size,
        hardness: interaction.stroke.hardness,
        opacity: interaction.stroke.opacity,
        points: [...interaction.stroke.points],
        dabs: interaction.stroke.dabs ? [...interaction.stroke.dabs] : undefined,
        target: interaction.target,
      },
    };
  }

  if (interaction.mode === 'retouch') {
    interactionPreview = {
      ...interactionPreview,
      retouchStroke: {
        tool: interaction.stroke.tool,
        size: interaction.stroke.size,
        points: [...interaction.stroke.points],
        sourcePoint:
          interaction.stroke.sourcePoint && interaction.stroke.points.length > 0
            ? {
                x:
                  interaction.stroke.sourcePoint.x +
                  (interaction.stroke.points.at(-1)?.x ?? interaction.stroke.points[0].x) -
                  interaction.stroke.points[0].x,
                y:
                  interaction.stroke.sourcePoint.y +
                  (interaction.stroke.points.at(-1)?.y ?? interaction.stroke.points[0].y) -
                  interaction.stroke.points[0].y,
              }
            : interaction.stroke.sourcePoint ?? null,
      },
    };
  }

  if (interaction.mode === 'gradient') {
    const targetLayer = scene.layers.find((layer) => layer.id === interaction.layerId);
    if (targetLayer && targetLayer.kind === 'raster') {
      targetLayer.gradients = [
        ...(targetLayer.gradients ?? []),
        {
          id: 'preview-gradient',
          type: 'linear',
          start: interaction.origin,
          end: interaction.current,
          clipBounds: snapshot.selection.bounds ? { ...snapshot.selection.bounds } : null,
          stops: [
            state.toolPresets.gradientReverse
              ? { offset: 0, color: state.secondaryColor, opacity: 1 }
              : { offset: 0, color: state.primaryColor, opacity: 1 },
            state.toolPresets.gradientReverse
              ? { offset: 1, color: state.primaryColor, opacity: 1 }
              : { offset: 1, color: state.secondaryColor, opacity: 1 },
          ],
        },
      ];
    }
  }

  if (interaction.mode === 'drawShape') {
    const bounds = normalizeBounds(interaction.origin.x, interaction.origin.y, interaction.current.x, interaction.current.y);
    scene.layers.push({
      id: 'preview-shape',
      name: 'Shape Preview',
      kind: 'shape',
      visible: true,
      opacity: 100,
      blendMode: 'normal',
      depth: 0,
      parentId: null,
      transform: {
        x: bounds.x,
        y: bounds.y,
        width: Math.max(1, bounds.width),
        height: Math.max(1, bounds.height),
        rotation: 0,
      },
      fill: state.primaryColor,
      stroke: state.secondaryColor,
      shape: state.toolPresets.shapePrimitive,
      strokeWidth: state.toolPresets.shapePrimitive === 'line' ? 4 : 0,
      booleanOperation: 'add',
      buffer: {
        format: 'rgba8',
        layout: 'tiled',
        tileWidth: 256,
        tileHeight: 256,
        tilesX: 1,
        tilesY: 1,
        allocatedTiles: 1,
        dirtyTiles: 1,
        largeDocumentMode: false,
      },
    });
  }

  const selection =
    interaction.mode === 'marquee'
      ? {
          mode: 'bounds' as const,
          bounds: normalizeBounds(interaction.origin.x, interaction.origin.y, interaction.current.x, interaction.current.y),
          polygonPoints: null,
          regions: [
            createSelectionRegionFromBounds(
              'selection-preview-bounds',
              normalizeBounds(interaction.origin.x, interaction.origin.y, interaction.current.x, interaction.current.y),
            ),
          ],
          feather: snapshot.selection.feather,
          inverted: false,
        }
      : interaction.mode === 'lasso'
        ? snapshot.selection
      : snapshot.selection;

  if (interaction.mode === 'lasso') {
    interactionPreview = {
      ...interactionPreview,
      lassoPoints: [...interaction.points],
    };
  }

  const cropPreview =
    interaction.mode === 'crop'
      ? normalizeBounds(interaction.origin.x, interaction.origin.y, interaction.current.x, interaction.current.y)
      : document.view.pendingCropBounds;

  const layerMarqueePreview =
    interaction.mode === 'layerMarquee'
      ? normalizeBounds(interaction.origin.x, interaction.origin.y, interaction.current.x, interaction.current.y)
      : null;

  const panX =
    interaction.mode === 'pan'
      ? interaction.initialPanX + (interaction.current.x - interaction.origin.x)
      : document.view.panX;

  const panY =
    interaction.mode === 'pan'
      ? interaction.initialPanY + (interaction.current.y - interaction.origin.y)
      : document.view.panY;

  return {
    scene,
    selection,
    cropPreview,
    layerMarqueePreview,
    cloneSourcePoint: document.view.cloneSourcePoint,
    pendingPath: document.view.pendingPath ? structuredClone(document.view.pendingPath) : null,
    interactionPreview,
    guides,
    panX,
    panY,
    interactionMode: interaction.mode,
  };
};

const getCompositeVersion = (document: EditorCoreState['documentsById'][string]) => {
  const revisionId = document.revisions[document.activeRevisionIndex]?.id ?? 'no-revision';
  const interaction = document.view.interaction;

  const roundedPoint = (point: { x: number; y: number }) => `${Math.round(point.x)}:${Math.round(point.y)}`;
  const roundedBounds = (bounds?: SelectionBounds | null) =>
    bounds
      ? `${Math.round(bounds.x)}:${Math.round(bounds.y)}:${Math.round(bounds.width)}:${Math.round(bounds.height)}`
      : 'none';

  if (interaction.mode === 'moveLayer') {
    return `${revisionId}:moveLayer:${interaction.layerId}:${roundedPoint(interaction.current)}`;
  }

  if (interaction.mode === 'resizeLayer') {
    return `${revisionId}:resizeLayer:${interaction.layerId}:${interaction.handle}:${roundedPoint(interaction.current)}:${roundedBounds(interaction.selectionBounds)}`;
  }

  if (interaction.mode === 'drawShape') {
    return `${revisionId}:drawShape:${roundedPoint(interaction.origin)}:${roundedPoint(interaction.current)}`;
  }

  if (interaction.mode === 'gradient') {
    return `${revisionId}:gradient:${interaction.layerId}:${roundedPoint(interaction.origin)}:${roundedPoint(interaction.current)}`;
  }

  return revisionId;
};

export const mapDocumentToView = (state: EditorCoreState, documentId: string): ViewDocument => {
  const document = state.documentsById[documentId];
  const snapshot = getActiveSnapshot(document);
  const interactionState = applyInteractionToSnapshot(snapshot, documentId, state);

  return {
    id: document.id,
    name: document.name,
    width: snapshot.canvasWidth,
    height: snapshot.canvasHeight,
    resolution: snapshot.resolution,
    zoom: document.view.zoom,
    panX: interactionState.panX,
    panY: interactionState.panY,
    activeEditTarget: document.view.activeEditTarget,
    selectionCombineMode: document.view.selectionCombineMode,
    quickMaskEnabled: document.view.quickMaskEnabled,
    interactionMode: interactionState.interactionMode,
    selection: interactionState.selection,
    cropPreview: interactionState.cropPreview,
    layerMarqueePreview: interactionState.layerMarqueePreview,
    cloneSourcePoint: interactionState.cloneSourcePoint,
    pendingPath: interactionState.pendingPath,
    interactionPreview: interactionState.interactionPreview,
    compositeVersion: getCompositeVersion(document),
    guides: interactionState.guides,
    scene: interactionState.scene,
    layers: buildLayerList(snapshot, snapshot.rootLayerIds),
    activeLayerId: document.view.activeLayerId,
    selectedLayerIds: [...document.view.selectedLayerIds],
    history: document.revisions.map((revision) => ({
      id: revision.id,
      name: revision.name,
      timestamp: revision.timestamp,
    })),
    activeHistoryIndex: document.activeRevisionIndex,
    dirty: document.isDirty,
  };
};

export const mapCoreStateToView = (state: EditorCoreState): EditorViewState => {
  const activeDocument = state.activeDocumentId ? state.documentsById[state.activeDocumentId] : null;

  return {
    activeTool: state.activeTool,
    primaryColor: state.primaryColor,
    secondaryColor: state.secondaryColor,
    brush: state.brush,
    toolPresets: state.toolPresets,
    documents: state.documentOrder.map((documentId) => mapDocumentToView(state, documentId)),
    activeDocumentId: state.activeDocumentId,
    panels: state.panels,
    canUndo: Boolean(activeDocument && activeDocument.activeRevisionIndex > 0),
    canRedo: Boolean(activeDocument && activeDocument.activeRevisionIndex < activeDocument.revisions.length - 1),
  };
};
