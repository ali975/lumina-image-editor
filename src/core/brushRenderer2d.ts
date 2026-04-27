import { getBrushStrokeDabs } from './brushEngine';
import type { BrushStroke } from './types';

type BrushRenderTarget = 'layer' | 'mask' | 'preview';
type BrushRenderableStroke = Omit<BrushStroke, 'id'> & { id?: string };

const MAX_STAMP_CACHE_ENTRIES = 96;

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return canvas;
};

const stampCache = new Map<string, HTMLCanvasElement>();

const touchCacheEntry = (key: string, canvas: HTMLCanvasElement) => {
  if (stampCache.has(key)) {
    stampCache.delete(key);
  }

  stampCache.set(key, canvas);
  while (stampCache.size > MAX_STAMP_CACHE_ENTRIES) {
    const oldestKey = stampCache.keys().next().value as string | undefined;
    if (!oldestKey) {
      break;
    }
    stampCache.delete(oldestKey);
  }
};

const createBrushStamp = (diameter: number, hardness: number, color: string) => {
  const padding = 4;
  const canvas = createCanvas(diameter + padding * 2, diameter + padding * 2);
  const context = canvas.getContext('2d');
  if (!context) {
    return canvas;
  }

  const radius = Math.max(0.5, diameter / 2);
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const hardRadius = Math.max(0, Math.min(radius, radius * (hardness / 100)));
  const gradient = context.createRadialGradient(centerX, centerY, hardRadius, centerX, centerY, radius);

  if (hardRadius <= 0.5) {
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
  } else if (hardRadius >= radius - 0.5) {
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color);
  } else {
    gradient.addColorStop(0, color);
    gradient.addColorStop(Math.max(0.01, hardRadius / radius), color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
  }

  context.fillStyle = gradient;
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, Math.PI * 2);
  context.fill();

  return canvas;
};

const resolveStamp = (diameter: number, hardness: number, color: string) => {
  const key = `${Math.round(diameter * 100) / 100}:${Math.round(hardness)}:${color}`;
  const cached = stampCache.get(key);
  if (cached) {
    touchCacheEntry(key, cached);
    return cached;
  }

  const stamp = createBrushStamp(diameter, hardness, color);
  touchCacheEntry(key, stamp);
  return stamp;
};

const resolveBrushRenderStyle = (stroke: BrushRenderableStroke, target: BrushRenderTarget) => {
  if (target === 'preview') {
    return {
      compositeOperation: 'source-over' as GlobalCompositeOperation,
      color: stroke.color,
    };
  }

  if (target === 'mask') {
    return stroke.mode === 'erase'
      ? {
          compositeOperation: 'source-over' as GlobalCompositeOperation,
          color: '#ffffff',
        }
      : {
          compositeOperation: 'destination-out' as GlobalCompositeOperation,
          color: '#000000',
        };
  }

  return stroke.mode === 'erase'
    ? {
        compositeOperation: 'destination-out' as GlobalCompositeOperation,
        color: '#000000',
      }
    : {
        compositeOperation: 'source-over' as GlobalCompositeOperation,
        color: stroke.color,
      };
};

export const drawBrushStrokeToContext = (
  context: CanvasRenderingContext2D,
  stroke: BrushRenderableStroke,
  target: BrushRenderTarget,
) => {
  const dabs = getBrushStrokeDabs(stroke);
  if (dabs.length === 0) {
    return;
  }

  const style = resolveBrushRenderStyle(stroke, target);
  context.save();
  context.globalCompositeOperation = style.compositeOperation;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  for (const dab of dabs) {
    const diameter = Math.max(1, dab.radius * 2);
    const stamp = resolveStamp(diameter, dab.hardness, style.color);
    context.globalAlpha = Math.max(0.01, Math.min(1, dab.opacity));
    context.drawImage(
      stamp,
      dab.x - stamp.width / 2,
      dab.y - stamp.height / 2,
    );
  }

  context.restore();
};
