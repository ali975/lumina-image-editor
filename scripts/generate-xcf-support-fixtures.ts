import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { materializeXcfSupportFixture, type XcfSupportFixture } from '../src/core/xcfSupportPolicy.ts';

const fixtures: XcfSupportFixture[] = [
  {
    id: 'xcf-extension-reject',
    fileName: 'layered-artwork.xcf',
    mimeType: 'application/x-xcf',
    fileSize: 128 * 1024,
  },
  {
    id: 'xcf-large-still-bounded',
    fileName: 'large-composition.xcf',
    mimeType: 'application/octet-stream',
    fileSize: 512 * 1024 * 1024,
  },
];

const outputPath = resolve('tests/fixtures/xcf-support-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeXcfSupportFixture(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} XCF support fixtures to ${outputPath}`);
