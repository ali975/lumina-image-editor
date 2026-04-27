import {
  TRANSFORM_SAMPLING_POLICY,
  assertTransformResizeWithinPolicy,
  resampleRgbaPixels,
  resolveTransformResizePlan,
  type TransformResizePlan,
} from './transformSampling.ts';

export interface TransformSamplingBenchmarkCase {
  id: string;
  metric: 'planning-ms' | 'estimated-peak-bytes' | 'tile-count' | 'cpu-resample-ms';
  value: number;
  budget: number;
  passed: boolean;
}

export interface TransformSamplingBenchmarkResult {
  sourceWidth: number;
  sourceHeight: number;
  destinationWidth: number;
  destinationHeight: number;
  iterations: number;
  checksum: number;
  cpuResampleChecksum: number;
  plan: TransformResizePlan;
  cases: TransformSamplingBenchmarkCase[];
  failures: TransformSamplingBenchmarkCase[];
}

const now = () => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }

  return Date.now();
};

const benchmarkCase = (
  id: string,
  metric: TransformSamplingBenchmarkCase['metric'],
  value: number,
  budget: number,
): TransformSamplingBenchmarkCase => ({
  id,
  metric,
  value,
  budget,
  passed: value <= budget,
});

const updateCoordinateChecksum = (plan: TransformResizePlan, iterations: number) => {
  let checksum = 0;
  const sampleColumns = Math.max(1, Math.ceil(plan.destinationWidth / plan.tileSize));
  const sampleRows = Math.max(1, Math.ceil(plan.destinationHeight / plan.tileSize));

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    for (let row = 0; row < sampleRows; row += 1) {
      for (let column = 0; column < sampleColumns; column += 1) {
        const destinationX = Math.min(plan.destinationWidth - 1, column * plan.tileSize);
        const destinationY = Math.min(plan.destinationHeight - 1, row * plan.tileSize);
        const sourceX = Math.floor((destinationX + 0.5) / Math.max(Number.EPSILON, plan.scaleX));
        const sourceY = Math.floor((destinationY + 0.5) / Math.max(Number.EPSILON, plan.scaleY));
        checksum = (checksum + sourceX * 31 + sourceY * 17 + iteration) % 1_000_000_007;
      }
    }
  }

  return checksum;
};

const createBenchmarkPixels = (width: number, height: number) => {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      pixels[offset] = (x * 11 + y * 7) % 256;
      pixels[offset + 1] = (x * 5 + y * 13) % 256;
      pixels[offset + 2] = (x * 17 + y * 3) % 256;
      pixels[offset + 3] = 255;
    }
  }
  return pixels;
};

const checksumPixels = (pixels: Uint8ClampedArray) => {
  let checksum = 0;
  for (let index = 0; index < pixels.length; index += 17) {
    checksum = (checksum + pixels[index] * (index + 1)) % 1_000_000_007;
  }
  return checksum;
};

export const runTransformSamplingBenchmark = (
  sourceWidth = 8192,
  sourceHeight = 8192,
  destinationWidth = 1024,
  destinationHeight = 1024,
  iterations = 32,
): TransformSamplingBenchmarkResult => {
  const startedAt = now();
  const plan = assertTransformResizeWithinPolicy(
    { sourceWidth, sourceHeight, destinationWidth, destinationHeight },
    'bilinear',
    'downscale-preview',
  );
  const checksum = updateCoordinateChecksum(plan, iterations);
  const planningMs = now() - startedAt;
  const cpuPixels = createBenchmarkPixels(128, 128);
  const cpuStartedAt = now();
  const cpuResult = resampleRgbaPixels({
    mode: 'lanczos3',
    sourceWidth: 128,
    sourceHeight: 128,
    destinationWidth: 32,
    destinationHeight: 32,
    sourcePixels: cpuPixels,
    purpose: 'final-composite',
  });
  const cpuResampleMs = now() - cpuStartedAt;
  const cpuResampleChecksum = checksumPixels(cpuResult.pixels);
  const budget = TRANSFORM_SAMPLING_POLICY.resizeGuards;
  const cases = [
    benchmarkCase('large-downscale-planning', 'planning-ms', planningMs, budget.benchmarkPlanningMs),
    benchmarkCase(
      'lanczos3-cpu-rgba-resample',
      'cpu-resample-ms',
      cpuResampleMs,
      budget.benchmarkCpuResampleMs,
    ),
    benchmarkCase(
      'large-downscale-memory',
      'estimated-peak-bytes',
      plan.estimatedPeakBytes,
      plan.memoryBudgetBytes,
    ),
    benchmarkCase(
      'large-downscale-tile-count',
      'tile-count',
      plan.tileCount,
      resolveTransformResizePlan(
        {
          sourceWidth,
          sourceHeight,
          destinationWidth,
          destinationHeight,
        },
        'bilinear',
        'downscale-preview',
      ).tileCount,
    ),
  ];

  return {
    sourceWidth,
    sourceHeight,
    destinationWidth,
    destinationHeight,
    iterations,
    checksum,
    cpuResampleChecksum,
    plan,
    cases,
    failures: cases.filter((entry) => !entry.passed),
  };
};
