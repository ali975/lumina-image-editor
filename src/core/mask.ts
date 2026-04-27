import { drawBrushStrokeToContext } from './brushRenderer2d';
import type { BrushStroke, LayerMaskState, LayerTransform } from './types';
import { getTransformBounds, withFlippedTransformContext } from './transform';

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const drawMaskStrokeToContext = (context: CanvasRenderingContext2D, stroke: BrushStroke) => {
  if (stroke.dabs && stroke.dabs.length > 0) {
    drawBrushStrokeToContext(context, stroke, 'mask');
    return;
  }

  const alpha = Math.max(0, Math.min(1, stroke.opacity / 100));
  const isRevealStroke = stroke.mode === 'erase';
  context.save();
  context.globalCompositeOperation = isRevealStroke ? 'source-over' : 'destination-out';
  context.strokeStyle = isRevealStroke ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
  context.fillStyle = context.strokeStyle;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = Math.max(1, stroke.size);

  if (stroke.points.length === 1) {
    const point = stroke.points[0];
    context.beginPath();
    context.arc(point.x, point.y, Math.max(0.5, stroke.size / 2), 0, Math.PI * 2);
    context.fill();
    context.restore();
    return;
  }

  context.beginPath();
  stroke.points.forEach((point, index) => {
    if (index === 0) {
      context.moveTo(point.x, point.y);
      return;
    }

    context.lineTo(point.x, point.y);
  });
  context.stroke();
  context.restore();
};

const serializeMaskStroke = (stroke: BrushStroke, transform: LayerTransform) => {
  const strokeColor = stroke.mode === 'erase' ? '#ffffff' : '#000000';
  const points = stroke.points
    .map((point) => `${point.x - transform.x},${point.y - transform.y}`)
    .join(' ');

  if (stroke.points.length === 1) {
    const point = stroke.points[0];
    return `<circle cx="${point.x - transform.x}" cy="${point.y - transform.y}" r="${stroke.size / 2}" fill="${strokeColor}" fill-opacity="${stroke.opacity / 100}" />`;
  }

  return `<polyline points="${points}" fill="none" stroke="${strokeColor}" stroke-opacity="${stroke.opacity / 100}" stroke-width="${stroke.size}" stroke-linecap="round" stroke-linejoin="round" />`;
};

const serializeMaskBody = (
  mask: LayerMaskState,
  transform: LayerTransform,
  width: number,
  height: number,
  blurId: string,
) => {
  const baseOpacity = Math.max(0, Math.min(1, mask.density / 100));
  const featherRadius = Math.max(0, Math.min(24, mask.feather / 6));
  const blurFilter =
    featherRadius > 0
      ? `<filter id="${blurId}"><feGaussianBlur stdDeviation="${featherRadius}" /></filter>`
      : '';
  const selectionMarkup = mask.selectionBounds
    ? `<rect x="${Math.max(0, mask.selectionBounds.x - transform.x)}" y="${Math.max(0, mask.selectionBounds.y - transform.y)}" width="${mask.selectionBounds.width}" height="${mask.selectionBounds.height}" fill="#ffffff" />`
    : '';
  const strokeMarkup = mask.strokes.map((stroke) => serializeMaskStroke(stroke, transform)).join('');

  return `
    <defs>${blurFilter}</defs>
    <rect x="0" y="0" width="${width}" height="${height}" fill="${mask.selectionBounds ? '#000000' : '#ffffff'}" fill-opacity="${baseOpacity}" />
    <g${featherRadius > 0 ? ` filter="url(#${blurId})"` : ''}>${selectionMarkup}${strokeMarkup}</g>
  `;
};

export const createMaskDataUrl = (mask: LayerMaskState, transform: LayerTransform, width: number, height: number) => {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${serializeMaskBody(mask, transform, width, height, 'mask-blur')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
};

export const createMaskDefinitionMarkup = (
  maskId: string,
  mask: LayerMaskState,
  transform: LayerTransform,
  width: number,
  height: number,
) =>
  `<mask id="${maskId}" maskUnits="userSpaceOnUse" x="${transform.x}" y="${transform.y}" width="${width}" height="${height}">
    <g transform="translate(${transform.x} ${transform.y})">
      ${serializeMaskBody(mask, transform, width, height, `${maskId}-blur`)}
    </g>
  </mask>`;

export const renderMaskToCanvas = (
  mask: LayerMaskState,
  transform: LayerTransform,
  documentWidth: number,
  documentHeight: number,
  options: { fillFullCanvas?: boolean } = {},
) => {
  const canvas = createCanvas(documentWidth, documentHeight);
  const context = canvas.getContext('2d');
  if (!context) {
    return canvas;
  }

  const left = options.fillFullCanvas ? 0 : transform.x;
  const top = options.fillFullCanvas ? 0 : transform.y;
  const bounds = getTransformBounds(transform);
  const width = options.fillFullCanvas ? documentWidth : bounds.width;
  const height = options.fillFullCanvas ? documentHeight : bounds.height;

  context.clearRect(0, 0, documentWidth, documentHeight);
  withFlippedTransformContext(context, transform, () => {
    context.fillStyle = `rgba(${mask.selectionBounds ? '0,0,0' : '255,255,255'},${Math.max(0, Math.min(1, mask.density / 100))})`;
    context.fillRect(left, top, width, height);

    if (mask.selectionBounds) {
      context.fillStyle = '#ffffff';
      context.fillRect(
        mask.selectionBounds.x,
        mask.selectionBounds.y,
        mask.selectionBounds.width,
        mask.selectionBounds.height,
      );
    }

    mask.strokes.forEach((stroke) => drawMaskStrokeToContext(context, stroke));
  });

  if (mask.feather <= 0) {
    return canvas;
  }

  const blurredCanvas = createCanvas(documentWidth, documentHeight);
  const blurredContext = blurredCanvas.getContext('2d');
  if (!blurredContext) {
    return canvas;
  }

  blurredContext.filter = `blur(${Math.min(16, mask.feather / 4)}px)`;
  blurredContext.drawImage(canvas, 0, 0);
  return blurredCanvas;
};
