import {
  PANEL_PERFORMANCE_POLICY,
  resolveVirtualPanelWindow,
} from './panelPerformancePolicy.ts';

export interface PanelPerformanceBenchmarkMetrics {
  totalRows: number;
  viewportHeight: number;
  scrollPasses: number;
  maximumRenderedRows: number;
  averageRenderedRows: number;
  reductionRatio: number;
  throttleMs: number;
  failures: string[];
}

export const runPanelPerformanceBenchmark = (
  totalRows = 10_000,
  viewportHeight = 720,
  scrollPasses = 12,
): PanelPerformanceBenchmarkMetrics => {
  const step = Math.max(1, Math.floor((totalRows * PANEL_PERFORMANCE_POLICY.layerRowHeight) / scrollPasses));
  const renderedRows: number[] = [];

  for (let index = 0; index < scrollPasses; index += 1) {
    const windowMetrics = resolveVirtualPanelWindow({
      totalRows,
      scrollTop: step * index,
      viewportHeight,
    });
    renderedRows.push(windowMetrics.endIndex - windowMetrics.startIndex);
  }

  const maximumRenderedRows = Math.max(...renderedRows);
  const averageRenderedRows = renderedRows.reduce((sum, value) => sum + value, 0) / renderedRows.length;
  const failures: string[] = [];
  if (maximumRenderedRows >= totalRows) {
    failures.push('Virtualization rendered the full list for a large document.');
  }
  if (PANEL_PERFORMANCE_POLICY.panelUpdateThrottleMs <= 0) {
    failures.push('Panel update throttle must remain positive.');
  }

  return {
    totalRows,
    viewportHeight,
    scrollPasses,
    maximumRenderedRows,
    averageRenderedRows,
    reductionRatio: totalRows / Math.max(1, averageRenderedRows),
    throttleMs: PANEL_PERFORMANCE_POLICY.panelUpdateThrottleMs,
    failures,
  };
};
