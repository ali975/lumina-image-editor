import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { materializeSupplyChainFixture, type SupplyChainFixture } from '../src/core/supplyChainPolicy.ts';

const fixtures: SupplyChainFixture[] = [
  {
    id: 'clean-audit',
    summary: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 },
  },
  {
    id: 'moderate-warning',
    summary: { info: 0, low: 0, moderate: 2, high: 0, critical: 0, total: 2 },
  },
  {
    id: 'high-blocker',
    summary: { info: 0, low: 0, moderate: 0, high: 1, critical: 0, total: 1 },
  },
];

const outputPath = resolve('tests/fixtures/supply-chain-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeSupplyChainFixture(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} supply-chain fixtures to ${outputPath}`);
