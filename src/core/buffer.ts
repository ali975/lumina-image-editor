import type { DocumentSnapshot, LayerNode } from './types';

export interface LayerBufferDescriptor {
  format: 'rgba8';
  layout: 'tiled';
  tileWidth: number;
  tileHeight: number;
  tilesX: number;
  tilesY: number;
  allocatedTiles: number;
  dirtyTiles: number;
  largeDocumentMode: boolean;
}

const DEFAULT_TILE_SIZE = 256;

export const describeLayerBuffer = (
  snapshot: DocumentSnapshot,
  layer: LayerNode,
): LayerBufferDescriptor => {
  const width = Math.max(1, layer.transform.width || snapshot.canvasWidth);
  const height = Math.max(1, layer.transform.height || snapshot.canvasHeight);
  const tilesX = Math.max(1, Math.ceil(width / DEFAULT_TILE_SIZE));
  const tilesY = Math.max(1, Math.ceil(height / DEFAULT_TILE_SIZE));
  const strokeCount = layer.kind === 'raster' ? layer.strokes.length + layer.gradients.length + layer.retouches.length : 0;
  const maskStrokeCount = layer.mask?.strokes.length ?? 0;
  const dirtyTiles = Math.max(0, Math.min(tilesX * tilesY, strokeCount + maskStrokeCount));
  const largeDocumentMode = snapshot.canvasWidth * snapshot.canvasHeight >= 16_000_000;

  return {
    format: 'rgba8',
    layout: 'tiled',
    tileWidth: DEFAULT_TILE_SIZE,
    tileHeight: DEFAULT_TILE_SIZE,
    tilesX,
    tilesY,
    allocatedTiles: tilesX * tilesY,
    dirtyTiles,
    largeDocumentMode,
  };
};
