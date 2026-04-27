import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { materializePanelPerformanceFixture } from '../src/core/panelPerformancePolicy.ts';

const fixtures = [
  {
    id: 'short-layer-list-no-virtualization',
    totalRows: 48,
    scrollTop: 0,
    viewportHeight: 420,
  },
  {
    id: 'deep-scroll-large-layer-list',
    totalRows: 10000,
    scrollTop: 148260,
    viewportHeight: 720,
  },
  {
    id: 'clamped-scroll-start',
    totalRows: 2048,
    scrollTop: -240,
    viewportHeight: 480,
  },
].map((fixture) => ({
  ...fixture,
  expected: materializePanelPerformanceFixture(fixture),
}));

const outputPath = resolve('tests/fixtures/panel-performance-fixtures.json');
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(fixtures, null, 2)}\n`, 'utf8');
