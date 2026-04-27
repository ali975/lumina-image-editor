import type { LayerTransform, RasterLayerNode, TextLayerNode } from './types.ts';

export type TextFontSource = 'system-or-local' | 'substituted-default';
export type TextLayerEditability = 'editable-text-layer' | 'rasterized-pixel-layer';

export interface TextFontResolution {
  requestedFamily: string;
  fontFamily: string;
  cssFontFamily: string;
  source: TextFontSource;
  licenseStatus: 'user-or-system-provided';
  warnings: string[];
}

export interface TextLayerRuntimeContract {
  editability: TextLayerEditability;
  rasterizeBehavior: 'explicit-conversion-required';
  psdTextImport: 'metadata-only-no-native-editable-text';
  fontResolution: TextFontResolution;
}

export interface TextRasterizationPlan {
  cssWidth: number;
  cssHeight: number;
  pixelWidth: number;
  pixelHeight: number;
  devicePixelRatio: number;
  lineHeight: number;
  lines: string[];
  font: ReturnType<typeof resolveCanvasTextFont>;
  withinPixelBudget: boolean;
}

export interface VectorPathFixture {
  id: string;
  path: {
    closed: boolean;
    points: Array<{
      x: number;
      y: number;
      handleIn?: { x: number; y: number } | null;
      handleOut?: { x: number; y: number } | null;
    }>;
  };
}

export const TEXT_VECTOR_POLICY = {
  defaultFontFamily: 'Inter',
  fallbackFontStack: ['Inter', 'Segoe UI', 'Arial', 'sans-serif'],
  fontFamilyMaxLength: 80,
  fontSize: {
    min: 6,
    max: 512,
  },
  tracking: {
    min: -200,
    max: 1000,
  },
  leading: {
    min: 0.6,
    max: 4,
  },
  fontLoading: {
    bundledWebFonts: false,
    networkFontFetch: false,
    allowedSources: ['system-or-local'],
    licenseExpectation: 'Fonts must come from the OS/user environment; the app does not grant or bundle third-party font licenses.',
  },
  rasterizeText: {
    supported: true,
    behavior: 'explicit-command-only',
    maxPixels: 64 * 1024 * 1024,
    expectation: 'Text layers remain editable until the user runs the explicit destructive rasterize command.',
  },
  penPath: {
    supported: true,
    scope: 'basic-canvas-paths-with-cubic-handles',
  },
  psdTextImport: {
    support: 'metadata-only-no-native-editable-text',
    userMessage: 'PSD text layer metadata can be reported, but native editable PSD text import is not implemented.',
  },
} as const;

const unsafeFontPattern = /[\n\r;]|url\s*\(|@font-face/i;

const quoteFontFamily = (family: string) => {
  if (family === 'sans-serif' || family === 'serif' || family === 'monospace') {
    return family;
  }

  return `"${family.replaceAll('"', '')}"`;
};

export const clampTextFontSize = (fontSize: number) =>
  Math.max(TEXT_VECTOR_POLICY.fontSize.min, Math.min(TEXT_VECTOR_POLICY.fontSize.max, fontSize));

export const clampTextTracking = (tracking: number) =>
  Math.max(TEXT_VECTOR_POLICY.tracking.min, Math.min(TEXT_VECTOR_POLICY.tracking.max, tracking));

export const clampTextLeading = (leading: number) =>
  Math.max(TEXT_VECTOR_POLICY.leading.min, Math.min(TEXT_VECTOR_POLICY.leading.max, leading));

export const resolveTextFontFamily = (requestedFamily: string | null | undefined): TextFontResolution => {
  const requested = requestedFamily ?? '';
  const trimmed = requested.trim().replace(/^["']|["']$/g, '');
  const warnings: string[] = [];
  const isUnsafe = unsafeFontPattern.test(trimmed);
  const isTooLong = trimmed.length > TEXT_VECTOR_POLICY.fontFamilyMaxLength;
  const fontFamily =
    trimmed && !isUnsafe && !isTooLong
      ? trimmed
      : TEXT_VECTOR_POLICY.defaultFontFamily;

  if (!trimmed) {
    warnings.push('Font family was empty; substituted the default local/system fallback.');
  }

  if (isUnsafe) {
    warnings.push('Font family contained unsupported font-loading syntax; substituted the default local/system fallback.');
  }

  if (isTooLong) {
    warnings.push('Font family exceeded the runtime length guard; substituted the default local/system fallback.');
  }

  const stack = [fontFamily, ...TEXT_VECTOR_POLICY.fallbackFontStack.filter((entry) => entry !== fontFamily)];
  return {
    requestedFamily: requested,
    fontFamily,
    cssFontFamily: stack.map(quoteFontFamily).join(', '),
    source: fontFamily === trimmed ? 'system-or-local' : 'substituted-default',
    licenseStatus: 'user-or-system-provided',
    warnings,
  };
};

export const resolveCanvasTextFont = (
  requestedFamily: string | null | undefined,
  fontSize: number,
  fontWeight = 400,
) => {
  const fontResolution = resolveTextFontFamily(requestedFamily);
  const resolvedSize = clampTextFontSize(fontSize);

  return {
    ...fontResolution,
    fontSize: resolvedSize,
    cssFont: `${fontWeight} ${resolvedSize}px ${fontResolution.cssFontFamily}`,
  };
};

export const resolveTextLayerRuntimeContract = (layer: {
  kind: string;
  fontFamily?: string | null;
  fontSize?: number | null;
}): TextLayerRuntimeContract => ({
  editability: layer.kind === 'text' ? 'editable-text-layer' : 'rasterized-pixel-layer',
  rasterizeBehavior: 'explicit-conversion-required',
  psdTextImport: TEXT_VECTOR_POLICY.psdTextImport.support,
  fontResolution: resolveTextFontFamily(layer.fontFamily),
});

export const planTextRasterization = (layer: {
  text?: string | null;
  fontFamily?: string | null;
  fontSize?: number | null;
  leading?: number | null;
  textMode?: 'point' | 'box' | null;
  transform: { width: number; height: number };
}, devicePixelRatio = 1): TextRasterizationPlan => {
  const cssWidth = Math.max(1, Math.round(layer.transform.width));
  const cssHeight = Math.max(1, Math.round(layer.transform.height));
  const resolvedRatio = Math.max(1, Math.min(4, Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1));
  const pixelWidth = Math.max(1, Math.round(cssWidth * resolvedRatio));
  const pixelHeight = Math.max(1, Math.round(cssHeight * resolvedRatio));
  const font = resolveCanvasTextFont(layer.fontFamily, layer.fontSize ?? 48);
  const lineHeight = font.fontSize * clampTextLeading(layer.leading ?? 1.1);
  const lines = (layer.text ?? '').split('\n');

  return {
    cssWidth,
    cssHeight,
    pixelWidth,
    pixelHeight,
    devicePixelRatio: resolvedRatio,
    lineHeight,
    lines,
    font,
    withinPixelBudget: pixelWidth * pixelHeight <= TEXT_VECTOR_POLICY.rasterizeText.maxPixels,
  };
};

export const materializeVectorPathFixture = (fixture: VectorPathFixture) => {
  const xs = fixture.path.points.map((point) => point.x);
  const ys = fixture.path.points.map((point) => point.y);
  const handleCount = fixture.path.points.reduce(
    (count, point) => count + (point.handleIn ? 1 : 0) + (point.handleOut ? 1 : 0),
    0,
  );

  return {
    id: fixture.id,
    closed: fixture.path.closed,
    pointCount: fixture.path.points.length,
    handleCount,
    bounds: {
      x: Math.min(...xs),
      y: Math.min(...ys),
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys),
    },
    canCommitAsShapePath: fixture.path.points.length >= 2,
  };
};

export const createRasterizedTextLayerNode = (
  layer: TextLayerNode,
  imageDataUrl: string,
  transform: LayerTransform,
): RasterLayerNode => ({
  id: layer.id,
  parentId: layer.parentId,
  name: `${layer.name} (Rasterized)`,
  kind: 'raster',
  visible: layer.visible,
  locked: layer.locked,
  opacity: layer.opacity,
  blendMode: layer.blendMode,
  isClippingMask: layer.isClippingMask,
  clippedToLayerId: layer.clippedToLayerId,
  transform,
  mask: layer.mask,
  vectorMask: layer.vectorMask,
  effects: layer.effects,
  fill: layer.color,
  imageDataUrl,
  strokes: [],
  gradients: [],
  retouches: [],
});
