import type { Layer } from '../types/editor.ts';
import { planTextRasterization } from './textVectorPolicy.ts';

export interface TextRasterizationResult {
  imageDataUrl: string;
  transform: Layer['transform'];
  pixelWidth: number;
  pixelHeight: number;
  devicePixelRatio: number;
}

export const rasterizeTextLayerToImageData = (
  layer: Layer,
  createCanvas: (width: number, height: number) => HTMLCanvasElement,
  devicePixelRatio = 1,
): TextRasterizationResult | null => {
  if (layer.kind !== 'text') {
    return null;
  }

  const plan = planTextRasterization({
    text: layer.textContent,
    fontFamily: layer.fontFamily,
    fontSize: layer.fontSize,
    leading: layer.leading,
    textMode: layer.textMode,
    transform: layer.transform,
  }, devicePixelRatio);

  if (!plan.withinPixelBudget) {
    throw new Error('Text rasterize exceeds the configured pixel budget.');
  }

  const canvas = createCanvas(plan.pixelWidth, plan.pixelHeight);
  const context = canvas.getContext('2d');
  if (!context) {
    return null;
  }

  context.save();
  context.scale(plan.devicePixelRatio, plan.devicePixelRatio);
  context.font = plan.font.cssFont;
  context.fillStyle = layer.textColor ?? '#000000';
  context.textBaseline = 'top';
  context.textAlign = layer.textAlign ?? 'left';
  const anchorX =
    (layer.textAlign ?? 'left') === 'center'
      ? plan.cssWidth / 2
      : (layer.textAlign ?? 'left') === 'right'
        ? plan.cssWidth
        : 0;

  plan.lines.forEach((line, index) => {
    context.fillText(
      line,
      anchorX,
      index * plan.lineHeight,
      layer.textMode === 'box' ? Math.max(24, plan.cssWidth) : undefined,
    );
  });
  context.restore();

  return {
    imageDataUrl: canvas.toDataURL('image/png'),
    transform: {
      ...layer.transform,
      width: plan.cssWidth,
      height: plan.cssHeight,
    },
    pixelWidth: plan.pixelWidth,
    pixelHeight: plan.pixelHeight,
    devicePixelRatio: plan.devicePixelRatio,
  };
};
