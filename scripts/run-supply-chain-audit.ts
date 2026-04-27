import { exec, execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { evaluateSupplyChainGate, type DependencyAuditSummary, type EcosystemAuditStatus } from '../src/core/supplyChainPolicy.ts';

const execFileAsync = promisify(execFile);
const execAsync = promisify(exec);

const emptySummary = (): DependencyAuditSummary => ({
  info: 0,
  low: 0,
  moderate: 0,
  high: 0,
  critical: 0,
  total: 0,
});

const parseNpmAuditSummary = async (): Promise<EcosystemAuditStatus> => {
  const { stdout } = await execAsync('npm.cmd audit --json', { cwd: resolve('.') });
  const report = JSON.parse(stdout) as {
    metadata?: {
      vulnerabilities?: DependencyAuditSummary;
    };
  };
  return {
    ecosystem: 'npm',
    scanner: 'npm-audit',
    available: true,
    summary: report.metadata?.vulnerabilities ?? emptySummary(),
    note: 'npm audit executed against package-lock.json',
  };
};

const parseCargoAuditSummary = async (): Promise<EcosystemAuditStatus> => {
  try {
    const { stdout } = await execFileAsync('cargo', ['audit', '--json'], { cwd: resolve('src-tauri') });
    const report = JSON.parse(stdout) as {
      vulnerabilities?: {
        count?: number;
        list?: unknown[];
      };
      warnings?: {
        count?: number;
      };
    };
    const high = report.vulnerabilities?.count ?? report.vulnerabilities?.list?.length ?? 0;
    const moderate = report.warnings?.count ?? 0;
    return {
      ecosystem: 'cargo',
      scanner: 'cargo-audit',
      available: true,
      summary: {
        ...emptySummary(),
        high,
        moderate,
        total: high + moderate,
      },
      note: 'cargo audit executed against Cargo.lock',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ecosystem: 'cargo',
      scanner: 'cargo-audit',
      available: false,
      summary: emptySummary(),
      note: `cargo audit unavailable: ${message.split('\n')[0]}`,
    };
  }
};

const parseCargoInventoryCount = async () => {
  const { stdout } = await execFileAsync('cargo', ['metadata', '--locked', '--format-version', '1', '--no-deps'], {
    cwd: resolve('src-tauri'),
  });
  const metadata = JSON.parse(stdout) as { packages?: Array<{ dependencies?: unknown[] }> };
  return metadata.packages?.[0]?.dependencies?.length ?? 0;
};

const parseNpmInventoryCount = async () => {
  const raw = await readFile(resolve('package-lock.json'), 'utf8');
  const lock = JSON.parse(raw) as { packages?: Record<string, unknown> };
  return Object.keys(lock.packages ?? {}).filter((key) => key !== '').length;
};

const npm = await parseNpmAuditSummary();
const cargo = await parseCargoAuditSummary();
const gate = evaluateSupplyChainGate({
  npm,
  cargo,
  signedUpdateChannelConfigured: false,
});

const output = {
  generatedAt: new Date().toISOString(),
  npm,
  cargo,
  inventories: {
    npmPackages: await parseNpmInventoryCount(),
    cargoDirectDependencies: await parseCargoInventoryCount(),
  },
  gate,
};

const outputDirectory = resolve('artifacts', 'supply-chain');
await mkdir(outputDirectory, { recursive: true });
const outputPath = resolve(outputDirectory, 'audit-report.json');
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(output, null, 2));
