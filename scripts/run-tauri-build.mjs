import { printTauriEnvironmentReport, runTauriCli, runTauriEnvironmentCheck } from './tauri-env-lib.mjs';

const cwd = process.cwd();
const report = runTauriEnvironmentCheck(cwd);

if (!report.ok) {
  printTauriEnvironmentReport(report);
  process.exit(1);
}

const result = runTauriCli(cwd, ['build']);
process.exit(result.status ?? 1);
