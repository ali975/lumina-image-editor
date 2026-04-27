import { describeLayerBuffer } from './buffer';
import type { DocumentSnapshot, LayerKind, LayerMaskState, LayerTransform, ShapePrimitive, VectorMaskState, VectorPathData, ShapeBooleanOperation } from './types';

export interface RendererSceneLayer {
  id: string;
  name: string;
  kind: LayerKind;
  visible: boolean;
  opacity: number;
  blendMode: string;
  depth: number;
  parentId: string | null;
  isClippingMask?: boolean;
  clippedToLayerId?: string | null;
  transform: LayerTransform;
  fill?: string;
  stroke?: string;
  shape?: ShapePrimitive;
  strokeWidth?: number;
  booleanOperation?: ShapeBooleanOperation;
  path?: VectorPathData;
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
  textMode?: 'point' | 'box';
  tracking?: number;
  leading?: number;
  mask?: LayerMaskState;
  vectorMask?: VectorMaskState | null;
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
  strength?: number;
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
}

export interface RendererCompositeEffects {
  brightness: number;
  contrast: number;
  saturation: number;
  hueRotate: number;
  vibrance: number;
}

export interface RendererScene {
  width: number;
  height: number;
  layers: RendererSceneLayer[];
  effects: RendererCompositeEffects;
}

export interface RendererBridge {
  renderComposite(document: {
    width: number;
    height: number;
    scene: RendererScene;
    layers: Array<{ id: string; children?: string[]; kind: LayerKind; visible: boolean; opacity: number; blendMode: string }>;
  }): Promise<HTMLCanvasElement>;
}

const createDefaultEffects = (): RendererCompositeEffects => ({
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hueRotate: 0,
  vibrance: 0,
});

const flattenLayers = (snapshot: DocumentSnapshot, layerIds: string[]): Array<DocumentSnapshot['layersById'][string]> =>
  layerIds.flatMap((layerId) => {
    const layer = snapshot.layersById[layerId];
    if (!layer) {
      return [];
    }

    if (layer.kind === 'group') {
      return [layer, ...flattenLayers(snapshot, layer.childIds)];
    }

    return [layer];
  });

const accumulateEffects = (snapshot: DocumentSnapshot): RendererCompositeEffects =>
  flattenLayers(snapshot, snapshot.rootLayerIds).reduce<RendererCompositeEffects>((effects, layer) => {
    if (!layer || layer.kind !== 'adjustment' || !layer.visible) {
      return effects;
    }

    const weight = (layer.opacity / 100) * (layer.strength / 100);

    return {
      brightness: effects.brightness + layer.settings.brightness * weight,
      contrast: effects.contrast + layer.settings.contrast * weight,
      saturation: effects.saturation + layer.settings.saturation * weight,
      hueRotate: effects.hueRotate + layer.settings.hue * weight,
      vibrance: effects.vibrance + layer.settings.vibrance * weight,
    };
  }, createDefaultEffects());

const buildSceneLayerTree = (
  snapshot: DocumentSnapshot,
  layerIds: string[],
  depth = 0,
): RendererSceneLayer[] =>
  layerIds.flatMap((layerId) => {
    const layer = snapshot.layersById[layerId];
    if (!layer || !layer.visible) {
      return [];
    }

    const sceneLayer: RendererSceneLayer = {
      id: layer.id,
      name: layer.name,
      kind: layer.kind,
      visible: layer.visible,
      opacity: layer.opacity,
      blendMode: layer.blendMode,
      depth,
      parentId: layer.parentId,
      isClippingMask: layer.isClippingMask,
      clippedToLayerId: layer.clippedToLayerId,
      transform: layer.transform,
      fill:
        layer.kind === 'raster'
          ? layer.fill
          : layer.kind === 'shape'
            ? layer.fill
            : layer.kind === 'adjustment'
              ? layer.accentColor
              : layer.kind === 'smartObject'
                ? layer.fill
                : undefined,
      stroke: layer.kind === 'shape' ? layer.stroke : undefined,
      shape: layer.kind === 'shape' ? layer.shape : undefined,
      strokeWidth: layer.kind === 'shape' ? layer.strokeWidth : undefined,
      booleanOperation: layer.kind === 'shape' ? (layer.booleanOperation ?? 'add') : undefined,
      path: layer.kind === 'shape' ? layer.path : undefined,
      effects: layer.effects ? structuredClone(layer.effects) : undefined,
      imageDataUrl: layer.kind === 'raster' ? layer.imageDataUrl : undefined,
      gradients: layer.kind === 'raster' ? layer.gradients : undefined,
      retouches: layer.kind === 'raster' ? layer.retouches : undefined,
      text: layer.kind === 'text' ? layer.text : undefined,
      strokes: layer.kind === 'raster' ? layer.strokes : undefined,
      fontFamily: layer.kind === 'text' ? layer.fontFamily : undefined,
      fontSize: layer.kind === 'text' ? layer.fontSize : undefined,
      textColor: layer.kind === 'text' ? layer.color : undefined,
      textAlign: layer.kind === 'text' ? layer.align : undefined,
      textMode: layer.kind === 'text' ? layer.mode : undefined,
      tracking: layer.kind === 'text' ? layer.tracking : undefined,
      leading: layer.kind === 'text' ? layer.leading : undefined,
      mask: layer.mask,
      vectorMask: layer.vectorMask ?? null,
      settings: layer.kind === 'adjustment' ? layer.settings : undefined,
      strength: layer.kind === 'adjustment' ? layer.strength : undefined,
      buffer: describeLayerBuffer(snapshot, layer),
    };

    if (layer.kind === 'group') {
      return [sceneLayer, ...buildSceneLayerTree(snapshot, layer.childIds, depth + 1)];
    }

    return [sceneLayer];
  });

export const buildRendererScene = (snapshot: DocumentSnapshot): RendererScene => ({
  width: snapshot.canvasWidth,
  height: snapshot.canvasHeight,
  effects: accumulateEffects(snapshot),
  layers: buildSceneLayerTree(snapshot, snapshot.rootLayerIds),
});
