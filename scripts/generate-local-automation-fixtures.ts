import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  materializeLocalAutomationFixture,
  type LocalAutomationFixture,
} from '../src/core/localAutomationPolicy.ts';

const fixtures: LocalAutomationFixture[] = [
  { id: 'background-removal-no-model', feature: 'background-removal', modelPackPresent: false, userOptedIn: false },
  { id: 'generative-fill-no-provider', feature: 'generative-fill', modelPackPresent: false, userOptedIn: false },
  { id: 'action-recorder-supported', feature: 'action-recorder' },
  { id: 'scripting-disabled', feature: 'scripting' },
];

const outputPath = resolve('tests/fixtures/local-automation-fixtures.json');
const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeLocalAutomationFixture(fixture),
}));

await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Wrote ${output.length} local-automation fixtures to ${outputPath}`);
