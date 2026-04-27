import {
  WORKSPACE_PRESETS,
  materializeWorkspaceLayoutFixture,
  reorderWorkspacePanel,
  type WorkspaceLayoutFixture,
} from '../src/core/workspaceLayoutPolicy.ts';

const reorderedPainting = reorderWorkspacePanel(WORKSPACE_PRESETS.painting, 'layers', 'color');

const fixtures: Array<WorkspaceLayoutFixture & { expected: ReturnType<typeof materializeWorkspaceLayoutFixture> }> = [
  {
    id: 'compact-photo-single-monitor',
    layout: WORKSPACE_PRESETS.photo,
    viewport: {
      width: 640,
      height: 720,
      devicePixelRatio: 2,
      monitorCount: 1,
    },
    expected: null as never,
  },
  {
    id: 'wide-ui-dual-monitor',
    layout: WORKSPACE_PRESETS.ui,
    viewport: {
      width: 5120,
      height: 1440,
      devicePixelRatio: 1,
      monitorCount: 2,
    },
    expected: null as never,
  },
  {
    id: 'reordered-painting-tablet',
    layout: reorderedPainting,
    viewport: {
      width: 1366,
      height: 1024,
      devicePixelRatio: 1.5,
      monitorCount: 1,
    },
    expected: null as never,
  },
].map((fixture) => ({
  ...fixture,
  expected: materializeWorkspaceLayoutFixture(fixture),
}));

console.log(JSON.stringify(fixtures, null, 2));
