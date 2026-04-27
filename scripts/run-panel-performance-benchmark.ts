import { runPanelPerformanceBenchmark } from '../src/core/panelPerformanceBenchmark.ts';

const metrics = runPanelPerformanceBenchmark();

console.log(JSON.stringify(metrics, null, 2));

if (metrics.failures.length > 0) {
  process.exitCode = 1;
}
