import { runFileIoPerformanceBenchmark } from '../src/core/fileIoPerformance.ts';

const metrics = await runFileIoPerformanceBenchmark();
console.log(JSON.stringify(metrics, null, 2));

if (metrics.failures.length > 0) {
  throw new Error(`File I/O performance budget failed: ${JSON.stringify(metrics.failures)}`);
}
