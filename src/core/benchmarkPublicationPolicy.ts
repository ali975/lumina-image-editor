export const BENCHMARK_PUBLICATION_POLICY = {
  regressionThresholdPercent: 15,
  improvementThresholdPercent: 10,
  summaryPath: 'artifacts/benchmarks/nightly-performance-summary.md',
  trendPath: 'artifacts/benchmarks/nightly-performance-trend.json',
  baselinePath: 'artifacts/benchmarks/nightly-performance-baseline.json',
} as const;

export type NightlyBenchmarkReport = {
  generatedAt: string;
  suite: 'nightly-performance';
  benchmarks: Array<{
    label: string;
    command: string;
    durationMs: number;
    output: string;
  }>;
  totalDurationMs: number;
};

export type NightlyBenchmarkBaseline = {
  generatedAt: string;
  suite: 'nightly-performance-baseline';
  benchmarks: Array<{
    label: string;
    durationMs: number;
  }>;
};

export const createNightlyBenchmarkBaseline = (
  report: NightlyBenchmarkReport,
): NightlyBenchmarkBaseline => ({
  generatedAt: report.generatedAt,
  suite: 'nightly-performance-baseline',
  benchmarks: report.benchmarks.map((benchmark) => ({
    label: benchmark.label,
    durationMs: benchmark.durationMs,
  })),
});

export const compareNightlyBenchmarkReport = (
  report: NightlyBenchmarkReport,
  baseline: NightlyBenchmarkBaseline | null,
) => {
  const baselineByLabel = new Map(
    (baseline?.benchmarks ?? []).map((benchmark) => [benchmark.label, benchmark.durationMs]),
  );
  const entries = report.benchmarks.map((benchmark) => {
    const baselineDurationMs = baselineByLabel.get(benchmark.label) ?? benchmark.durationMs;
    const deltaMs = benchmark.durationMs - baselineDurationMs;
    const deltaPercent = baselineDurationMs === 0 ? 0 : (deltaMs / baselineDurationMs) * 100;
    let status: 'seeded' | 'within-threshold' | 'regressed' | 'improved' = baseline ? 'within-threshold' : 'seeded';
    if (baseline) {
      if (deltaPercent >= BENCHMARK_PUBLICATION_POLICY.regressionThresholdPercent) {
        status = 'regressed';
      } else if (deltaPercent <= -BENCHMARK_PUBLICATION_POLICY.improvementThresholdPercent) {
        status = 'improved';
      }
    }

    return {
      label: benchmark.label,
      baselineDurationMs,
      currentDurationMs: benchmark.durationMs,
      deltaMs,
      deltaPercent: Number(deltaPercent.toFixed(2)),
      status,
    };
  });

  return {
    generatedAt: report.generatedAt,
    suite: report.suite,
    baselineGeneratedAt: baseline?.generatedAt ?? report.generatedAt,
    regressionCount: entries.filter((entry) => entry.status === 'regressed').length,
    improvedCount: entries.filter((entry) => entry.status === 'improved').length,
    entries,
  };
};

export const renderNightlyBenchmarkSummaryMarkdown = (
  comparison: ReturnType<typeof compareNightlyBenchmarkReport>,
) => {
  const labels = comparison.entries.map((entry) => `"${entry.label}"`).join(', ');
  const baselineSeries = comparison.entries.map((entry) => Math.round(entry.baselineDurationMs)).join(', ');
  const currentSeries = comparison.entries.map((entry) => Math.round(entry.currentDurationMs)).join(', ');
  const maxDuration = Math.max(...comparison.entries.map((entry) => Math.max(entry.baselineDurationMs, entry.currentDurationMs)), 1);

  const rows = comparison.entries
    .map(
      (entry) =>
        `| ${entry.label} | ${entry.baselineDurationMs} | ${entry.currentDurationMs} | ${entry.deltaMs >= 0 ? '+' : ''}${entry.deltaMs} | ${entry.deltaPercent >= 0 ? '+' : ''}${entry.deltaPercent}% | ${entry.status} |`,
    )
    .join('\n');

  return `# Nightly Performance Summary

- Generated at: ${comparison.generatedAt}
- Baseline generated at: ${comparison.baselineGeneratedAt}
- Regressions: ${comparison.regressionCount}
- Improvements: ${comparison.improvedCount}

\`\`\`mermaid
xychart-beta
    title "Nightly Benchmark Duration Trend"
    x-axis [${labels}]
    y-axis "duration ms" 0 --> ${Math.ceil(maxDuration * 1.2)}
    bar [${baselineSeries}]
    line [${currentSeries}]
\`\`\`

| Benchmark | Baseline (ms) | Current (ms) | Delta (ms) | Delta (%) | Status |
| --- | ---: | ---: | ---: | ---: | --- |
${rows}
`;
};
