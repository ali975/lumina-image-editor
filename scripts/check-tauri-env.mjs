import { printTauriEnvironmentReport, runTauriEnvironmentCheck } from './tauri-env-lib.mjs';

const report = runTauriEnvironmentCheck(process.cwd());
printTauriEnvironmentReport(report);

process.exit(report.ok ? 0 : 1);
