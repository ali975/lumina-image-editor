import { exec } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

const runCommand = async (label: string, command: string) => {
  const startedAt = Date.now();
  const { stdout } = await execAsync(command, { cwd: resolve('.') });
  return {
    label,
    command,
    durationMs: Date.now() - startedAt,
    output: stdout.trim(),
  };
};

const benchmarks = [
  await runCommand('brush', 'npm.cmd run benchmark:brush'),
  await runCommand('selection', 'npm.cmd run benchmark:selection'),
  await runCommand('file-io', 'npm.cmd run benchmark:file-io'),
  await runCommand('transform-sampling', 'npm.cmd run benchmark:transform-sampling'),
  await runCommand('panel', 'npm.cmd run benchmark:panel'),
];

const report = {
  generatedAt: new Date().toISOString(),
  suite: 'nightly-performance',
  benchmarks,
  totalDurationMs: benchmarks.reduce((total, benchmark) => total + benchmark.durationMs, 0),
};

const outputDirectory = resolve('artifacts', 'benchmarks');
await mkdir(outputDirectory, { recursive: true });
const outputPath = resolve(outputDirectory, 'nightly-performance-report.json');
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report, null, 2));
