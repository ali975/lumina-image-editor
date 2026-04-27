import { FileGuardError, checkedMultiply, formatBytes } from './fileGuards.ts';

export type TransformSamplingMode = 'nearest' | 'bilinear' | 'bicubic' | 'lanczos3';
export type SupportedTransformSamplingMode = Extract<TransformSamplingMode, 'nearest' | 'bilinear'>;
export type SupportedCpuTransformSamplingMode = TransformSamplingMode;
export type TransformSamplingPurpose = 'interactive-preview' | 'final-composite' | 'downscale-preview';

export interface TransformResizeDimensions {
  sourceWidth: number;
  sourceHeight: number;
  destinationWidth: number;
  destinationHeight: number;
}

export interface TransformResizePlan extends TransformResizeDimensions {
  mode: TransformSamplingMode;
  resolvedMode: SupportedTransformSamplingMode;
  purpose: TransformSamplingPurpose;
  sourcePixels: number;
  destinationPixels: number;
  sourceBytes: number;
  destinationBytes: number;
  scratchBytes: number;
  estimatedPeakBytes: number;
  memoryBudgetBytes: number;
  withinMemoryBudget: boolean;
  requiresScaling: boolean;
  scaleX: number;
  scaleY: number;
  tileSize: number;
  tileCount: number;
}

export interface TransformSamplingFixture {
  id: string;
  mode: TransformSamplingMode;
  sourceWidth: number;
  sourceHeight: number;
  destinationWidth: number;
  destinationHeight: number;
  sourcePixels: number[];
  samplePoints: Array<{ x: number; y: number }>;
}

export const TRANSFORM_SAMPLING_POLICY = {
  runtimeDefault: 'bilinear',
  supportedModes: ['nearest', 'bilinear'],
  cpuSupportedModes: ['nearest', 'bilinear', 'bicubic', 'lanczos3'],
  unsupportedCanvasModes: ['bicubic', 'lanczos3'],
  unsupportedModes: [],
  finalComposite: {
    mode: 'bilinear',
    canvasQuality: 'high',
  },
  interactivePreview: {
    mode: 'bilinear',
    canvasQuality: 'medium',
  },
  downscalePreview: {
    mode: 'bilinear',
    canvasQuality: 'high',
  },
  highQualityCpuResampling: {
    supportedModes: ['bicubic', 'lanczos3'],
    surface: 'cpu-rgba',
    note: 'High-quality bicubic and Lanczos3 are deterministic CPU RGBA resamplers. Browser canvas draw paths still resolve unsupported canvas modes to bilinear.',
  },
  nonDestructiveScale: {
    support: 'transform-only-layer-model',
    note: 'Layer transforms remain editable; raster resampling is deferred to composite/export instead of baking pixels on resize.',
  },
  contentAwareScale: {
    support: 'not-supported-yet',
  },
  resizeGuards: {
    bytesPerPixel: 4,
    tileSize: 512,
    finalCompositeMemoryBytes: 768 * 1024 * 1024,
    interactivePreviewMemoryBytes: 384 * 1024 * 1024,
    downscalePreviewMemoryBytes: 512 * 1024 * 1024,
    benchmarkPlanningMs: 250,
    benchmarkCpuResampleMs: 250,
  },
} as const;

export const resolveTransformSampling = (
  mode: TransformSamplingMode,
  purpose: TransformSamplingPurpose,
) => {
  const supportedMode = (TRANSFORM_SAMPLING_POLICY.supportedModes as readonly TransformSamplingMode[]).includes(mode)
    ? mode
    : TRANSFORM_SAMPLING_POLICY.runtimeDefault;
  const quality =
    purpose === 'interactive-preview'
      ? TRANSFORM_SAMPLING_POLICY.interactivePreview.canvasQuality
      : purpose === 'downscale-preview'
        ? TRANSFORM_SAMPLING_POLICY.downscalePreview.canvasQuality
        : TRANSFORM_SAMPLING_POLICY.finalComposite.canvasQuality;

  return {
    mode: supportedMode,
    imageSmoothingEnabled: supportedMode !== 'nearest',
    imageSmoothingQuality: supportedMode === 'nearest' ? 'low' : quality,
  } as {
    readonly mode: SupportedTransformSamplingMode;
    readonly imageSmoothingEnabled: boolean;
    readonly imageSmoothingQuality: 'low' | 'medium' | 'high';
  };
};

export const configureCanvasTransformSampling = (
  context: CanvasRenderingContext2D,
  mode: TransformSamplingMode,
  purpose: TransformSamplingPurpose,
) => {
  const resolved = resolveTransformSampling(mode, purpose);
  context.imageSmoothingEnabled = resolved.imageSmoothingEnabled;
  context.imageSmoothingQuality = resolved.imageSmoothingQuality;
  return resolved;
};

export const resolveCpuTransformSampling = (mode: TransformSamplingMode) => ({
  mode: (TRANSFORM_SAMPLING_POLICY.cpuSupportedModes as readonly TransformSamplingMode[]).includes(mode)
    ? mode
    : TRANSFORM_SAMPLING_POLICY.runtimeDefault,
  surface: 'cpu-rgba' as const,
});

const assertPositiveIntegerDimension = (value: number, label: string) => {
  if (!Number.isFinite(value) || value < 1 || Math.round(value) !== value) {
    throw new FileGuardError(`${label} has invalid resize dimension (${value}).`);
  }
};

const resolveMemoryBudgetBytes = (purpose: TransformSamplingPurpose) => {
  if (purpose === 'interactive-preview') {
    return TRANSFORM_SAMPLING_POLICY.resizeGuards.interactivePreviewMemoryBytes;
  }

  if (purpose === 'downscale-preview') {
    return TRANSFORM_SAMPLING_POLICY.resizeGuards.downscalePreviewMemoryBytes;
  }

  return TRANSFORM_SAMPLING_POLICY.resizeGuards.finalCompositeMemoryBytes;
};

export const estimateTransformResizeMemory = (dimensions: TransformResizeDimensions) => {
  const sourcePixels = checkedMultiply(dimensions.sourceWidth, dimensions.sourceHeight, 'transform resize source');
  const destinationPixels = checkedMultiply(
    dimensions.destinationWidth,
    dimensions.destinationHeight,
    'transform resize destination',
  );
  const bytesPerPixel = TRANSFORM_SAMPLING_POLICY.resizeGuards.bytesPerPixel;
  const sourceBytes = checkedMultiply(sourcePixels, bytesPerPixel, 'transform resize source bytes');
  const destinationBytes = checkedMultiply(destinationPixels, bytesPerPixel, 'transform resize destination bytes');
  const scratchBytes = destinationBytes;

  return {
    sourcePixels,
    destinationPixels,
    sourceBytes,
    destinationBytes,
    scratchBytes,
    estimatedPeakBytes: sourceBytes + destinationBytes + scratchBytes,
  };
};

export const resolveTransformResizePlan = (
  dimensions: TransformResizeDimensions,
  mode: TransformSamplingMode,
  purpose: TransformSamplingPurpose,
): TransformResizePlan => {
  assertPositiveIntegerDimension(dimensions.sourceWidth, 'transform resize source width');
  assertPositiveIntegerDimension(dimensions.sourceHeight, 'transform resize source height');
  assertPositiveIntegerDimension(dimensions.destinationWidth, 'transform resize destination width');
  assertPositiveIntegerDimension(dimensions.destinationHeight, 'transform resize destination height');

  const memory = estimateTransformResizeMemory(dimensions);
  const memoryBudgetBytes = resolveMemoryBudgetBytes(purpose);
  const resolved = resolveTransformSampling(mode, purpose);
  const tileSize = TRANSFORM_SAMPLING_POLICY.resizeGuards.tileSize;
  const tileColumns = Math.ceil(dimensions.destinationWidth / tileSize);
  const tileRows = Math.ceil(dimensions.destinationHeight / tileSize);

  return {
    ...dimensions,
    ...memory,
    mode,
    resolvedMode: resolved.mode,
    purpose,
    memoryBudgetBytes,
    withinMemoryBudget: memory.estimatedPeakBytes <= memoryBudgetBytes,
    requiresScaling:
      dimensions.sourceWidth !== dimensions.destinationWidth ||
      dimensions.sourceHeight !== dimensions.destinationHeight,
    scaleX: dimensions.destinationWidth / dimensions.sourceWidth,
    scaleY: dimensions.destinationHeight / dimensions.sourceHeight,
    tileSize,
    tileCount: checkedMultiply(tileColumns, tileRows, 'transform resize tile grid'),
  };
};

export const assertTransformResizeWithinPolicy = (
  dimensions: TransformResizeDimensions,
  mode: TransformSamplingMode,
  purpose: TransformSamplingPurpose,
) => {
  const plan = resolveTransformResizePlan(dimensions, mode, purpose);
  if (!plan.withinMemoryBudget) {
    throw new FileGuardError(
      `Transform ${purpose} resize exceeded memory budget (${formatBytes(plan.estimatedPeakBytes)}; limit ${formatBytes(plan.memoryBudgetBytes)}).`,
    );
  }

  return plan;
};

export const configureCanvasTransformResize = (
  context: CanvasRenderingContext2D,
  dimensions: TransformResizeDimensions,
  mode: TransformSamplingMode,
  purpose: TransformSamplingPurpose,
) => {
  const plan = assertTransformResizeWithinPolicy(dimensions, mode, purpose);
  const resolved = configureCanvasTransformSampling(context, mode, purpose);
  return {
    ...resolved,
    plan,
  } as const;
};

const clampChannel = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
const clampIndex = (value: number, max: number) => Math.max(0, Math.min(max, value));

const readFixtureChannel = (
  sourcePixels: readonly number[],
  sourceWidth: number,
  sourceHeight: number,
  x: number,
  y: number,
  channel: number,
) => {
  const clampedX = clampIndex(x, sourceWidth - 1);
  const clampedY = clampIndex(y, sourceHeight - 1);
  return sourcePixels[(clampedY * sourceWidth + clampedX) * 4 + channel] ?? 0;
};

const resolveSourceCoordinate = (destinationCoordinate: number, sourceSize: number, destinationSize: number) =>
  (destinationCoordinate + 0.5) * (sourceSize / destinationSize) - 0.5;

const sampleNearest = (
  fixture: TransformSamplingFixture,
  x: number,
  y: number,
) => {
  const sourceX = clampIndex(Math.round(resolveSourceCoordinate(x, fixture.sourceWidth, fixture.destinationWidth)), fixture.sourceWidth - 1);
  const sourceY = clampIndex(Math.round(resolveSourceCoordinate(y, fixture.sourceHeight, fixture.destinationHeight)), fixture.sourceHeight - 1);
  return [0, 1, 2, 3].map((channel) =>
    readFixtureChannel(fixture.sourcePixels, fixture.sourceWidth, fixture.sourceHeight, sourceX, sourceY, channel),
  );
};

const sampleBilinear = (
  fixture: TransformSamplingFixture,
  x: number,
  y: number,
) => {
  const sourceX = resolveSourceCoordinate(x, fixture.sourceWidth, fixture.destinationWidth);
  const sourceY = resolveSourceCoordinate(y, fixture.sourceHeight, fixture.destinationHeight);
  const x0 = Math.floor(sourceX);
  const y0 = Math.floor(sourceY);
  const tx = sourceX - x0;
  const ty = sourceY - y0;

  return [0, 1, 2, 3].map((channel) => {
    const topLeft = readFixtureChannel(fixture.sourcePixels, fixture.sourceWidth, fixture.sourceHeight, x0, y0, channel);
    const topRight = readFixtureChannel(fixture.sourcePixels, fixture.sourceWidth, fixture.sourceHeight, x0 + 1, y0, channel);
    const bottomLeft = readFixtureChannel(fixture.sourcePixels, fixture.sourceWidth, fixture.sourceHeight, x0, y0 + 1, channel);
    const bottomRight = readFixtureChannel(fixture.sourcePixels, fixture.sourceWidth, fixture.sourceHeight, x0 + 1, y0 + 1, channel);
    return clampChannel(
      topLeft * (1 - tx) * (1 - ty) +
      topRight * tx * (1 - ty) +
      bottomLeft * (1 - tx) * ty +
      bottomRight * tx * ty,
    );
  });
};

const cubicWeight = (distance: number) => {
  const x = Math.abs(distance);
  const a = -0.5;
  if (x <= 1) {
    return (a + 2) * x ** 3 - (a + 3) * x ** 2 + 1;
  }

  if (x < 2) {
    return a * x ** 3 - 5 * a * x ** 2 + 8 * a * x - 4 * a;
  }

  return 0;
};

const sinc = (x: number) => {
  if (Math.abs(x) < Number.EPSILON) {
    return 1;
  }

  const radians = Math.PI * x;
  return Math.sin(radians) / radians;
};

const lanczosWeight = (distance: number, radius = 3) => {
  const x = Math.abs(distance);
  if (x >= radius) {
    return 0;
  }

  return sinc(x) * sinc(x / radius);
};

const sampleKernel = (
  fixture: TransformSamplingFixture,
  x: number,
  y: number,
  radius: number,
  weightForDistance: (distance: number) => number,
) => {
  const sourceX = resolveSourceCoordinate(x, fixture.sourceWidth, fixture.destinationWidth);
  const sourceY = resolveSourceCoordinate(y, fixture.sourceHeight, fixture.destinationHeight);
  const xStart = Math.floor(sourceX) - radius + 1;
  const yStart = Math.floor(sourceY) - radius + 1;

  return [0, 1, 2, 3].map((channel) => {
    let weighted = 0;
    let totalWeight = 0;

    for (let sampleY = yStart; sampleY < yStart + radius * 2; sampleY += 1) {
      const weightY = weightForDistance(sourceY - sampleY);
      for (let sampleX = xStart; sampleX < xStart + radius * 2; sampleX += 1) {
        const weight = weightForDistance(sourceX - sampleX) * weightY;
        weighted +=
          readFixtureChannel(fixture.sourcePixels, fixture.sourceWidth, fixture.sourceHeight, sampleX, sampleY, channel) *
          weight;
        totalWeight += weight;
      }
    }

    return clampChannel(totalWeight === 0 ? 0 : weighted / totalWeight);
  });
};

const sampleBicubic = (fixture: TransformSamplingFixture, x: number, y: number) =>
  sampleKernel(fixture, x, y, 2, cubicWeight);

const sampleLanczos3 = (fixture: TransformSamplingFixture, x: number, y: number) =>
  sampleKernel(fixture, x, y, 3, (distance) => lanczosWeight(distance, 3));

export interface RgbaResampleInput extends TransformResizeDimensions {
  mode: TransformSamplingMode;
  sourcePixels: Uint8ClampedArray | readonly number[];
  purpose?: TransformSamplingPurpose;
}

export const resampleRgbaPixels = ({
  mode,
  sourcePixels,
  sourceWidth,
  sourceHeight,
  destinationWidth,
  destinationHeight,
  purpose = 'final-composite',
}: RgbaResampleInput) => {
  assertTransformResizeWithinPolicy(
    {
      sourceWidth,
      sourceHeight,
      destinationWidth,
      destinationHeight,
    },
    mode,
    purpose,
  );
  const expectedPixelCount = checkedMultiply(
    checkedMultiply(sourceWidth, sourceHeight, 'transform CPU resample pixels'),
    4,
    'transform CPU resample rgba channels',
  );
  if (sourcePixels.length !== expectedPixelCount) {
    throw new FileGuardError(
      `CPU resample source pixel payload has ${sourcePixels.length} channels; expected ${expectedPixelCount}.`,
    );
  }

  const fixture: TransformSamplingFixture = {
    id: 'cpu-rgba-resample',
    mode: resolveCpuTransformSampling(mode).mode,
    sourceWidth,
    sourceHeight,
    destinationWidth,
    destinationHeight,
    sourcePixels: Array.from(sourcePixels),
    samplePoints: [],
  };
  const destination = new Uint8ClampedArray(
    checkedMultiply(
      checkedMultiply(destinationWidth, destinationHeight, 'transform CPU destination pixels'),
      4,
      'transform CPU destination rgba channels',
    ),
  );

  for (let y = 0; y < destinationHeight; y += 1) {
    for (let x = 0; x < destinationWidth; x += 1) {
      const rgba =
        fixture.mode === 'nearest'
          ? sampleNearest(fixture, x, y)
          : fixture.mode === 'bilinear'
            ? sampleBilinear(fixture, x, y)
            : fixture.mode === 'bicubic'
              ? sampleBicubic(fixture, x, y)
              : sampleLanczos3(fixture, x, y);
      const offset = (y * destinationWidth + x) * 4;
      destination[offset] = rgba[0] ?? 0;
      destination[offset + 1] = rgba[1] ?? 0;
      destination[offset + 2] = rgba[2] ?? 0;
      destination[offset + 3] = rgba[3] ?? 0;
    }
  }

  return {
    mode: fixture.mode,
    surface: 'cpu-rgba' as const,
    width: destinationWidth,
    height: destinationHeight,
    pixels: destination,
  };
};

export const materializeTransformSamplingFixture = (fixture: TransformSamplingFixture) => {
  const expectedPixelCount = checkedMultiply(
    checkedMultiply(fixture.sourceWidth, fixture.sourceHeight, 'transform fixture pixels'),
    4,
    'transform fixture rgba bytes',
  );
  if (fixture.sourcePixels.length !== expectedPixelCount) {
    throw new FileGuardError(
      `${fixture.id} source pixel payload has ${fixture.sourcePixels.length} channels; expected ${expectedPixelCount}.`,
    );
  }

  const resampled = resampleRgbaPixels({
    mode: fixture.mode,
    sourceWidth: fixture.sourceWidth,
    sourceHeight: fixture.sourceHeight,
    destinationWidth: fixture.destinationWidth,
    destinationHeight: fixture.destinationHeight,
    sourcePixels: fixture.sourcePixels,
  });
  const samples = fixture.samplePoints.map((point) => {
    const clampedX = clampIndex(point.x, fixture.destinationWidth - 1);
    const clampedY = clampIndex(point.y, fixture.destinationHeight - 1);
    const offset = (clampedY * fixture.destinationWidth + clampedX) * 4;
    return {
      ...point,
      rgba: Array.from(resampled.pixels.slice(offset, offset + 4)),
    };
  });
  const sourceChannels = fixture.sourcePixels.filter((_, index) => index % 4 !== 3);
  const sourceMin = Math.min(...sourceChannels);
  const sourceMax = Math.max(...sourceChannels);
  const sampledChannels = samples.flatMap((sample) => sample.rgba.slice(0, 3));

  return {
    id: fixture.id,
    mode: fixture.mode,
    resolved:
      fixture.mode === 'bicubic' || fixture.mode === 'lanczos3'
        ? resolveCpuTransformSampling(fixture.mode)
        : resolveTransformSampling(fixture.mode, 'final-composite'),
    resampledSurface: resampled.surface,
    dimensions: {
      sourceWidth: fixture.sourceWidth,
      sourceHeight: fixture.sourceHeight,
      destinationWidth: fixture.destinationWidth,
      destinationHeight: fixture.destinationHeight,
    },
    samples,
    channelRange: {
      sourceMin,
      sourceMax,
      sampledMin: Math.min(...sampledChannels),
      sampledMax: Math.max(...sampledChannels),
    },
    ringingDetected: sampledChannels.some((channel) => channel < sourceMin || channel > sourceMax),
  };
};
