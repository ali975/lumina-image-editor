import { runSelectionStressBenchmark } from '../src/core/selectionStress.ts';

const metrics = runSelectionStressBenchmark();
console.log(JSON.stringify(metrics, null, 2));
