import { runTransformSamplingBenchmark } from '../src/core/transformSamplingBenchmark.ts';

const metrics = runTransformSamplingBenchmark();
console.log(JSON.stringify(metrics, null, 2));

if (metrics.failures.length > 0) {
  process.exitCode = 1;
}
