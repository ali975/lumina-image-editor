export interface ParserRegressionCase {
  id: string;
  format: 'psd' | 'tiff' | 'project' | 'xcf' | 'raw';
  description: string;
  expected: 'reject' | 'accept';
}

export const PARSER_HARDENING_CHECKLIST = [
  'bounded byte ranges before every binary read',
  'safe integer arithmetic for offsets and sizes',
  'document dimension and pixel-count limits before allocation',
  'entry/page/depth traversal limits for container formats',
  'actionable errors instead of assertions for corrupt input',
] as const;

export const PARSER_REGRESSION_CASES: ParserRegressionCase[] = [
  {
    id: 'psd-short-header',
    format: 'psd',
    description: 'PSD shorter than the fixed header must reject before DataView reads beyond bounds.',
    expected: 'reject',
  },
  {
    id: 'psd-invalid-signature',
    format: 'psd',
    description: 'PSD parser must reject non-8BPS signatures.',
    expected: 'reject',
  },
  {
    id: 'tiff-invalid-ifd-offset',
    format: 'tiff',
    description: 'TIFF parser must reject first IFD offsets outside the file.',
    expected: 'reject',
  },
  {
    id: 'project-invalid-json',
    format: 'project',
    description: 'Project reader must reject invalid JSON before state replacement.',
    expected: 'reject',
  },
  {
    id: 'project-future-version',
    format: 'project',
    description: 'Project reader must reject snapshots created by newer schema versions.',
    expected: 'reject',
  },
  {
    id: 'xcf-unsupported-before-parser',
    format: 'xcf',
    description: 'XCF files must reject through the unsupported-format policy before any parser allocation or editable import claim.',
    expected: 'reject',
  },
  {
    id: 'raw-unsupported-before-decoder',
    format: 'raw',
    description: 'Camera RAW files must reject through the unsupported-format policy before demosaic, profile or preview allocation work.',
    expected: 'reject',
  },
];

export const assertParserHardeningChecklistComplete = (checkedItems: readonly string[]) => {
  const missing = PARSER_HARDENING_CHECKLIST.filter((item) => !checkedItems.includes(item));
  if (missing.length > 0) {
    throw new Error(`Parser hardening checklist missing: ${missing.join(', ')}`);
  }
};
