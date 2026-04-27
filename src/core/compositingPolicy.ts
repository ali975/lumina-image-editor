import type { BlendMode } from './types';

export interface BlendModePolicy {
  id: BlendMode;
  canvasOperation: GlobalCompositeOperation;
  parityTier: 'P0';
  notes: string;
}

export const BLEND_MODE_MATRIX: Record<BlendMode, BlendModePolicy> = {
  normal: {
    id: 'normal',
    canvasOperation: 'source-over',
    parityTier: 'P0',
    notes: 'Default alpha compositing in the current sRGB/canvas pipeline.',
  },
  multiply: {
    id: 'multiply',
    canvasOperation: 'multiply',
    parityTier: 'P0',
    notes: 'Critical darkening mode; browser canvas semantics are the alpha reference for P0.',
  },
  screen: {
    id: 'screen',
    canvasOperation: 'screen',
    parityTier: 'P0',
    notes: 'Critical lightening mode; browser canvas semantics are the alpha reference for P0.',
  },
  overlay: {
    id: 'overlay',
    canvasOperation: 'overlay',
    parityTier: 'P0',
    notes: 'Contrast mode included in the first parity matrix.',
  },
  'soft-light': {
    id: 'soft-light',
    canvasOperation: 'soft-light',
    parityTier: 'P0',
    notes: 'Soft contrast mode included because existing UI exposes it.',
  },
};

export const LAYER_EFFECT_RENDER_ORDER = [
  'base-pixels-or-vector',
  'layer-mask',
  'vector-mask',
  'drop-shadow',
  'layer-source',
  'stroke',
  'opacity-and-blend',
] as const;

export const TILE_COMPOSITE_POLICY = {
  bufferLayout: 'tiled',
  tileWidth: 256,
  tileHeight: 256,
  largeDocumentPixelThreshold: 16_000_000,
  runtimeSurface: 'renderer-scene-buffer-metadata',
} as const;

export const VISUAL_DIFF_POLICY = {
  p0MaxMeanChannelDelta: 3,
  p0MaxAlphaDelta: 2,
  referenceSpace: 'current bounded sRGB canvas output',
} as const;

export const resolveCanvasCompositeOperation = (blendMode: BlendMode): GlobalCompositeOperation =>
  BLEND_MODE_MATRIX[blendMode]?.canvasOperation ?? 'source-over';
