import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { materializeTelemetryFixture, type TelemetryFixture } from '../src/core/telemetryPolicy.ts';

const fixtures: TelemetryFixture[] = [
  {
    id: 'workspace-preset-sanitized',
    event: {
      name: 'workspace.preset-changed',
      payload: {
        preset: 'photo',
        documentName: 'secret-project',
        panelCount: 4,
      },
    },
  },
  {
    id: 'sensitive-mode-sanitized',
    event: {
      name: 'privacy.sensitive-mode-toggled',
      payload: {
        enabled: true,
        filePath: 'C:/secret/file.psd',
      },
    },
  },
  {
    id: 'export-sanitized',
    event: {
      name: 'document.exported',
      payload: {
        format: 'png',
        width: 1920,
        height: 1080,
        layerName: 'private-layer',
      },
    },
  },
];

const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeTelemetryFixture(fixture),
}));

const outputDirectory = resolve('tests', 'fixtures');
await mkdir(outputDirectory, { recursive: true });
await writeFile(resolve(outputDirectory, 'telemetry-fixtures.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(output, null, 2));
