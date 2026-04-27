import { FileGuardError, checkedMultiply, formatBytes } from './fileGuards.ts';
import type { AdjustmentLayerNode, LutPreset } from './types.ts';

export type AdjustmentFilterKind = AdjustmentLayerNode['adjustment'];
export type AdjustmentFilterSettings = AdjustmentLayerNode['settings'];
export type FilterExecutionPath = 'cpu-canvas' | 'gpu' | 'not-supported-yet';
export type FilterEditability = 'editable-adjustment-layer' | 'destructive-raster-filter' | 'metadata-only';

export interface RgbaPixel {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface FilterGraphBudgetRequest {
  width: number;
  height: number;
  filterCount: number;
  purpose: 'adjustment-layer' | 'layer-effect' | 'future-raster-filter';
}

export interface AdjustmentFilterFixture {
  id: string;
  adjustment: AdjustmentFilterKind;
  opacity: number;
  strength: number;
  settings: AdjustmentFilterSettings;
  inputPixels: number[];
}

export interface AdjustmentFilterFixtureResult {
  id: string;
  adjustment: AdjustmentFilterKind;
  outputPixels: number[];
  tolerance: typeof FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden;
  channelStats: {
    min: number;
    max: number;
    mean: number;
  };
}

export interface AdjustmentFilterGoldenFixture extends AdjustmentFilterFixture {
  expected: AdjustmentFilterFixtureResult;
}

export interface AdjustmentFilterToleranceResult {
  id: string;
  maxChannelDelta: number;
  meanChannelDelta: number;
  passed: boolean;
}

export const FILTER_EFFECTS_POLICY = {
  adjustmentLayers: {
    levels: {
      editability: 'editable-adjustment-layer',
      executionPath: 'cpu-canvas',
      deterministic: true,
      parity: 'approximate',
    },
    curves: {
      editability: 'editable-adjustment-layer',
      executionPath: 'cpu-canvas',
      deterministic: true,
      parity: 'approximate',
    },
    'hue-saturation': {
      editability: 'editable-adjustment-layer',
      executionPath: 'cpu-canvas',
      deterministic: true,
      parity: 'approximate',
    },
    vibrance: {
      editability: 'editable-adjustment-layer',
      executionPath: 'cpu-canvas',
      deterministic: true,
      parity: 'approximate',
    },
  },
  rasterFilters: {
    destructiveRasterFilters: {
      editability: 'destructive-raster-filter',
      executionPath: 'not-supported-yet',
      deterministic: false,
      parity: 'none',
    },
    smartFilters: {
      editability: 'metadata-only',
      executionPath: 'not-supported-yet',
      deterministic: false,
      parity: 'none',
    },
  },
  layerEffects: {
    dropShadow: {
      executionPath: 'cpu-canvas',
      deterministic: true,
      parity: 'approximate',
    },
    stroke: {
      executionPath: 'cpu-canvas',
      deterministic: true,
      parity: 'approximate',
    },
  },
  graphBudget: {
    bytesPerPixel: 4,
    maxFilterCountPerComposite: 64,
    maxAdjustmentGraphBytes: 512 * 1024 * 1024,
  },
  gpuAcceleration: {
    supportedFilters: [],
    note: 'No filter is claimed as GPU accelerated until shader parity fixtures exist.',
  },
  psdSmartFilterMetadata: {
    importSupport: 'metadata-only-not-decoded',
    editableOnImport: false,
    preservesSmartFilterStack: false,
    diagnostics: [
      'PSD smart filters are not decoded into editable filter stacks yet.',
      'PSD smart filter entries may be present in layer metadata, but this importer reports them as unsupported metadata only.',
      'Raster export writes the flattened current composite and does not preserve PSD smart filter metadata.',
    ],
  },
  psdAdjustmentLayerMetadata: {
    importSupport: 'metadata-only-not-decoded',
    editableOnImport: false,
    mapsToNativeAdjustmentLayer: false,
    diagnostics: [
      'PSD adjustment layers are not decoded into native editable adjustment layers yet.',
      'Adjustment-layer parity currently applies only to Lumina-authored CPU-canvas adjustment layers.',
    ],
  },
} as const;

export const FILTER_NUMERIC_TOLERANCE_POLICY = {
  adjustmentGolden: {
    maxChannelDelta: 0,
    maxMeanChannelDelta: 0,
    comparedChannels: ['r', 'g', 'b', 'a'],
    colorSpace: 'composited-srgb-rgba',
    reason: 'Current CPU-canvas adjustment fixtures use deterministic integer RGBA math.',
  },
} as const;

export const resolveAdjustmentFilterPolicy = (kind: AdjustmentFilterKind) =>
  FILTER_EFFECTS_POLICY.adjustmentLayers[kind];

export const estimateFilterGraphBytes = (request: FilterGraphBudgetRequest) => {
  const pixels = checkedMultiply(request.width, request.height, 'filter graph canvas');
  const imageBytes = checkedMultiply(pixels, FILTER_EFFECTS_POLICY.graphBudget.bytesPerPixel, 'filter graph image');
  return checkedMultiply(imageBytes, Math.max(1, request.filterCount), 'filter graph chain');
};

export const assertFilterGraphWithinPolicy = (request: FilterGraphBudgetRequest) => {
  if (
    !Number.isFinite(request.width) ||
    !Number.isFinite(request.height) ||
    !Number.isFinite(request.filterCount) ||
    request.width < 1 ||
    request.height < 1 ||
    request.filterCount < 1
  ) {
    throw new FileGuardError('Filter graph request has invalid dimensions or filter count.');
  }

  if (request.filterCount > FILTER_EFFECTS_POLICY.graphBudget.maxFilterCountPerComposite) {
    throw new FileGuardError(
      `Filter graph exceeded chain length budget (${request.filterCount}; limit ${FILTER_EFFECTS_POLICY.graphBudget.maxFilterCountPerComposite}).`,
    );
  }

  const bytes = estimateFilterGraphBytes(request);
  if (bytes > FILTER_EFFECTS_POLICY.graphBudget.maxAdjustmentGraphBytes) {
    throw new FileGuardError(
      `Filter graph exceeded memory budget (${formatBytes(bytes)}; limit ${formatBytes(FILTER_EFFECTS_POLICY.graphBudget.maxAdjustmentGraphBytes)}).`,
    );
  }

  return {
    ...request,
    estimatedBytes: bytes,
    executionPath: request.purpose === 'future-raster-filter'
      ? FILTER_EFFECTS_POLICY.rasterFilters.destructiveRasterFilters.executionPath
      : 'cpu-canvas',
  } as const;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const clampByte = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

const rgbToHsl = (r: number, g: number, b: number) => {
  const nr = r / 255;
  const ng = g / 255;
  const nb = b / 255;
  const max = Math.max(nr, ng, nb);
  const min = Math.min(nr, ng, nb);
  const lightness = (max + min) / 2;
  const delta = max - min;

  if (delta === 0) {
    return { h: 0, s: 0, l: lightness };
  }

  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue = 0;

  switch (max) {
    case nr:
      hue = (ng - nb) / delta + (ng < nb ? 6 : 0);
      break;
    case ng:
      hue = (nb - nr) / delta + 2;
      break;
    default:
      hue = (nr - ng) / delta + 4;
      break;
  }

  return { h: hue * 60, s: saturation, l: lightness };
};

const hueToRgb = (p: number, q: number, t: number) => {
  let nextT = t;
  if (nextT < 0) nextT += 1;
  if (nextT > 1) nextT -= 1;
  if (nextT < 1 / 6) return p + (q - p) * 6 * nextT;
  if (nextT < 1 / 2) return q;
  if (nextT < 2 / 3) return p + (q - p) * (2 / 3 - nextT) * 6;
  return p;
};

const hslToRgb = (h: number, s: number, l: number) => {
  const hue = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const value = Math.round(l * 255);
    return { r: value, g: value, b: value };
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hueToRgb(p, q, hue + 1 / 3) * 255),
    g: Math.round(hueToRgb(p, q, hue) * 255),
    b: Math.round(hueToRgb(p, q, hue - 1 / 3) * 255),
  };
};

const applyLevels = (
  value: number,
  levels: AdjustmentFilterSettings['levels'],
) => {
  const normalized = clamp((value - levels.inputBlack) / Math.max(1, levels.inputWhite - levels.inputBlack), 0, 1);
  const corrected = Math.pow(normalized, 1 / Math.max(0.1, levels.gamma));
  return Math.round(corrected * 255);
};

const applyLutPreset = (
  rgb: { r: number; g: number; b: number },
  preset: LutPreset,
) => {
  switch (preset) {
    case 'warm':
      return { r: Math.min(255, rgb.r + 12), g: Math.min(255, rgb.g + 6), b: Math.max(0, rgb.b - 8) };
    case 'cool':
      return { r: Math.max(0, rgb.r - 8), g: Math.min(255, rgb.g + 4), b: Math.min(255, rgb.b + 14) };
    case 'mono': {
      const average = Math.round((rgb.r + rgb.g + rgb.b) / 3);
      return { r: average, g: average, b: average };
    }
    case 'teal-orange': {
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      const hue = hsl.l > 0.5 ? hsl.h - 10 : hsl.h + 12;
      return hslToRgb(hue, clamp(hsl.s * 1.08, 0, 1), hsl.l);
    }
    default:
      return rgb;
  }
};

export const applyAdjustmentFilterToPixel = (
  pixel: RgbaPixel,
  settings: AdjustmentFilterSettings,
  opacity: number,
  strength: number,
): RgbaPixel => {
  const mix = clamp((opacity / 100) * (strength / 100), 0, 1);
  const brightnessOffset = settings.brightness * 2.55 * mix;
  const contrastFactor = 1 + (settings.contrast / 100) * mix;
  const saturationFactor = 1 + (settings.saturation / 100) * mix;
  const vibranceBoost = (settings.vibrance / 100) * mix;
  const hueShift = settings.hue * mix;

  const contrastedR = applyLevels(clamp((pixel.r - 128) * contrastFactor + 128 + brightnessOffset, 0, 255), settings.levels);
  const contrastedG = applyLevels(clamp((pixel.g - 128) * contrastFactor + 128 + brightnessOffset, 0, 255), settings.levels);
  const contrastedB = applyLevels(clamp((pixel.b - 128) * contrastFactor + 128 + brightnessOffset, 0, 255), settings.levels);
  const hsl = rgbToHsl(contrastedR, contrastedG, contrastedB);
  const nextSaturation = clamp(hsl.s * saturationFactor * (1 + (1 - hsl.s) * vibranceBoost), 0, 1);
  const shiftedRgb = applyLutPreset(hslToRgb(hsl.h + hueShift, nextSaturation, hsl.l), settings.lutPreset);

  return {
    r: clampByte(pixel.r * (1 - mix) + shiftedRgb.r * mix),
    g: clampByte(pixel.g * (1 - mix) + shiftedRgb.g * mix),
    b: clampByte(pixel.b * (1 - mix) + shiftedRgb.b * mix),
    a: pixel.a,
  };
};

export const materializeAdjustmentFilterFixture = (
  fixture: AdjustmentFilterFixture,
): AdjustmentFilterFixtureResult => {
  resolveAdjustmentFilterPolicy(fixture.adjustment);
  if (fixture.inputPixels.length === 0 || fixture.inputPixels.length % 4 !== 0) {
    throw new FileGuardError(`${fixture.id} adjustment fixture input must contain complete RGBA pixels.`);
  }

  const outputPixels: number[] = [];
  for (let index = 0; index < fixture.inputPixels.length; index += 4) {
    const pixel = applyAdjustmentFilterToPixel(
      {
        r: fixture.inputPixels[index] ?? 0,
        g: fixture.inputPixels[index + 1] ?? 0,
        b: fixture.inputPixels[index + 2] ?? 0,
        a: fixture.inputPixels[index + 3] ?? 255,
      },
      fixture.settings,
      fixture.opacity,
      fixture.strength,
    );
    outputPixels.push(pixel.r, pixel.g, pixel.b, pixel.a);
  }

  const mean = outputPixels.reduce((sum, channel) => sum + channel, 0) / outputPixels.length;
  return {
    id: fixture.id,
    adjustment: fixture.adjustment,
    outputPixels,
    tolerance: FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden,
    channelStats: {
      min: Math.min(...outputPixels),
      max: Math.max(...outputPixels),
      mean: Number(mean.toFixed(4)),
    },
  };
};

export const validateAdjustmentFilterGoldenFixture = (
  fixture: AdjustmentFilterGoldenFixture,
): AdjustmentFilterToleranceResult => {
  const materialized = materializeAdjustmentFilterFixture(fixture);
  if (materialized.outputPixels.length !== fixture.expected.outputPixels.length) {
    throw new FileGuardError(`${fixture.id} golden fixture output length changed.`);
  }

  const deltas = materialized.outputPixels.map((channel, index) =>
    Math.abs(channel - (fixture.expected.outputPixels[index] ?? 0)),
  );
  const maxChannelDelta = Math.max(...deltas);
  const meanChannelDelta = deltas.reduce((sum, delta) => sum + delta, 0) / deltas.length;
  const tolerance = FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden;

  return {
    id: fixture.id,
    maxChannelDelta,
    meanChannelDelta,
    passed:
      maxChannelDelta <= tolerance.maxChannelDelta &&
      meanChannelDelta <= tolerance.maxMeanChannelDelta,
  };
};

export const createPsdSmartFilterMetadataExpectation = (options: {
  hasLayerAndMaskData: boolean;
  layerCountEstimate: number | null;
}) => ({
  ...FILTER_EFFECTS_POLICY.psdSmartFilterMetadata,
  inspectedLayerRecords: false,
  possibleSmartFilterCarrier:
    options.hasLayerAndMaskData && options.layerCountEstimate !== null && options.layerCountEstimate > 0,
});

export const createFilterEffectsDiagnostics = () => ({
  adjustmentLayerExecutionPath: 'cpu-canvas',
  adjustmentTolerance: FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden,
  destructiveRasterFilters: FILTER_EFFECTS_POLICY.rasterFilters.destructiveRasterFilters,
  gpuAcceleration: FILTER_EFFECTS_POLICY.gpuAcceleration,
  psdSmartFilterMetadata: FILTER_EFFECTS_POLICY.psdSmartFilterMetadata,
  psdAdjustmentLayerMetadata: FILTER_EFFECTS_POLICY.psdAdjustmentLayerMetadata,
});

export const assertFilterExportPolicySafe = () => {
  const diagnostics = createFilterEffectsDiagnostics();
  if (diagnostics.gpuAcceleration.supportedFilters.length > 0) {
    throw new FileGuardError('GPU filter export cannot be enabled before shader parity fixtures exist.');
  }

  if (diagnostics.psdSmartFilterMetadata.preservesSmartFilterStack) {
    throw new FileGuardError('Raster export must not claim PSD smart filter stack preservation.');
  }

  return diagnostics;
};
