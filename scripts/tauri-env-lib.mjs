import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCommand = isWindows ? 'npm.cmd' : 'npm';
const whichCommand = isWindows ? 'where' : 'which';

const run = (command, args, cwd, capture = true) => {
  const baseOptions = {
    cwd,
    stdio: capture ? 'pipe' : 'inherit',
    ...(capture ? { encoding: 'utf8' } : {}),
  };

  if (isWindows && command.toLowerCase().endsWith('.cmd')) {
    return spawnSync(`${command} ${args.join(' ')}`, {
      ...baseOptions,
      shell: true,
    });
  }

  return spawnSync(command, args, baseOptions);
};

const commandExists = (command, cwd) => {
  const result = run(whichCommand, [command], cwd);
  return {
    present: result.status === 0,
    location: result.status === 0 ? result.stdout.trim().split(/\r?\n/)[0] ?? null : null,
  };
};

const packageInstalled = (cwd, packageName) =>
  existsSync(join(cwd, 'node_modules', ...packageName.split('/')));

export const runTauriEnvironmentCheck = (cwd) => {
  const requiredFiles = [
    'package.json',
    'src-tauri/Cargo.toml',
    'src-tauri/build.rs',
    'src-tauri/src/main.rs',
    'src-tauri/tauri.conf.json',
    'src-tauri/capabilities/default.json',
    'src-tauri/icons/lumina.svg',
    'src-tauri/icons/icon.ico',
  ];

  const requiredPackages = [
    '@tauri-apps/cli',
    '@tauri-apps/api',
    '@tauri-apps/plugin-dialog',
    '@tauri-apps/plugin-fs',
  ];

  const rustc = commandExists('rustc', cwd);
  const cargo = commandExists('cargo', cwd);
  const rustup = commandExists('rustup', cwd);
  const tauriInfo = run(npmCommand, ['exec', 'tauri', 'info'], cwd);

  const missingFiles = requiredFiles.filter((file) => !existsSync(join(cwd, file)));
  const missingPackages = requiredPackages.filter((packageName) => !packageInstalled(cwd, packageName));
  const blockers = [];

  if (!rustc.present) {
    blockers.push('rustc is missing. Install Rust stable MSVC toolchain with rustup.');
  }
  if (!cargo.present) {
    blockers.push('cargo is missing. Install Rust stable MSVC toolchain with rustup.');
  }
  if (missingFiles.length > 0) {
    blockers.push(`Required Tauri project files are missing: ${missingFiles.join(', ')}`);
  }
  if (missingPackages.length > 0) {
    blockers.push(`Required frontend packages are missing: ${missingPackages.join(', ')}`);
  }

  return {
    rustc,
    cargo,
    rustup,
    missingFiles,
    missingPackages,
    tauriInfo,
    ok: blockers.length === 0,
    blockers,
  };
};

export const printTauriEnvironmentReport = (report) => {
  console.log('Lumina Tauri Environment Check');
  console.log(`- rustc: ${report.rustc.present ? `OK (${report.rustc.location})` : 'MISSING'}`);
  console.log(`- cargo: ${report.cargo.present ? `OK (${report.cargo.location})` : 'MISSING'}`);
  console.log(`- rustup: ${report.rustup.present ? `OK (${report.rustup.location})` : 'MISSING'}`);
  console.log(`- project files: ${report.missingFiles.length === 0 ? 'OK' : `MISSING (${report.missingFiles.join(', ')})`}`);
  console.log(`- packages: ${report.missingPackages.length === 0 ? 'OK' : `MISSING (${report.missingPackages.join(', ')})`}`);
  console.log('');
  console.log('tauri info output:');
  if (report.tauriInfo.stdout) {
    console.log(report.tauriInfo.stdout.trim());
  }
  if (report.tauriInfo.stderr) {
    console.log(report.tauriInfo.stderr.trim());
  }
  if (report.blockers.length > 0) {
    console.log('');
    console.log('blocking requirements:');
    report.blockers.forEach((blocker) => console.log(`- ${blocker}`));
    console.log('- See docs/windows-packaging-setup.md for the exact local setup flow.');
  }
};

export const runTauriCli = (cwd, args) => {
  const result = run(npmCommand, ['exec', 'tauri', ...args], cwd, true);
  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  return result;
};
