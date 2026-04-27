import { runBrushStrokeBenchmark } from '../src/core/brushBenchmark.ts';

const metrics = runBrushStrokeBenchmark();
console.log(JSON.stringify(metrics, null, 2));
if (metrics.failures.length > 0) {
  process.exitCode = 1;
}
