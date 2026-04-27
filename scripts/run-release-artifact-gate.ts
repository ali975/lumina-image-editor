import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  evaluateReleaseArtifactGate,
  type ReleaseArtifactManifest,
} from '../src/core/releaseArtifactPolicy.ts';

const requireArtifacts = process.argv.includes('--require-artifacts');

const readJson = async <T>(path: string): Promise<T | null> => {
  try {
    const value = await readFile(path, 'utf8');
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

const minimumCiReport = await readJson<{ steps?: unknown[] }>(resolve('artifacts', 'ci', 'minimum-ci-report.json'));
const supplyChainReport = await readJson<{ releaseBlocked?: boolean }>(
  resolve('artifacts', 'supply-chain', 'audit-report.json'),
);
const releaseManifest = await readJson<ReleaseArtifactManifest>(
  resolve('artifacts', 'release', 'release-manifest.json'),
);

const evaluation = evaluateReleaseArtifactGate({
  manifest: releaseManifest,
  minimumCiPassed: Array.isArray(minimumCiReport?.steps) && minimumCiReport.steps.length > 0,
  supplyChainBlocked: Boolean(supplyChainReport?.releaseBlocked),
  requireArtifacts,
});

const report = {
  generatedAt: new Date().toISOString(),
  suite: 'release-artifact-gate',
  requireArtifacts,
  manifestPresent: releaseManifest !== null,
  ...evaluation,
};

const outputDirectory = resolve('artifacts', 'release');
await mkdir(outputDirectory, { recursive: true });
const outputPath = resolve(outputDirectory, 'release-gate-report.json');
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report, null, 2));

if (requireArtifacts && !report.releaseReady) {
  process.exitCode = 1;
}
