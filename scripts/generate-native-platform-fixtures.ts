import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  materializeNativePlatformFixture,
  type NativePlatformFixture,
} from '../src/core/nativePlatformPolicy.ts';

const fixtures: NativePlatformFixture[] = [
  {
    id: 'windows-native-default',
    platform: 'windows',
    shell: 'native',
    energyPreference: 'default',
    batterySaverActive: false,
  },
  {
    id: 'macos-native-battery',
    platform: 'macos',
    shell: 'native',
    energyPreference: 'prefer-battery',
    batterySaverActive: true,
  },
  {
    id: 'linux-browser-fallback',
    platform: 'linux',
    shell: 'browser',
    energyPreference: 'default',
    batterySaverActive: false,
  },
];

const outputPath = resolve('tests/fixtures/native-platform-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeNativePlatformFixture(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} native-platform fixtures to ${outputPath}`);
