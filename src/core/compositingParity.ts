import { resolveCanvasCompositeOperation } from './compositingPolicy.ts';
import type { BlendMode } from './types.ts';

export interface PixelRgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface CompositingParityFixture {
  id: string;
  mode: BlendMode;
  backdrop: PixelRgba;
  source: PixelRgba;
  opacity: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const toUnit = (pixel: PixelRgba) => ({
  r: clamp(pixel.r / 255, 0, 1),
  g: clamp(pixel.g / 255, 0, 1),
  b: clamp(pixel.b / 255, 0, 1),
  a: clamp(pixel.a / 255, 0, 1),
});

const fromUnit = (pixel: { r: number; g: number; b: number; a: number }): PixelRgba => ({
  r: Math.round(clamp(pixel.r, 0, 1) * 255),
  g: Math.round(clamp(pixel.g, 0, 1) * 255),
  b: Math.round(clamp(pixel.b, 0, 1) * 255),
  a: Math.round(clamp(pixel.a, 0, 1) * 255),
});

const blendChannel = (mode: BlendMode, backdrop: number, source: number) => {
  switch (mode) {
    case 'multiply':
      return backdrop * source;
    case 'screen':
      return 1 - (1 - backdrop) * (1 - source);
    case 'overlay':
      return backdrop <= 0.5 ? 2 * backdrop * source : 1 - 2 * (1 - backdrop) * (1 - source);
    case 'soft-light':
      return source <= 0.5
        ? backdrop - (1 - 2 * source) * backdrop * (1 - backdrop)
        : backdrop + (2 * source - 1) * (Math.sqrt(backdrop) - backdrop);
    default:
      return source;
  }
};

export const compositeBlendPixel = (
  backdropPixel: PixelRgba,
  sourcePixel: PixelRgba,
  mode: BlendMode,
  opacity: number,
) => {
  const backdrop = toUnit(backdropPixel);
  const source = toUnit(sourcePixel);
  const sourceAlpha = source.a * clamp(opacity / 100, 0, 1);
  const outputAlpha = sourceAlpha + backdrop.a * (1 - sourceAlpha);
  if (outputAlpha <= 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  const blended = {
    r: blendChannel(mode, backdrop.r, source.r),
    g: blendChannel(mode, backdrop.g, source.g),
    b: blendChannel(mode, backdrop.b, source.b),
  };

  const output = {
    r: ((1 - sourceAlpha) * backdrop.a * backdrop.r + sourceAlpha * ((1 - backdrop.a) * source.r + backdrop.a * blended.r)) / outputAlpha,
    g: ((1 - sourceAlpha) * backdrop.a * backdrop.g + sourceAlpha * ((1 - backdrop.a) * source.g + backdrop.a * blended.g)) / outputAlpha,
    b: ((1 - sourceAlpha) * backdrop.a * backdrop.b + sourceAlpha * ((1 - backdrop.a) * source.b + backdrop.a * blended.b)) / outputAlpha,
    a: outputAlpha,
  };

  return fromUnit(output);
};

export const materializeCompositingFixture = (fixture: CompositingParityFixture) => ({
  id: fixture.id,
  canvasOperation: resolveCanvasCompositeOperation(fixture.mode),
  result: compositeBlendPixel(fixture.backdrop, fixture.source, fixture.mode, fixture.opacity),
});

export const shouldIsolateGroupComposite = (blendMode: BlendMode, opacity: number) =>
  !(blendMode === 'normal' && Math.round(opacity) >= 100);
