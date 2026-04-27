import { appendBrushStrokePoint } from './brushEngine.ts';
import type { BrushPoint, BrushSettings, BrushStroke } from './types.ts';

export interface BrushBenchmarkMetrics {
  traceCount: number;
  pointsPerTrace: number;
  rawPointCount: number;
  generatedDabCount: number;
  synthesisMs: number;
  dabsPerMs: number;
  budgets: typeof BRUSH_BENCHMARK_BUDGETS;
  failures: string[];
}

export const BRUSH_BENCHMARK_BUDGETS = {
  maxSynthesisMs: 80,
  minDabsPerMs: 120,
  minGeneratedDabsPerRawPoint: 1.5,
} as const;

const createBenchmarkTrace = (index: number, pointCount: number): BrushPoint[] =>
  Array.from({ length: pointCount }, (_, pointIndex) => {
    const x = 48 + pointIndex * 3.2;
    const y = 160 + Math.sin((pointIndex + index * 9) / 8) * 36 + Math.cos((pointIndex + index * 5) / 19) * 12;
    const pressure = 0.45 + ((pointIndex + index) % 9) / 15;
    return {
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      pressure: Number(Math.min(1, pressure).toFixed(3)),
    };
  });

const createSeedStroke = (): BrushStroke => ({
  id: 'benchmark-stroke',
  mode: 'paint',
  color: '#66ccff',
  size: 42,
  hardness: 28,
  opacity: 88,
  spacing: 8,
  smoothing: 24,
  points: [],
  dabs: [],
});

const BENCHMARK_BRUSH_SETTINGS: Pick<BrushSettings, 'spacing' | 'smoothing'> = {
  spacing: 8,
  smoothing: 24,
};

export const runBrushStrokeBenchmark = (
  traceCount = 24,
  pointsPerTrace = 180,
): BrushBenchmarkMetrics => {
  const traces = Array.from({ length: traceCount }, (_, index) => createBenchmarkTrace(index, pointsPerTrace));
  const startedAt = performance.now();
  let generatedDabCount = 0;

  for (const trace of traces) {
    let stroke = createSeedStroke();
    for (const point of trace) {
      stroke = appendBrushStrokePoint(stroke, point, BENCHMARK_BRUSH_SETTINGS);
    }
    stroke = appendBrushStrokePoint(stroke, trace[trace.length - 1] ?? { x: 0, y: 0, pressure: 1 }, BENCHMARK_BRUSH_SETTINGS, { final: true });
    generatedDabCount += stroke.dabs?.length ?? 0;
  }

  const synthesisMs = performance.now() - startedAt;
  const metrics = {
    traceCount,
    pointsPerTrace,
    rawPointCount: traceCount * pointsPerTrace,
    generatedDabCount,
    synthesisMs: Number(synthesisMs.toFixed(3)),
    dabsPerMs: Number((generatedDabCount / Math.max(0.001, synthesisMs)).toFixed(3)),
  };
  const generatedDabsPerRawPoint = generatedDabCount / Math.max(1, metrics.rawPointCount);
  const failures = [
    metrics.synthesisMs > BRUSH_BENCHMARK_BUDGETS.maxSynthesisMs
      ? `Brush synthesis exceeded budget: ${metrics.synthesisMs}ms > ${BRUSH_BENCHMARK_BUDGETS.maxSynthesisMs}ms`
      : null,
    metrics.dabsPerMs < BRUSH_BENCHMARK_BUDGETS.minDabsPerMs
      ? `Brush throughput below budget: ${metrics.dabsPerMs} dabs/ms < ${BRUSH_BENCHMARK_BUDGETS.minDabsPerMs} dabs/ms`
      : null,
    generatedDabsPerRawPoint < BRUSH_BENCHMARK_BUDGETS.minGeneratedDabsPerRawPoint
      ? `Brush dab density below budget: ${generatedDabsPerRawPoint.toFixed(3)} < ${BRUSH_BENCHMARK_BUDGETS.minGeneratedDabsPerRawPoint}`
      : null,
  ].filter((failure): failure is string => Boolean(failure));

  return {
    ...metrics,
    budgets: BRUSH_BENCHMARK_BUDGETS,
    failures,
  };
};
