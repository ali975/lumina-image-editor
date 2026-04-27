import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { evaluatePackagingTarget, type PackagingFixture } from '../src/core/packagingPolicy.ts';

const fixtures: PackagingFixture[] = [
  { id: 'windows-msi-individual', target: 'msi', channel: 'individual-stable', silentInstallRequested: true },
  { id: 'macos-pkg-enterprise-lts', target: 'pkg', channel: 'enterprise-lts', silentInstallRequested: true },
  { id: 'linux-appimage-no-silent', target: 'appimage', channel: 'individual-stable', silentInstallRequested: false },
];

const outputPath = resolve('tests/fixtures/packaging-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: evaluatePackagingTarget(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} packaging fixtures to ${outputPath}`);
