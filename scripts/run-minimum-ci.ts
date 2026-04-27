import { exec } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

const runCommand = async (label: string, command: string, cwd = resolve('.')) => {
  const startedAt = Date.now();
  await execAsync(command, { cwd });
  return {
    label,
    command,
    durationMs: Date.now() - startedAt,
  };
};

const steps = [
  await runCommand('typecheck', 'npx.cmd tsc -b'),
  await runCommand('lint', 'npm.cmd run lint'),
  await runCommand('tests', 'npm.cmd test'),
  await runCommand('supply-chain-audit', 'npm.cmd run audit:supply-chain'),
  await runCommand('tauri-check', 'cargo check', resolve('src-tauri')),
];

const report = {
  generatedAt: new Date().toISOString(),
  suite: 'minimum-ci',
  steps,
  totalDurationMs: steps.reduce((total, step) => total + step.durationMs, 0),
};

const outputDirectory = resolve('artifacts', 'ci');
await mkdir(outputDirectory, { recursive: true });
const outputPath = resolve(outputDirectory, 'minimum-ci-report.json');
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report, null, 2));
