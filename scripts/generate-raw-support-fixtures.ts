import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  materializeRawCameraSupportFixture,
  type RawCameraSupportFixture,
} from '../src/core/rawSupportPolicy.ts';

const fixtures: RawCameraSupportFixture[] = [
  {
    id: 'dng-camera-not-claimed',
    fileName: 'sample-camera.dng',
    mimeType: 'image/x-adobe-dng',
    fileSize: 64 * 1024 * 1024,
    cameraMake: 'FixtureCam',
    cameraModel: 'Open-1',
  },
  {
    id: 'vendor-raw-not-decoded',
    fileName: 'wedding.nef',
    mimeType: 'application/octet-stream',
    fileSize: 256 * 1024 * 1024,
    cameraMake: 'Nikon',
    cameraModel: 'Synthetic',
  },
];

const outputPath = resolve('tests/fixtures/raw-support-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeRawCameraSupportFixture(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} RAW support fixtures to ${outputPath}`);
