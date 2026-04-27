import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  BENCHMARK_PUBLICATION_POLICY,
  compareNightlyBenchmarkReport,
  createNightlyBenchmarkBaseline,
  renderNightlyBenchmarkSummaryMarkdown,
  type NightlyBenchmarkBaseline,
  type NightlyBenchmarkReport,
} from '../src/core/benchmarkPublicationPolicy.ts';

const refreshBaseline = process.argv.includes('--refresh-baseline');

const readJson = async <T>(path: string): Promise<T | null> => {
  try {
    const value = await readFile(path, 'utf8');
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

const reportPath = resolve('artifacts', 'benchmarks', 'nightly-performance-report.json');
const report = await readJson<NightlyBenchmarkReport>(reportPath);
if (!report) {
  throw new Error('Nightly benchmark report is required before publishing benchmark baselines.');
}

const outputDirectory = resolve('artifacts', 'benchmarks');
await mkdir(outputDirectory, { recursive: true });

const existingBaseline = await readJson<NightlyBenchmarkBaseline>(resolve(BENCHMARK_PUBLICATION_POLICY.baselinePath));
const baseline = !existingBaseline || refreshBaseline ? createNightlyBenchmarkBaseline(report) : existingBaseline;
const comparison = compareNightlyBenchmarkReport(report, existingBaseline && !refreshBaseline ? existingBaseline : null);
const summary = renderNightlyBenchmarkSummaryMarkdown(comparison);

await writeFile(resolve(BENCHMARK_PUBLICATION_POLICY.baselinePath), `${JSON.stringify(baseline, null, 2)}\n`, 'utf8');
await writeFile(resolve(BENCHMARK_PUBLICATION_POLICY.trendPath), `${JSON.stringify(comparison, null, 2)}\n`, 'utf8');
await writeFile(resolve(BENCHMARK_PUBLICATION_POLICY.summaryPath), summary, 'utf8');

console.log(
  JSON.stringify(
    {
      generatedAt: comparison.generatedAt,
      regressionCount: comparison.regressionCount,
      improvedCount: comparison.improvedCount,
      baselineGeneratedAt: comparison.baselineGeneratedAt,
      refreshedBaseline: refreshBaseline || !existingBaseline,
    },
    null,
    2,
  ),
);
