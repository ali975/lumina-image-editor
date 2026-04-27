import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  materializePluginSecurityFixture,
  type PluginSecurityFixture,
} from '../src/core/pluginSecurityPolicy.ts';

const fixtures: PluginSecurityFixture[] = [
  {
    id: 'metadata-only-plugin-still-blocked',
    manifest: {
      id: 'sample.metadata-reader',
      name: 'Metadata Reader',
      version: '1.0.0',
      requestedCapabilities: ['document.readMetadata'],
      signature: null,
    },
  },
  {
    id: 'network-and-file-plugin-denied',
    manifest: {
      id: 'sample.sync',
      name: 'Sync Plugin',
      version: '1.0.0',
      requestedCapabilities: ['file.open', 'file.save', 'network.fetch'],
      signature: { signer: 'unknown', digest: 'sha256-fixture' },
    },
  },
  {
    id: 'unknown-capability-rejected',
    manifest: {
      id: 'sample.future',
      name: 'Future Plugin',
      version: '1.0.0',
      requestedCapabilities: ['document.readMetadata', 'native.shell'],
      signature: null,
    },
  },
];

const outputPath = resolve('tests/fixtures/plugin-security-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializePluginSecurityFixture(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} plugin-security fixtures to ${outputPath}`);
