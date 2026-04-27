import type { Document, Layer } from '../types/editor';
import { sampleLayerAlphaAtPoint } from './compositor';
import { renderMaskToCanvas } from './mask';
import { pointInSelection as selectionContainsPoint } from './selection';
import { getTransformBounds, getTransformCenterLineEndpoints, mapPointToTransformSpace, withFlippedTransformContext } from './transform';

const scratchCanvas =
  typeof window !== 'undefined' ? window.document.createElement('canvas') : null;
const scratchContext = scratchCanvas?.getContext('2d') ?? null;
const imageCache = new Map<string, HTMLImageElement>();
const maskCanvasCache = new Map<string, { signature: string; canvas: HTMLCanvasElement }>();

const isPointInRect = (point: { x: number; y: number }, rect: { x: number; y: number; width: number; height: number }) =>
  point.x >= rect.x &&
  point.x <= rect.x + rect.width &&
  point.y >= rect.y &&
  point.y <= rect.y + rect.height;

const createPath2DForPoints = (
  points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>,
  closed: boolean,
) => {
  const path = new Path2D();
  const firstPoint = points[0];
  if (!firstPoint) {
    return path;
  }

  path.moveTo(firstPoint.x, firstPoint.y);
  points.slice(1).forEach((point, index) => {
    const previousPoint = points[index];
    if (previousPoint.handleOut || point.handleIn) {
      path.bezierCurveTo(
        previousPoint.handleOut?.x ?? previousPoint.x,
        previousPoint.handleOut?.y ?? previousPoint.y,
        point.handleIn?.x ?? point.x,
        point.handleIn?.y ?? point.y,
        point.x,
        point.y,
      );
      return;
    }

    path.lineTo(point.x, point.y);
  });

  if (closed) {
    path.closePath();
  }

  return path;
};

const isPointInPathGeometry = (
  point: { x: number; y: number },
  pathData: NonNullable<Layer['path'] | NonNullable<Layer['vectorMask']>['path']>,
  transform?: Layer['transform'],
  strokeWidth = 6,
) => {
  if (!scratchContext) {
    return false;
  }

  const path = createPath2DForPoints(pathData.points, pathData.closed);
  let didHit = false;
  withFlippedTransformContext(scratchContext, transform ?? { x: 0, y: 0, width: 1, height: 1, rotation: 0 }, () => {
    scratchContext.lineWidth = strokeWidth;
    didHit = scratchContext.isPointInPath(path, point.x, point.y) || scratchContext.isPointInStroke(path, point.x, point.y);
  });
  return didHit;
};

const isPointInEllipse = (point: { x: number; y: number }, layer: Layer) => {
  const bounds = getTransformBounds(layer.transform);
  const radiusX = bounds.width / 2;
  const radiusY = bounds.height / 2;
  const normalizedX = (point.x - bounds.centerX) / Math.max(1, radiusX);
  const normalizedY = (point.y - bounds.centerY) / Math.max(1, radiusY);
  return normalizedX * normalizedX + normalizedY * normalizedY <= 1;
};

const distanceToSegment = (
  point: { x: number; y: number },
  start: { x: number; y: number },
  end: { x: number; y: number },
) => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) {
    return Math.hypot(point.x - start.x, point.y - start.y);
  }

  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)));
  const projectionX = start.x + dx * t;
  const projectionY = start.y + dy * t;
  return Math.hypot(point.x - projectionX, point.y - projectionY);
};

const colorHasVisibleAlpha = (value?: string) => {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  if (!normalized.startsWith('rgba(')) {
    return true;
  }

  const alpha = Number.parseFloat(normalized.split(',').at(-1)?.replace(')', '') ?? '1');
  return alpha > 0.01;
};

const pointHitsBrushLikeStroke = (
  point: { x: number; y: number },
  stroke: { size: number; points: Array<{ x: number; y: number }> },
) => {
  const radius = Math.max(2, stroke.size / 2);
  for (let index = 0; index < stroke.points.length; index += 1) {
    const current = stroke.points[index];
    const previous = stroke.points[Math.max(0, index - 1)];
    if (Math.hypot(point.x - current.x, point.y - current.y) <= radius) {
      return true;
    }

    if (index > 0 && distanceToSegment(point, previous, current) <= radius) {
      return true;
    }
  }

  return false;
};

const pointHitsLayerGeometry = (layer: Layer, point: { x: number; y: number }) => {
  if (layer.kind === 'shape') {
    if (layer.shapePrimitive === 'ellipse') {
      return isPointInEllipse(point, layer);
    }

    if (layer.shapePrimitive === 'line') {
      const endpoints = getTransformCenterLineEndpoints(layer.transform);
      return (
        distanceToSegment(
          point,
          endpoints.start,
          endpoints.end,
        ) <= Math.max(6, (layer.strokeWidth ?? 4) + 3)
      );
    }

    if (layer.shapePrimitive === 'path' && layer.path) {
      return isPointInPathGeometry(point, layer.path, layer.transform, Math.max(6, layer.strokeWidth ?? 4));
    }
  }

  return isPointInRect(point, getTransformBounds(layer.transform));
};

const getCachedImage = (src: string) => {
  let image = imageCache.get(src);
  if (!image) {
    image = new Image();
    image.src = src;
    imageCache.set(src, image);
  }

  return image;
};

const pointHitsRasterAlpha = (layer: Layer, point: { x: number; y: number }) => {
  if (!scratchContext || !layer.imageDataUrl) {
    return false;
  }

  const image = getCachedImage(layer.imageDataUrl);
  if (!image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) {
    return true;
  }

  const relative = mapPointToTransformSpace(point, layer.transform);
  const relativeX = relative.x;
  const relativeY = relative.y;
  if (relativeX < 0 || relativeX > 1 || relativeY < 0 || relativeY > 1) {
    return false;
  }

  scratchCanvas!.width = 1;
  scratchCanvas!.height = 1;
  scratchContext.clearRect(0, 0, 1, 1);
  scratchContext.drawImage(
    image,
    Math.floor(relativeX * Math.max(1, image.naturalWidth - 1)),
    Math.floor(relativeY * Math.max(1, image.naturalHeight - 1)),
    1,
    1,
    0,
    0,
    1,
    1,
  );

  const alpha = scratchContext.getImageData(0, 0, 1, 1).data[3];
  return alpha > 8;
};

const pointSurvivesMasking = (layer: Layer, point: { x: number; y: number }) => {
  if (layer.mask?.enabled) {
    const signature = JSON.stringify({
      transform: layer.transform,
      density: layer.mask.density,
      feather: layer.mask.feather,
      selectionBounds: layer.mask.selectionBounds ?? null,
      strokes: layer.mask.strokes,
    });
    const cached = maskCanvasCache.get(layer.id);
    const maskCanvas =
      cached && cached.signature === signature
        ? cached.canvas
        : (() => {
            const bounds = getTransformBounds(layer.transform);
            return renderMaskToCanvas(layer.mask, layer.transform, Math.max(1, Math.ceil(bounds.right)), Math.max(1, Math.ceil(bounds.bottom)));
          })();
    if (!cached || cached.signature !== signature) {
      maskCanvasCache.set(layer.id, { signature, canvas: maskCanvas });
    }

    const maskContext = maskCanvas.getContext('2d');
    if (maskContext) {
      const clampedX = Math.max(0, Math.min(maskCanvas.width - 1, Math.round(point.x)));
      const clampedY = Math.max(0, Math.min(maskCanvas.height - 1, Math.round(point.y)));
      const alpha = maskContext.getImageData(clampedX, clampedY, 1, 1).data[3];
      if (alpha <= 8) {
        return false;
      }
    }
  }

  if (layer.vectorMask?.enabled && !isPointInPathGeometry(point, layer.vectorMask.path, layer.transform, 6)) {
    return false;
  }

  return true;
};

const pointHitsProceduralRasterContent = (layer: Layer, point: { x: number; y: number }) => {
  if (layer.strokes?.some((stroke) => pointHitsBrushLikeStroke(point, stroke))) {
    return true;
  }

  if (layer.retouches?.some((stroke) => pointHitsBrushLikeStroke(point, stroke))) {
    return true;
  }

  if (layer.gradients?.length && isPointInRect(point, getTransformBounds(layer.transform))) {
    const visibleStops = layer.gradients.some((gradient) => gradient.stops.some((stop) => stop.opacity > 0));
    if (visibleStops) {
      return true;
    }
  }

  if (colorHasVisibleAlpha(layer.previewColor) && isPointInRect(point, getTransformBounds(layer.transform))) {
    return true;
  }

  return false;
};

export const hitTestVisibleLayer = (
  document: Document,
  point: { x: number; y: number },
  options: {
    includeLocked?: boolean;
    includeBackground?: boolean;
  } = {},
) =>
  [...document.scene.layers]
    .reverse()
    .find((sceneLayer) => {
      const layer = document.layers.find((entry) => entry.id === sceneLayer.id);
      if (!layer || !layer.visible || layer.kind === 'group' || layer.kind === 'adjustment') {
        return false;
      }

      if (!options.includeBackground && layer.name === 'Background') {
        return false;
      }

      if (!options.includeLocked && layer.locked) {
        return false;
      }

      if (!pointSurvivesMasking(layer, point)) {
        return false;
      }

      const cachedLayerAlpha = sampleLayerAlphaAtPoint(document, layer.id, point);
      if (cachedLayerAlpha > 8) {
        return true;
      }

      if (!pointHitsLayerGeometry(layer, point)) {
        return false;
      }

      if ((layer.kind === 'raster' || layer.type === 'image') && layer.imageDataUrl) {
        return pointHitsRasterAlpha(layer, point);
      }

      if (layer.kind === 'raster' || layer.type === 'image') {
        return pointHitsProceduralRasterContent(layer, point);
      }

      return true;
    }) ?? null;

export const pointInSelection = (document: Document, point: { x: number; y: number }) => {
  return selectionContainsPoint(document.selection, point);
};
