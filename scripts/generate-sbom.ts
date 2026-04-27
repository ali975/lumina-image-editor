import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const packageJson = JSON.parse(await readFile(resolve('package.json'), 'utf8')) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

const packageLock = JSON.parse(await readFile(resolve('package-lock.json'), 'utf8')) as {
  packages?: Record<string, { version?: string }>;
};

const cargoMetadataRaw = await execFileAsync('cargo', ['metadata', '--locked', '--format-version', '1', '--no-deps'], {
  cwd: resolve('src-tauri'),
});
const cargoMetadata = JSON.parse(cargoMetadataRaw.stdout) as {
  packages?: Array<{
    name: string;
    version: string;
    dependencies?: Array<{ name: string; req: string }>;
  }>;
};

const npmPackages = Object.entries(packageJson.dependencies ?? {}).map(([name, requested]) => ({
  name,
  requested,
  resolved: packageLock.packages?.[`node_modules/${name}`]?.version ?? null,
  scope: 'runtime',
}));

const npmDevPackages = Object.entries(packageJson.devDependencies ?? {}).map(([name, requested]) => ({
  name,
  requested,
  resolved: packageLock.packages?.[`node_modules/${name}`]?.version ?? null,
  scope: 'development',
}));

const cargoPackages =
  cargoMetadata.packages?.map((entry) => ({
    name: entry.name,
    version: entry.version,
    dependencies: (entry.dependencies ?? []).map((dependency) => ({
      name: dependency.name,
      req: dependency.req,
    })),
  })) ?? [];

const sbom = {
  generatedAt: new Date().toISOString(),
  format: 'lumina-workspace-inventory-v1',
  npm: [...npmPackages, ...npmDevPackages],
  cargo: cargoPackages,
};

const outputDirectory = resolve('artifacts', 'sbom');
await mkdir(outputDirectory, { recursive: true });
const outputPath = resolve(outputDirectory, 'lumina-sbom.json');
await writeFile(outputPath, `${JSON.stringify(sbom, null, 2)}\n`, 'utf8');
console.log(`Wrote SBOM inventory to ${outputPath}`);
