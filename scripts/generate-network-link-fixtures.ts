import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { materializeNetworkLinkFixture, type NetworkLinkFixture } from '../src/core/networkLinkPolicy.ts';

const fixtures: NetworkLinkFixture[] = [
  { id: 'public-https', url: 'https://tauri.app/security/' },
  { id: 'public-https-sanitized', url: 'https://docs.example.com/path?token=secret#frag' },
  { id: 'blocked-http-downgrade', url: 'http://docs.example.com/help' },
  { id: 'blocked-javascript-scheme', url: 'javascript:alert(1)' },
  { id: 'blocked-credentials', url: 'https://user:pass@example.com/secure' },
  { id: 'blocked-localhost', url: 'https://localhost:3000/dashboard' },
  { id: 'blocked-private-ip', url: 'https://192.168.1.22/admin' },
];

const outputPath = resolve('tests/fixtures/network-link-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeNetworkLinkFixture(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} network-link fixtures to ${outputPath}`);
