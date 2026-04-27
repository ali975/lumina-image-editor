import type { Document, Layer } from '../types/editor';
import { drawBrushStrokeToContext } from './brushRenderer2d';
import { shouldIsolateGroupComposite } from './compositingParity.ts';
import { resolveCanvasCompositeOperation } from './compositingPolicy';
import {
  applyAdjustmentFilterToPixel,
  assertFilterGraphWithinPolicy,
  resolveAdjustmentFilterPolicy,
} from './filterEffectsPolicy.ts';
import { renderMaskToCanvas } from './mask';
import { documentTileCanvasCache } from './tileCanvasCache';
import { getTransformBounds, withFlippedTransformContext } from './transform';
import { configureCanvasTransformResize } from './transformSampling';
import { resolveCanvasTextFont } from './textVectorPolicy';

type RenderableSceneLayer = Document['scene']['layers'][number];

interface CompositeRenderOptions {
  maxPreviewPixels?: number;
  preferDocumentCache?: boolean;
  preferLayerCache?: boolean;
  invalidationKey?: string;
}

const layerCanvasCache = new Map<string, { signature: string; canvas: HTMLCanvasElement }>();
const documentCanvasCache = new Map<string, { signature: string; canvas: HTMLCanvasElement }>();
const MAX_LAYER_CACHE_ENTRIES = 48;
const MAX_DOCUMENT_CACHE_ENTRIES = 12;

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const cloneCanvas = (source: HTMLCanvasElement) => {
  const canvas = createCanvas(source.width, source.height);
  const context = canvas.getContext('2d');
  if (context) {
    context.drawImage(source, 0, 0);
  }
  return canvas;
};

const touchCacheEntry = <T,>(cache: Map<string, T>, key: string, value: T, maxEntries: number) => {
  if (cache.has(key)) {
    cache.delete(key);
  }

  cache.set(key, value);
  while (cache.size > maxEntries) {
    const oldestKey = cache.keys().next().value as string | undefined;
    if (!oldestKey) {
      break;
    }
    cache.delete(oldestKey);
  }
};

const sampleCanvasAlphaAtPoint = (canvas: HTMLCanvasElement, x: number, y: number) => {
  const context = canvas.getContext('2d');
  if (!context) {
    return 0;
  }

  const clampedX = Math.max(0, Math.min(canvas.width - 1, Math.round(x)));
  const clampedY = Math.max(0, Math.min(canvas.height - 1, Math.round(y)));
  return context.getImageData(clampedX, clampedY, 1, 1).data[3];
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const hexToRgba = (hex: string, opacity: number) => {
  const normalized = hex.replace('#', '');
  const value = normalized.length === 3
    ? normalized.split('').map((char) => `${char}${char}`).join('')
    : normalized;
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
};

const layerSupportsPixels = (layer: Layer) => layer.kind !== 'group' && layer.kind !== 'adjustment';

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 40)}`));
    image.src = src;
  });

const getLayerRenderSignature = (document: Document, layer: RenderableSceneLayer) =>
  JSON.stringify({
    docWidth: document.width,
    docHeight: document.height,
    layer,
  });

const getDocumentCompositeSignature = (document: Document, options: CompositeRenderOptions = {}) =>
  options.invalidationKey
    ? JSON.stringify({
        width: document.width,
        height: document.height,
        maxPreviewPixels: options.maxPreviewPixels ?? null,
        invalidationKey: options.invalidationKey,
      })
    : JSON.stringify({
        width: document.width,
        height: document.height,
        sceneEffects: document.scene.effects,
        maxPreviewPixels: options.maxPreviewPixels ?? null,
        layers: document.scene.layers.map((layer) => getLayerRenderSignature(document, layer)),
        tree: document.layers.map((layer) => ({
          id: layer.id,
          visible: layer.visible,
          opacity: layer.opacity,
          blendMode: layer.blendMode,
          children: layer.children ?? [],
        })),
      });

const drawStrokePath = (
  context: CanvasRenderingContext2D,
  stroke: NonNullable<RenderableSceneLayer['strokes']>[number],
  offsetX: number,
  offsetY: number,
  mode: 'layer' | 'mask',
) => {
  if (stroke.dabs && stroke.dabs.length > 0) {
    context.save();
    context.translate(-offsetX, -offsetY);
    drawBrushStrokeToContext(
      context,
      stroke,
      mode === 'mask' ? 'mask' : 'layer',
    );
    context.restore();
    return;
  }

  const firstPoint = stroke.points[0];
  if (!firstPoint) {
    return;
  }

  const isPixelPerfect = stroke.size <= 1 && stroke.hardness >= 100;

  if (isPixelPerfect) {
    const drawPixel = (point: { x: number; y: number }) => {
      const pixelX = Math.round(point.x - offsetX);
      const pixelY = Math.round(point.y - offsetY);
      if (pixelX < 0 || pixelY < 0 || pixelX >= context.canvas.width || pixelY >= context.canvas.height) {
        return;
      }

      context.fillRect(pixelX, pixelY, 1, 1);
    };

    const drawPixelLine = (start: { x: number; y: number }, end: { x: number; y: number }) => {
      let x0 = Math.round(start.x - offsetX);
      let y0 = Math.round(start.y - offsetY);
      const x1 = Math.round(end.x - offsetX);
      const y1 = Math.round(end.y - offsetY);
      const dx = Math.abs(x1 - x0);
      const dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let error = dx - dy;

      while (true) {
        if (x0 >= 0 && y0 >= 0 && x0 < context.canvas.width && y0 < context.canvas.height) {
          context.fillRect(x0, y0, 1, 1);
        }
        if (x0 === x1 && y0 === y1) {
          break;
        }

        const twiceError = error * 2;
        if (twiceError > -dy) {
          error -= dy;
          x0 += sx;
        }
        if (twiceError < dx) {
          error += dx;
          y0 += sy;
        }
      }
    };

    context.save();
    context.globalAlpha = stroke.opacity / 100;
    context.imageSmoothingEnabled = false;
    if (mode === 'layer' && stroke.mode === 'erase') {
      context.globalCompositeOperation = 'destination-out';
      context.fillStyle = '#000000';
    } else {
      context.globalCompositeOperation = 'source-over';
      context.fillStyle = mode === 'mask' ? (stroke.mode === 'erase' ? '#ffffff' : '#000000') : stroke.color;
    }

    if (stroke.points.length === 1) {
      drawPixel(firstPoint);
      context.restore();
      return;
    }

    for (let index = 1; index < stroke.points.length; index += 1) {
      drawPixelLine(stroke.points[index - 1], stroke.points[index]);
    }
    context.restore();
    return;
  }

  context.save();
  context.globalAlpha = stroke.opacity / 100;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = stroke.size;

  if (mode === 'layer' && stroke.mode === 'erase') {
    context.globalCompositeOperation = 'destination-out';
    context.strokeStyle = '#000000';
    context.fillStyle = '#000000';
  } else {
    context.globalCompositeOperation = 'source-over';
    context.strokeStyle = mode === 'mask' ? (stroke.mode === 'erase' ? '#ffffff' : '#000000') : stroke.color;
    context.fillStyle = mode === 'mask' ? (stroke.mode === 'erase' ? '#ffffff' : '#000000') : stroke.color;
  }

  if (stroke.points.length === 1) {
    context.beginPath();
    context.arc(firstPoint.x - offsetX, firstPoint.y - offsetY, stroke.size / 2, 0, Math.PI * 2);
    context.fill();
    context.restore();
    return;
  }

  context.beginPath();
  context.moveTo(firstPoint.x - offsetX, firstPoint.y - offsetY);
  stroke.points.slice(1).forEach((point) => {
    context.lineTo(point.x - offsetX, point.y - offsetY);
  });
  context.stroke();
  context.restore();
};

const createPath2DForVectorPath = (path: NonNullable<RenderableSceneLayer['path'] | NonNullable<RenderableSceneLayer['vectorMask']>['path']>) => {
  const result = new Path2D();
  const firstPoint = path.points[0];
  if (!firstPoint) {
    return result;
  }

  result.moveTo(firstPoint.x, firstPoint.y);
  path.points.slice(1).forEach((point, index) => {
    const previousPoint = path.points[index];
    const controlOut = previousPoint?.handleOut;
    const controlIn = point.handleIn;

    if (controlOut || controlIn) {
      result.bezierCurveTo(
        controlOut?.x ?? previousPoint.x,
        controlOut?.y ?? previousPoint.y,
        controlIn?.x ?? point.x,
        controlIn?.y ?? point.y,
        point.x,
        point.y,
      );
      return;
    }

    result.lineTo(point.x, point.y);
  });

  if (path.closed) {
    result.closePath();
  }

  return result;
};

const drawVectorPath = (
  context: CanvasRenderingContext2D,
  path: NonNullable<RenderableSceneLayer['path']>,
  fill: string | undefined,
  stroke: string | undefined,
  strokeWidth: number,
) => {
  const path2d = createPath2DForVectorPath(path);
  if (path.closed) {
    context.fillStyle = fill ?? '#000000';
    context.fill(path2d);
  }

  context.strokeStyle = stroke ?? fill ?? '#000000';
  context.lineWidth = strokeWidth;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.stroke(path2d);
};

const sampleAverageColor = (context: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
  const left = Math.max(0, Math.round(x - radius));
  const top = Math.max(0, Math.round(y - radius));
  const width = Math.max(1, Math.min(context.canvas.width - left, Math.round(radius * 2)));
  const height = Math.max(1, Math.min(context.canvas.height - top, Math.round(radius * 2)));
  const image = context.getImageData(left, top, width, height).data;

  let totalR = 0;
  let totalG = 0;
  let totalB = 0;
  let totalA = 0;
  let count = 0;

  for (let index = 0; index < image.length; index += 4) {
    const alpha = image[index + 3] / 255;
    if (alpha <= 0) {
      continue;
    }

    totalR += image[index] * alpha;
    totalG += image[index + 1] * alpha;
    totalB += image[index + 2] * alpha;
    totalA += alpha;
    count += 1;
  }

  if (count === 0 || totalA === 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  return {
    r: Math.round(totalR / totalA),
    g: Math.round(totalG / totalA),
    b: Math.round(totalB / totalA),
    a: clamp(totalA / count, 0, 1),
  };
};

const paintSoftCircle = (
  context: CanvasRenderingContext2D,
  point: { x: number; y: number },
  size: number,
  color: { r: number; g: number; b: number; a: number },
  opacity: number,
) => {
  const radius = Math.max(1, size / 2);
  const gradient = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
  gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${clamp(color.a * opacity, 0, 1)})`);
  gradient.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, Math.PI * 2);
  context.fill();
};

const applyRetouchStroke = async (
  context: CanvasRenderingContext2D,
  stroke: NonNullable<RenderableSceneLayer['retouches']>[number],
  sourceCanvas?: HTMLCanvasElement | null,
  transform?: RenderableSceneLayer['transform'],
) => {
  void transform;
  if (stroke.points.length === 0) {
    return;
  }

  const interpolatedPoints = stroke.points.flatMap((point, index, allPoints) => {
    if (index === 0) {
      return [point];
    }

    const previousPoint = allPoints[index - 1];
    const distance = Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y);
    const steps = Math.max(1, Math.ceil(distance / Math.max(1, stroke.size / 3)));
    return Array.from({ length: steps }, (_, stepIndex) => {
      const t = (stepIndex + 1) / steps;
      return {
        x: previousPoint.x + (point.x - previousPoint.x) * t,
        y: previousPoint.y + (point.y - previousPoint.y) * t,
        pressure: 1,
      };
    });
  });
  const originPoint = interpolatedPoints[0];
  const resolveSourcePoint = (point: { x: number; y: number }) =>
    stroke.sourcePoint && originPoint
      ? {
          x: stroke.sourcePoint.x + (point.x - originPoint.x),
          y: stroke.sourcePoint.y + (point.y - originPoint.y),
        }
      : point;

  if (stroke.tool === 'clone' && sourceCanvas && stroke.sourcePoint) {
    context.save();
    context.globalAlpha = stroke.opacity / 100;
    interpolatedPoints.forEach((point) => {
      const sourcePoint = resolveSourcePoint(point);
      const sampleX = Math.round(sourcePoint.x - stroke.size / 2);
      const sampleY = Math.round(sourcePoint.y - stroke.size / 2);
      const width = Math.max(1, Math.round(stroke.size));
      const height = Math.max(1, Math.round(stroke.size));
      context.drawImage(sourceCanvas, sampleX, sampleY, width, height, point.x - width / 2, point.y - height / 2, width, height);
    });
    context.restore();
    return;
  }

  if (stroke.tool === 'blur') {
    const blurSource = createCanvas(context.canvas.width, context.canvas.height);
    const blurSourceContext = blurSource.getContext('2d');
    if (blurSourceContext) {
      blurSourceContext.drawImage(context.canvas, 0, 0);
    }

    interpolatedPoints.forEach((point) => {
      const radius = Math.max(1, stroke.size / 2);
      context.save();
      context.globalAlpha = stroke.opacity / 100;
      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.clip();
      context.filter = `blur(${Math.max(1, stroke.size / 10)}px)`;
      context.drawImage(blurSource, 0, 0);
      context.restore();
    });
    return;
  }

  interpolatedPoints.forEach((point) => {
    const radius = Math.max(1, stroke.size / 2);
    const sampled = sampleAverageColor(context, point.x, point.y, radius);
    let nextColor = sampled;

    if (stroke.tool === 'dodge') {
      nextColor = {
        ...sampled,
        r: Math.min(255, Math.round(sampled.r + 42)),
        g: Math.min(255, Math.round(sampled.g + 42)),
        b: Math.min(255, Math.round(sampled.b + 42)),
      };
    } else if (stroke.tool === 'historyBrush' && sourceCanvas) {
      const sourceContext = sourceCanvas.getContext('2d');
      if (sourceContext) {
        const sourcePoint = resolveSourcePoint(point);
        nextColor = sampleAverageColor(sourceContext, sourcePoint.x, sourcePoint.y, radius);
      }
    } else if (stroke.tool === 'healing' && sourceCanvas) {
      const sourceContext = sourceCanvas.getContext('2d');
      if (sourceContext) {
        const sourcePoint = resolveSourcePoint(point);
        const sourceColor = sampleAverageColor(sourceContext, sourcePoint.x, sourcePoint.y, radius);
        nextColor = {
          r: Math.round((sourceColor.r + sampled.r) / 2),
          g: Math.round((sourceColor.g + sampled.g) / 2),
          b: Math.round((sourceColor.b + sampled.b) / 2),
          a: Math.max(sourceColor.a, sampled.a),
        };
      }
    }

    paintSoftCircle(context, point, stroke.size, nextColor, stroke.opacity / 100);
  });
};

const createLayerMaskCanvas = async (document: Document, layer: RenderableSceneLayer) => {
  if (!layer.mask?.enabled) {
    return null;
  }
  return renderMaskToCanvas(layer.mask, layer.transform, document.width, document.height, {
    fillFullCanvas: layer.name === 'Background',
  });
};

const renderPixelLayer = async (document: Document, layer: RenderableSceneLayer) => {
  const canvas = createCanvas(document.width, document.height);
  const context = canvas.getContext('2d');
  if (!context) {
    return canvas;
  }
  const bounds = getTransformBounds(layer.transform);

  if (layer.name === 'Background') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, document.width, document.height);
  } else {
    withFlippedTransformContext(context, layer.transform, () => {
      context.fillStyle = layer.fill ?? '#94a3b8';
      context.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
    });
  }

  if (layer.imageDataUrl) {
    const image = await loadImage(layer.imageDataUrl);
    withFlippedTransformContext(context, layer.transform, () => {
      configureCanvasTransformResize(
        context,
        {
          sourceWidth: Math.max(1, Math.round(image.naturalWidth || image.width)),
          sourceHeight: Math.max(1, Math.round(image.naturalHeight || image.height)),
          destinationWidth: Math.max(1, Math.round(bounds.width)),
          destinationHeight: Math.max(1, Math.round(bounds.height)),
        },
        'bilinear',
        'final-composite',
      );
      context.drawImage(image, bounds.x, bounds.y, bounds.width, bounds.height);
    });
  }

  layer.gradients?.forEach((gradient) => {
    withFlippedTransformContext(context, layer.transform, () => {
      const fill = context.createLinearGradient(
        gradient.start.x,
        gradient.start.y,
        gradient.end.x,
        gradient.end.y,
      );
      gradient.stops.forEach((stop) => {
        fill.addColorStop(stop.offset, stop.color);
      });
      context.save();
      context.globalAlpha = gradient.stops.reduce((sum, stop) => sum + stop.opacity, 0) / Math.max(1, gradient.stops.length);
      context.fillStyle = fill;
      const fillBounds = gradient.clipBounds ?? bounds;
      context.fillRect(fillBounds.x, fillBounds.y, fillBounds.width, fillBounds.height);
      context.restore();
    });
  });

  layer.strokes?.forEach((stroke) =>
    withFlippedTransformContext(context, layer.transform, () => drawStrokePath(context, stroke, 0, 0, 'layer')),
  );

  const sourceCanvas = createCanvas(document.width, document.height);
  const sourceContext = sourceCanvas.getContext('2d');
  if (sourceContext) {
    sourceContext.drawImage(canvas, 0, 0);
  }

  for (const retouch of layer.retouches ?? []) {
    await applyRetouchStroke(context, retouch, sourceContext ? sourceCanvas : null, layer.transform);
  }

  return canvas;
};

export const renderEditableRasterLayerToCanvas = async (document: Document, layerId: string) => {
  const layer = document.scene.layers.find((entry) => entry.id === layerId);
  if (!layer || layer.kind !== 'raster') {
    return null;
  }

  const fullCanvas = await renderPixelLayer(document, layer);
  const bounds = getTransformBounds(layer.transform);
  const localCanvas = createCanvas(bounds.width, bounds.height);
  const localContext = localCanvas.getContext('2d');
  if (!localContext) {
    return null;
  }

  localContext.drawImage(
    fullCanvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height,
  );

  return localCanvas;
};

export const renderSceneLayerToCanvas = async (
  document: Document,
  layer: RenderableSceneLayer,
  options: CompositeRenderOptions = {},
) => {
  const signature = getLayerRenderSignature(document, layer);
  const cached = options.preferLayerCache === false ? null : layerCanvasCache.get(layer.id);
  if (cached && cached.signature === signature) {
    return cloneCanvas(cached.canvas);
  }

  const canvas = createCanvas(document.width, document.height);
  const context = canvas.getContext('2d');
  if (!context) {
    return canvas;
  }

  if (layer.kind === 'text') {
    const bounds = getTransformBounds(layer.transform);
    withFlippedTransformContext(context, layer.transform, () => {
      context.font = resolveCanvasTextFont(layer.fontFamily, layer.fontSize ?? 48).cssFont;
      context.fillStyle = layer.textColor ?? '#000000';
      context.textBaseline = 'top';
      context.textAlign = layer.textAlign ?? 'left';
      const lines = (layer.text ?? '').split('\n');
      const lineHeight = (layer.fontSize ?? 48) * (layer.leading ?? 1.1);
      lines.forEach((line, index) => {
        const anchorX =
          (layer.textAlign ?? 'left') === 'center'
            ? bounds.centerX
            : (layer.textAlign ?? 'left') === 'right'
              ? bounds.right
              : bounds.x;
        context.fillText(
          line,
          anchorX,
          bounds.y + index * lineHeight,
          layer.textMode === 'box' ? Math.max(24, bounds.width) : undefined,
        );
      });
    });
  } else if (layer.kind === 'shape') {
    const bounds = getTransformBounds(layer.transform);
    withFlippedTransformContext(context, layer.transform, () => {
      context.fillStyle = layer.fill ?? '#000000';
      if (layer.shape === 'path' && layer.path) {
        drawVectorPath(context, layer.path, layer.fill, layer.stroke, Math.max(1, layer.strokeWidth ?? 2));
      } else if (layer.shape === 'ellipse') {
        context.beginPath();
        context.ellipse(
          bounds.centerX,
          bounds.centerY,
          bounds.width / 2,
          bounds.height / 2,
          0,
          0,
          Math.PI * 2,
        );
        context.fill();
      } else if (layer.shape === 'line') {
        context.strokeStyle = layer.stroke ?? layer.fill ?? '#000000';
        context.lineWidth = layer.strokeWidth ?? 4;
        context.beginPath();
        context.moveTo(bounds.x, bounds.centerY);
        context.lineTo(bounds.right, bounds.centerY);
        context.stroke();
      } else {
        context.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
      }
    });
  } else if (layer.kind === 'smartObject' || layer.kind === 'raster') {
    const pixelsCanvas = await renderPixelLayer(document, layer);
    context.drawImage(pixelsCanvas, 0, 0);

    if (layer.kind === 'smartObject' && layer.name !== 'Background') {
      const bounds = getTransformBounds(layer.transform);
      context.save();
      context.strokeStyle = 'rgba(255,255,255,0.72)';
      context.lineWidth = 3;
      context.setLineDash([12, 10]);
      context.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
      context.restore();
    }
  }

  if (layer.mask?.enabled) {
    const maskCanvas = await createLayerMaskCanvas(document, layer);
    if (maskCanvas) {
      context.save();
      context.globalCompositeOperation = 'destination-in';
      context.drawImage(maskCanvas, 0, 0);
      context.restore();
    }
  }

  if (layer.vectorMask?.enabled) {
    const vectorMaskPath = layer.vectorMask.path;
    withFlippedTransformContext(context, layer.transform, () => {
      context.save();
      context.globalCompositeOperation = 'destination-in';
      context.fillStyle = '#ffffff';
      context.fill(createPath2DForVectorPath(vectorMaskPath));
      context.restore();
    });
  }

  if (!layer.effects?.dropShadow?.enabled && !layer.effects?.stroke?.enabled) {
    if (options.preferLayerCache !== false) {
      touchCacheEntry(layerCanvasCache, layer.id, { signature, canvas: cloneCanvas(canvas) }, MAX_LAYER_CACHE_ENTRIES);
    }
    return canvas;
  }

  const effectedCanvas = createCanvas(document.width, document.height);
  const effectedContext = effectedCanvas.getContext('2d');
  if (!effectedContext) {
    return canvas;
  }

  if (layer.effects.dropShadow?.enabled) {
    const shadowBase = createCanvas(document.width, document.height);
    const shadowBaseContext = shadowBase.getContext('2d');
    if (shadowBaseContext) {
      shadowBaseContext.drawImage(canvas, layer.effects.dropShadow.offsetX, layer.effects.dropShadow.offsetY);
      shadowBaseContext.globalCompositeOperation = 'source-in';
      shadowBaseContext.fillStyle = hexToRgba(layer.effects.dropShadow.color, layer.effects.dropShadow.opacity / 100);
      shadowBaseContext.fillRect(0, 0, shadowBase.width, shadowBase.height);
      effectedContext.filter = `blur(${layer.effects.dropShadow.blur}px)`;
      effectedContext.drawImage(shadowBase, 0, 0);
      effectedContext.filter = 'none';
    }
  }

  effectedContext.drawImage(canvas, 0, 0);

  if (layer.effects.stroke?.enabled && layer.shape !== 'line' && layer.shape !== 'path') {
    const bounds = getTransformBounds(layer.transform);
    effectedContext.save();
    effectedContext.strokeStyle = layer.effects.stroke.color;
    effectedContext.lineWidth = layer.effects.stroke.size;
    if (layer.kind === 'shape' && layer.shape === 'ellipse') {
      effectedContext.beginPath();
      effectedContext.ellipse(
        bounds.centerX,
        bounds.centerY,
        Math.max(1, bounds.width / 2 - layer.effects.stroke.size / 2),
        Math.max(1, bounds.height / 2 - layer.effects.stroke.size / 2),
        0,
        0,
        Math.PI * 2,
      );
      effectedContext.stroke();
    } else {
      effectedContext.strokeRect(
        bounds.x + layer.effects.stroke.size / 2,
        bounds.y + layer.effects.stroke.size / 2,
        Math.max(1, bounds.width - layer.effects.stroke.size),
        Math.max(1, bounds.height - layer.effects.stroke.size),
      );
    }
    effectedContext.restore();
  }

  if (layer.effects.stroke?.enabled && layer.shape === 'path' && layer.path) {
    const effectStroke = layer.effects.stroke;
    const path = layer.path;
    withFlippedTransformContext(effectedContext, layer.transform, () => {
      effectedContext.save();
      drawVectorPath(effectedContext, path, layer.fill, effectStroke.color, effectStroke.size);
      effectedContext.restore();
    });
  }

  if (options.preferLayerCache !== false) {
    touchCacheEntry(layerCanvasCache, layer.id, { signature, canvas: cloneCanvas(effectedCanvas) }, MAX_LAYER_CACHE_ENTRIES);
  }
  return effectedCanvas;
};

const applyAdjustmentLayer = (canvas: HTMLCanvasElement, layer: RenderableSceneLayer) => {
  const context = canvas.getContext('2d');
  if (!context || layer.kind !== 'adjustment' || !layer.settings) {
    return;
  }

  if (!layer.adjustment) {
    return;
  }

  const adjustmentPolicy = resolveAdjustmentFilterPolicy(layer.adjustment);
  if (adjustmentPolicy.executionPath !== 'cpu-canvas') {
    return;
  }
  assertFilterGraphWithinPolicy({
    width: canvas.width,
    height: canvas.height,
    filterCount: 1,
    purpose: 'adjustment-layer',
  });

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;

  for (let index = 0; index < data.length; index += 4) {
    const adjusted = applyAdjustmentFilterToPixel(
      {
        r: data[index],
        g: data[index + 1],
        b: data[index + 2],
        a: data[index + 3],
      },
      layer.settings,
      layer.opacity,
      layer.strength ?? 100,
    );

    data[index] = adjusted.r;
    data[index + 1] = adjusted.g;
    data[index + 2] = adjusted.b;
    data[index + 3] = adjusted.a;
  }

  context.putImageData(image, 0, 0);
};

const applyClippingMask = async (
  document: Document,
  layerCanvas: HTMLCanvasElement,
  layer: RenderableSceneLayer,
  sceneLayersById: Map<string, RenderableSceneLayer>,
) => {
  if (!layer.isClippingMask || !layer.clippedToLayerId) {
    return layerCanvas;
  }

  const clipTarget = sceneLayersById.get(layer.clippedToLayerId);
  if (!clipTarget) {
    return layerCanvas;
  }

  const clipTargetCanvas = await renderSceneLayerToCanvas(document, clipTarget, {
    preferLayerCache: true,
  });
  const clippedCanvas = createCanvas(document.width, document.height);
  const clippedContext = clippedCanvas.getContext('2d');
  if (!clippedContext) {
    return layerCanvas;
  }

  clippedContext.drawImage(layerCanvas, 0, 0);
  clippedContext.globalCompositeOperation = 'destination-in';
  clippedContext.drawImage(clipTargetCanvas, 0, 0);

  return clippedCanvas;
};

const compositeCanvas = (
  context: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  opacity: number,
  blendMode: string,
  booleanOperation?: 'add' | 'subtract' | 'intersect' | 'exclude',
) => {
  context.save();
  context.globalAlpha = clamp(opacity / 100, 0, 1);
  if (booleanOperation === 'subtract') {
    context.globalCompositeOperation = 'destination-out';
  } else if (booleanOperation === 'intersect') {
    context.globalCompositeOperation = 'source-in';
  } else if (booleanOperation === 'exclude') {
    context.globalCompositeOperation = 'xor';
  } else {
    context.globalCompositeOperation = resolveCanvasCompositeOperation(blendMode as Layer['blendMode']);
  }
  context.drawImage(sourceCanvas, 0, 0);
  context.restore();
};

const getRootLayerIds = (document: Document) =>
  document.layers
    .filter((layer) => layer.depth === 0)
    .map((layer) => layer.id)
    .reverse();

const buildLayerMaps = (document: Document) => ({
  viewLayersById: new Map(document.layers.map((layer) => [layer.id, layer])),
  sceneLayersById: new Map(document.scene.layers.map((layer) => [layer.id, layer])),
});

const compositeLayerIds = async (
  document: Document,
  layerIds: string[],
  context: CanvasRenderingContext2D,
  viewLayersById: Map<string, Layer>,
  sceneLayersById: Map<string, RenderableSceneLayer>,
  options: CompositeRenderOptions = {},
) => {
  for (const layerId of layerIds) {
    const viewLayer = viewLayersById.get(layerId);
    const sceneLayer = sceneLayersById.get(layerId);
    if (!viewLayer || !viewLayer.visible) {
      continue;
    }

    if (viewLayer.kind === 'group') {
      if (!shouldIsolateGroupComposite(viewLayer.blendMode, viewLayer.opacity)) {
        await compositeLayerIds(document, viewLayer.children ?? [], context, viewLayersById, sceneLayersById, options);
        continue;
      }

      const groupCanvas = createCanvas(document.width, document.height);
      const groupContext = groupCanvas.getContext('2d');
      if (!groupContext) {
        continue;
      }

      await compositeLayerIds(document, viewLayer.children ?? [], groupContext, viewLayersById, sceneLayersById, options);
      compositeCanvas(context, groupCanvas, viewLayer.opacity, viewLayer.blendMode);
      continue;
    }

    if (viewLayer.kind === 'adjustment') {
      if (sceneLayer) {
        applyAdjustmentLayer(context.canvas, sceneLayer);
      }
      continue;
    }

    if (!sceneLayer || !layerSupportsPixels(viewLayer)) {
      continue;
    }

    const layerCanvas = await renderSceneLayerToCanvas(document, sceneLayer, options);
    const clippedCanvas = await applyClippingMask(document, layerCanvas, sceneLayer, sceneLayersById);
    compositeCanvas(context, clippedCanvas, sceneLayer.opacity, sceneLayer.blendMode, sceneLayer.kind === 'shape' ? sceneLayer.booleanOperation : undefined);
  }
};

const createScaledPreviewCanvas = (source: HTMLCanvasElement, maxPreviewPixels?: number) => {
  if (!maxPreviewPixels) {
    return source;
  }

  const sourcePixels = source.width * source.height;
  if (sourcePixels <= maxPreviewPixels) {
    return source;
  }

  const scale = Math.sqrt(maxPreviewPixels / sourcePixels);
  const canvas = createCanvas(source.width * scale, source.height * scale);
  const context = canvas.getContext('2d');
  if (!context) {
    return source;
  }

  configureCanvasTransformResize(
    context,
    {
      sourceWidth: source.width,
      sourceHeight: source.height,
      destinationWidth: canvas.width,
      destinationHeight: canvas.height,
    },
    'bilinear',
    'downscale-preview',
  );
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
};

const resolvePreviewCanvasDimensions = (width: number, height: number, maxPreviewPixels?: number) => {
  if (!maxPreviewPixels) {
    return { width, height };
  }

  const sourcePixels = width * height;
  if (sourcePixels <= maxPreviewPixels) {
    return { width, height };
  }

  const scale = Math.sqrt(maxPreviewPixels / sourcePixels);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
};

export const renderDocumentComposite = async (document: Document, options: CompositeRenderOptions = {}) => {
  const signature = getDocumentCompositeSignature(document, options);
  const cached = options.preferDocumentCache === false ? null : documentCanvasCache.get(document.id);
  if (cached && cached.signature === signature) {
    return cloneCanvas(cached.canvas);
  }

  if (options.preferDocumentCache !== false && documentTileCanvasCache) {
    const previewSize = resolvePreviewCanvasDimensions(document.width, document.height, options.maxPreviewPixels);
    const tiledCanvas = await documentTileCanvasCache.getCanvas(signature, previewSize.width, previewSize.height);
    if (tiledCanvas) {
      touchCacheEntry(documentCanvasCache, document.id, { signature, canvas: cloneCanvas(tiledCanvas) }, MAX_DOCUMENT_CACHE_ENTRIES);
      return tiledCanvas;
    }
  }

  const canvas = createCanvas(document.width, document.height);
  const context = canvas.getContext('2d');
  if (!context) {
    return canvas;
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  const { viewLayersById, sceneLayersById } = buildLayerMaps(document);
  await compositeLayerIds(document, getRootLayerIds(document), context, viewLayersById, sceneLayersById, options);
  const previewCanvas = createScaledPreviewCanvas(canvas, options.maxPreviewPixels);

  if (options.preferDocumentCache !== false) {
    touchCacheEntry(documentCanvasCache, document.id, { signature, canvas: cloneCanvas(previewCanvas) }, MAX_DOCUMENT_CACHE_ENTRIES);
    documentTileCanvasCache?.putCanvas(signature, previewCanvas);
  }

  return previewCanvas;
};

export const renderDocumentCompositeToDataUrl = async (document: Document, options: CompositeRenderOptions = {}) => {
  const canvas = await renderDocumentComposite(document, options);
  return canvas.toDataURL('image/png');
};

export const renderDocumentCompositeToBlobUrl = async (document: Document, options: CompositeRenderOptions = {}) => {
  const canvas = await renderDocumentComposite(document, options);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (nextBlob) {
        resolve(nextBlob);
        return;
      }

      reject(new Error('Preview blob generation failed'));
    }, 'image/png');
  });

  return URL.createObjectURL(blob);
};

export const renderIsolatedLayerToDataUrl = async (document: Document, layerId: string) => {
  const layer = document.scene.layers.find((entry) => entry.id === layerId);
  if (!layer) {
    throw new Error(`Layer not found: ${layerId}`);
  }

  const canvas = await renderSceneLayerToCanvas(document, layer, { preferLayerCache: false });
  return canvas.toDataURL('image/png');
};

export const sampleLayerAlphaAtPoint = (
  document: Document,
  layerId: string,
  point: { x: number; y: number },
) => {
  const layer = document.scene.layers.find((entry) => entry.id === layerId);
  if (!layer) {
    return 0;
  }

  const cached = layerCanvasCache.get(layerId);
  if (cached && cached.signature === getLayerRenderSignature(document, layer)) {
    return sampleCanvasAlphaAtPoint(cached.canvas, point.x, point.y);
  }

  return 0;
};
