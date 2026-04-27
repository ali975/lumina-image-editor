import { renderDocumentComposite } from './compositor';
import { createSelectionRegionFromBounds, createSelectionRegionFromPolygon, traceSelectionPolygonFromMask } from './selection';
import type { CanvasPoint } from './types';
import type { Document } from '../types/editor';

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const clampPoint = (document: Document, point: CanvasPoint) => ({
  x: Math.max(0, Math.min(document.width - 1, Math.round(point.x))),
  y: Math.max(0, Math.min(document.height - 1, Math.round(point.y))),
});

const colorDistance = (
  image: Uint8ClampedArray,
  index: number,
  target: { r: number; g: number; b: number; a: number },
) => {
  const alphaWeight = 0.75;
  return Math.max(
    Math.abs(image[index] - target.r),
    Math.abs(image[index + 1] - target.g),
    Math.abs(image[index + 2] - target.b),
    Math.abs(image[index + 3] - target.a) * alphaWeight,
  );
};

export const buildMagicWandSelectionRegion = async (
  document: Document,
  point: CanvasPoint,
  tolerance = 28,
) => {
  const composite = await renderDocumentComposite(document, {
    preferDocumentCache: true,
    preferLayerCache: true,
  });
  const context = composite.getContext('2d');
  if (!context) {
    return null;
  }

  const { x, y } = clampPoint(document, point);
  const image = context.getImageData(0, 0, composite.width, composite.height);
  const data = image.data;
  const width = composite.width;
  const height = composite.height;
  const startIndex = (y * width + x) * 4;
  const target = {
    r: data[startIndex],
    g: data[startIndex + 1],
    b: data[startIndex + 2],
    a: data[startIndex + 3],
  };
  if (target.a < 8) {
    return null;
  }

  const visited = new Uint8Array(width * height);
  const mask = new Uint8ClampedArray(width * height);
  const stack = [y * width + x];
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  while (stack.length > 0) {
    const pixelIndex = stack.pop()!;
    if (visited[pixelIndex]) {
      continue;
    }
    visited[pixelIndex] = 1;

    const pixelOffset = pixelIndex * 4;
    if (colorDistance(data, pixelOffset, target) > tolerance) {
      continue;
    }

    const pixelX = pixelIndex % width;
    const pixelY = Math.floor(pixelIndex / width);
    mask[pixelIndex] = 255;
    minX = Math.min(minX, pixelX);
    minY = Math.min(minY, pixelY);
    maxX = Math.max(maxX, pixelX);
    maxY = Math.max(maxY, pixelY);

    if (pixelX > 0) {
      stack.push(pixelIndex - 1);
    }
    if (pixelX < width - 1) {
      stack.push(pixelIndex + 1);
    }
    if (pixelY > 0) {
      stack.push(pixelIndex - width);
    }
    if (pixelY < height - 1) {
      stack.push(pixelIndex + width);
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  const maskCanvas = createCanvas(width, height);
  const maskContext = maskCanvas.getContext('2d');
  if (!maskContext) {
    return null;
  }

  const maskImage = maskContext.createImageData(width, height);
  for (let index = 0; index < mask.length; index += 1) {
    const alpha = mask[index];
    if (alpha === 0) {
      continue;
    }
    const imageIndex = index * 4;
    maskImage.data[imageIndex] = 255;
    maskImage.data[imageIndex + 1] = 255;
    maskImage.data[imageIndex + 2] = 255;
    maskImage.data[imageIndex + 3] = alpha;
  }
  maskContext.putImageData(maskImage, 0, 0);

  const polygon = traceSelectionPolygonFromMask(maskCanvas);
  if (polygon && polygon.length >= 3) {
    return createSelectionRegionFromPolygon(`wand-${Date.now().toString(36)}`, polygon);
  }

  return createSelectionRegionFromBounds(`wand-${Date.now().toString(36)}`, {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  });
};
