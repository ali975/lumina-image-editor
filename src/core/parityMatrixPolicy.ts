export type ParityStatus = 'full' | 'partial' | 'none' | 'planned';
export type UserWarningLevel = 'none' | 'info' | 'warning' | 'blocked';

export interface ParityMatrixRow {
  id: string;
  label: string;
  psdImport: ParityStatus;
  exportSupport: ParityStatus;
  editingSupport: ParityStatus;
  performanceNote: string;
  changedIn: string;
  evidence: string[];
  userWarning: {
    level: UserWarningLevel;
    message: string;
  };
}

export const PARITY_MATRIX_COLUMNS = [
  'id',
  'label',
  'psdImport',
  'exportSupport',
  'editingSupport',
  'performanceNote',
  'changedIn',
  'evidence',
  'userWarning',
] as const;

export const PARITY_MATRIX_VERSION = '2026-04-17-runtime-policy';

export const PARITY_MATRIX_ROWS: ParityMatrixRow[] = [
  {
    id: 'psd-psb-metadata-shell',
    label: 'PSD/PSB metadata shell import',
    psdImport: 'partial',
    exportSupport: 'none',
    editingSupport: 'none',
    performanceNote: 'Metadata parser is bounded by file size, timeout and memory guards.',
    changedIn: PARITY_MATRIX_VERSION,
    evidence: ['readPsdFile', 'tests/trust-foundation.test.ts'],
    userWarning: {
      level: 'warning',
      message: 'PSD/PSB import reads metadata only; pixels, layers, effects and smart filters are not editable.',
    },
  },
  {
    id: 'raster-export-flattened',
    label: 'Flattened raster export',
    psdImport: 'none',
    exportSupport: 'partial',
    editingSupport: 'partial',
    performanceNote: 'Raster export uses guarded canvas composite and browser encoder paths.',
    changedIn: PARITY_MATRIX_VERSION,
    evidence: ['exportDocumentAsPng', 'runFileIoPerformanceBenchmark'],
    userWarning: {
      level: 'info',
      message: 'Raster export writes the flattened current composite and does not preserve source metadata or smart filters.',
    },
  },
  {
    id: 'cpu-adjustment-layers',
    label: 'CPU-canvas adjustment layers',
    psdImport: 'none',
    exportSupport: 'partial',
    editingSupport: 'partial',
    performanceNote: 'Adjustment graphs are CPU-canvas only and memory bounded.',
    changedIn: PARITY_MATRIX_VERSION,
    evidence: ['FILTER_EFFECTS_POLICY', 'tests/fixtures/filter-effects-fixtures.json'],
    userWarning: {
      level: 'info',
      message: 'Lumina adjustment layers are editable; PSD adjustment layers are not decoded into native adjustment layers yet.',
    },
  },
  {
    id: 'destructive-gpu-smart-filters',
    label: 'Destructive, GPU and PSD smart filters',
    psdImport: 'none',
    exportSupport: 'none',
    editingSupport: 'none',
    performanceNote: 'No runtime support is claimed before shader/native filter parity fixtures exist.',
    changedIn: PARITY_MATRIX_VERSION,
    evidence: ['FILTER_EFFECTS_POLICY'],
    userWarning: {
      level: 'blocked',
      message: 'Destructive raster filters, GPU filters and PSD smart filters are not supported yet.',
    },
  },
];

export const validateParityMatrixRows = (rows: readonly ParityMatrixRow[] = PARITY_MATRIX_ROWS) => {
  const ids = new Set<string>();
  const failures: string[] = [];

  for (const row of rows) {
    if (ids.has(row.id)) {
      failures.push(`${row.id}: duplicate parity row id`);
    }
    ids.add(row.id);

    if (!row.changedIn) {
      failures.push(`${row.id}: missing changedIn version label`);
    }

    if (row.evidence.length === 0) {
      failures.push(`${row.id}: missing runtime/test evidence`);
    }

    if (row.userWarning.level !== 'none' && row.userWarning.message.length === 0) {
      failures.push(`${row.id}: warning level requires user-visible copy`);
    }
  }

  return {
    rowCount: rows.length,
    failures,
    passed: failures.length === 0,
  };
};

export const resolveParityUserWarnings = (rows: readonly ParityMatrixRow[] = PARITY_MATRIX_ROWS) =>
  rows
    .filter((row) => row.userWarning.level !== 'none')
    .map((row) => ({
      id: row.id,
      level: row.userWarning.level,
      message: row.userWarning.message,
    }));
