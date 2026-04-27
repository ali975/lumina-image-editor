import { renderEditableRasterLayerToCanvas } from './compositor';
import type { Document } from '../types/editor';

const colorDistance = (
  data: Uint8ClampedArray,
  index: number,
  target: { r: number; g: number; b: number },
) =>
  Math.max(
    Math.abs(data[index] - target.r),
    Math.abs(data[index + 1] - target.g),
    Math.abs(data[index + 2] - target.b),
  );

const getOpaqueContentBounds = (data: Uint8ClampedArray, width: number, height: number) => {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha < 8) {
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  return { minX, minY, maxX, maxY };
};

const averageEdgeColor = (
  data: Uint8ClampedArray,
  width: number,
  bounds: { minX: number; minY: number; maxX: number; maxY: number },
) => {
  let totalR = 0;
  let totalG = 0;
  let totalB = 0;
  let count = 0;

  const pushPixel = (x: number, y: number) => {
    const index = (y * width + x) * 4;
    if (data[index + 3] < 8) {
      return;
    }

    totalR += data[index];
    totalG += data[index + 1];
    totalB += data[index + 2];
    count += 1;
  };

  for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
    pushPixel(x, bounds.minY);
    pushPixel(x, bounds.maxY);
  }

  for (let y = bounds.minY + 1; y < bounds.maxY; y += 1) {
    pushPixel(bounds.minX, y);
    pushPixel(bounds.maxX, y);
  }

  if (count === 0) {
    return null;
  }

  return {
    r: Math.round(totalR / count),
    g: Math.round(totalG / count),
    b: Math.round(totalB / count),
  };
};

export const removeBackgroundFromLayer = async (
  document: Document,
  layerId: string,
  tolerance = 26,
) => {
  const layer = document.layers.find((entry) => entry.id === layerId);
  if (!layer || layer.kind !== 'raster' || layer.locked) {
    return null;
  }

  const canvas = await renderEditableRasterLayerToCanvas(document, layerId);
  if (!canvas) {
    return null;
  }

  const context = canvas.getContext('2d');
  if (!context) {
    return null;
  }

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  const bounds = getOpaqueContentBounds(data, canvas.width, canvas.height);
  if (!bounds) {
    return null;
  }

  const backgroundColor = averageEdgeColor(data, canvas.width, bounds);
  if (!backgroundColor) {
    return null;
  }

  const visited = new Uint8Array(canvas.width * canvas.height);
  const removeMask = new Uint8Array(canvas.width * canvas.height);
  const stack: number[] = [];
  const enqueue = (x: number, y: number) => {
    if (x < bounds.minX || y < bounds.minY || x > bounds.maxX || y > bounds.maxY) {
      return;
    }
    stack.push(y * canvas.width + x);
  };

  for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
    enqueue(x, bounds.minY);
    enqueue(x, bounds.maxY);
  }
  for (let y = bounds.minY + 1; y < bounds.maxY; y += 1) {
    enqueue(bounds.minX, y);
    enqueue(bounds.maxX, y);
  }

  let removedPixels = 0;
  while (stack.length > 0) {
    const pixelIndex = stack.pop()!;
    if (visited[pixelIndex]) {
      continue;
    }
    visited[pixelIndex] = 1;

    const offset = pixelIndex * 4;
    if (data[offset + 3] < 8 || colorDistance(data, offset, backgroundColor) > tolerance) {
      continue;
    }

    removeMask[pixelIndex] = 1;
    removedPixels += 1;
    const x = pixelIndex % canvas.width;
    const y = Math.floor(pixelIndex / canvas.width);
    enqueue(x - 1, y);
    enqueue(x + 1, y);
    enqueue(x, y - 1);
    enqueue(x, y + 1);
  }

  if (removedPixels === 0) {
    return null;
  }

  const minimumMeaningfulRemoval = Math.max(32, Math.round((bounds.maxX - bounds.minX + 1) * (bounds.maxY - bounds.minY + 1) * 0.01));
  if (removedPixels < minimumMeaningfulRemoval) {
    return null;
  }

  for (let index = 0; index < removeMask.length; index += 1) {
    if (removeMask[index] === 0) {
      continue;
    }
    data[index * 4 + 3] = 0;
  }

  context.putImageData(image, 0, 0);
  return {
    imageDataUrl: canvas.toDataURL('image/png'),
    removedPixels,
  };
};
