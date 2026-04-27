import { renderSceneLayerToCanvas } from './compositor';
import { rasterizeSelection } from './selection';
import type { Document } from '../types/editor';
import type { SelectionBounds, SelectionState } from './types';

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const cropCanvasToBounds = (source: HTMLCanvasElement, bounds: SelectionBounds) => {
  const canvas = createCanvas(bounds.width, bounds.height);
  const context = canvas.getContext('2d');
  if (!context) {
    return canvas;
  }

  context.drawImage(
    source,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height,
  );

  return canvas;
};

export const moveSelectedPixelsOnLayer = async (
  document: Document,
  layerId: string,
  deltaX: number,
  deltaY: number,
) => {
  const layer = document.scene.layers.find((entry) => entry.id === layerId && entry.kind === 'raster');
  if (!layer || document.selection.mode === 'none' || !document.selection.bounds) {
    return null;
  }

  const layerCanvas = await renderSceneLayerToCanvas(document, layer, {
    preferLayerCache: false,
  });
  const maskCanvas = rasterizeSelection(document.selection as SelectionState, document.width, document.height);

  const selectedPixelsCanvas = createCanvas(document.width, document.height);
  const selectedPixelsContext = selectedPixelsCanvas.getContext('2d');
  const sourceCanvas = createCanvas(document.width, document.height);
  const sourceContext = sourceCanvas.getContext('2d');

  if (!selectedPixelsContext || !sourceContext) {
    return null;
  }

  selectedPixelsContext.drawImage(layerCanvas, 0, 0);
  selectedPixelsContext.globalCompositeOperation = 'destination-in';
  selectedPixelsContext.drawImage(maskCanvas, 0, 0);

  sourceContext.drawImage(layerCanvas, 0, 0);
  sourceContext.save();
  sourceContext.globalCompositeOperation = 'destination-out';
  sourceContext.drawImage(maskCanvas, 0, 0);
  sourceContext.restore();

  const movedBounds = {
    x: Math.max(0, Math.round(document.selection.bounds.x + deltaX)),
    y: Math.max(0, Math.round(document.selection.bounds.y + deltaY)),
    width: document.selection.bounds.width,
    height: document.selection.bounds.height,
  };

  const movedCanvas = createCanvas(document.width, document.height);
  const movedContext = movedCanvas.getContext('2d');
  if (!movedContext) {
    return null;
  }

  movedContext.drawImage(selectedPixelsCanvas, deltaX, deltaY);
  const croppedMoved = cropCanvasToBounds(movedCanvas, movedBounds);

  return {
    sourceImageDataUrl: sourceCanvas.toDataURL('image/png'),
    floatingImageDataUrl: croppedMoved.toDataURL('image/png'),
    floatingBounds: movedBounds,
  };
};

export const mergeFloatingSelectionIntoSource = async (
  document: Document,
  sourceLayerId: string,
  floatingLayerId: string,
) => {
  const sourceLayer = document.scene.layers.find((entry) => entry.id === sourceLayerId && entry.kind === 'raster');
  const floatingLayer = document.scene.layers.find((entry) => entry.id === floatingLayerId && entry.kind === 'raster');
  if (!sourceLayer || !floatingLayer) {
    return null;
  }

  const sourceCanvas = await renderSceneLayerToCanvas(document, sourceLayer, { preferLayerCache: false });
  const floatingCanvas = await renderSceneLayerToCanvas(document, floatingLayer, { preferLayerCache: false });
  const resultCanvas = createCanvas(document.width, document.height);
  const resultContext = resultCanvas.getContext('2d');
  if (!resultContext) {
    return null;
  }

  resultContext.drawImage(sourceCanvas, 0, 0);
  resultContext.drawImage(floatingCanvas, 0, 0);

  return resultCanvas.toDataURL('image/png');
};
