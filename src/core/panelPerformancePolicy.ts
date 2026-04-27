export const PANEL_PERFORMANCE_POLICY = {
  layerVirtualizationThreshold: 200,
  layerRowHeight: 42,
  overscanRows: 8,
  panelUpdateThrottleMs: 50,
} as const;

export interface VirtualPanelWindowInput {
  totalRows: number;
  scrollTop: number;
  viewportHeight: number;
  rowHeight?: number;
  overscanRows?: number;
}

export const resolveVirtualPanelWindow = ({
  totalRows,
  scrollTop,
  viewportHeight,
  rowHeight = PANEL_PERFORMANCE_POLICY.layerRowHeight,
  overscanRows = PANEL_PERFORMANCE_POLICY.overscanRows,
}: VirtualPanelWindowInput) => {
  if (totalRows <= PANEL_PERFORMANCE_POLICY.layerVirtualizationThreshold) {
    return {
      enabled: false,
      startIndex: 0,
      endIndex: totalRows,
      beforeHeight: 0,
      afterHeight: 0,
      totalHeight: totalRows * rowHeight,
    };
  }

  const safeScrollTop = Math.max(0, scrollTop);
  const visibleStart = Math.floor(safeScrollTop / rowHeight);
  const visibleCount = Math.ceil(Math.max(rowHeight, viewportHeight) / rowHeight);
  const startIndex = Math.max(0, visibleStart - overscanRows);
  const endIndex = Math.min(totalRows, visibleStart + visibleCount + overscanRows);
  const totalHeight = totalRows * rowHeight;

  return {
    enabled: true,
    startIndex,
    endIndex,
    beforeHeight: startIndex * rowHeight,
    afterHeight: Math.max(0, totalHeight - endIndex * rowHeight),
    totalHeight,
  };
};

export interface PanelPerformanceFixture {
  id: string;
  totalRows: number;
  scrollTop: number;
  viewportHeight: number;
}

export const materializePanelPerformanceFixture = (fixture: PanelPerformanceFixture) => ({
  id: fixture.id,
  virtualWindow: resolveVirtualPanelWindow(fixture),
  policy: PANEL_PERFORMANCE_POLICY,
});
