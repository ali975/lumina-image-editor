export type ScopeSupport = 'supported' | 'partial' | 'unsupported';

export interface ProductPersona {
  id: string;
  label: string;
  needs: string[];
}

export interface ScopePolicyEntry {
  id: string;
  label: string;
  support: ScopeSupport;
  userMessage: string;
  parityLevel: 'P0' | 'P1' | 'P2';
}

export interface DefinitionOfDoneGate {
  id: string;
  label: string;
  evidence: 'test' | 'metric' | 'review' | 'docs';
  requiredScript?: 'build' | 'lint' | 'test';
}

export const PRODUCT_PRINCIPLES = [
  'local-first file ownership',
  'deterministic editing where practical',
  'transparent limits for unsupported format and effect behavior',
  'safe recovery before advanced feature expansion',
] as const;

export const TARGET_PERSONAS: ProductPersona[] = [
  {
    id: 'solo-creator',
    label: 'Solo creator',
    needs: ['fast raster edits', 'clear export behavior', 'low setup overhead'],
  },
  {
    id: 'production-designer',
    label: 'Production designer',
    needs: ['predictable layers', 'reliable undo', 'honest PSD/TIFF limits'],
  },
  {
    id: 'privacy-sensitive-editor',
    label: 'Privacy-sensitive editor',
    needs: ['local processing', 'no background network', 'recoverable session snapshots'],
  },
];

export const SCOPE_POLICY: ScopePolicyEntry[] = [
  {
    id: 'lumina-session',
    label: 'Lumina session snapshots',
    support: 'supported',
    userMessage: '.lumina stores the editable Lumina session snapshot.',
    parityLevel: 'P0',
  },
  {
    id: 'raster-import',
    label: 'Raster image import',
    support: 'supported',
    userMessage: 'PNG, JPEG, WebP, GIF, BMP, SVG, and AVIF open as raster documents when the runtime can decode them.',
    parityLevel: 'P0',
  },
  {
    id: 'psd-import',
    label: 'PSD import',
    support: 'partial',
    userMessage: 'PSD support is metadata-only inspection; original pixels and layers are not imported yet.',
    parityLevel: 'P0',
  },
  {
    id: 'tiff-import',
    label: 'TIFF import',
    support: 'partial',
    userMessage: 'TIFF support is metadata-only inspection; original pixels and layers are not imported yet.',
    parityLevel: 'P0',
  },
  {
    id: 'svg-export',
    label: 'SVG export',
    support: 'partial',
    userMessage: 'SVG export is a flattened raster composite wrapped in SVG markup.',
    parityLevel: 'P0',
  },
  {
    id: 'native-psd-roundtrip',
    label: 'Native PSD roundtrip',
    support: 'unsupported',
    userMessage: 'Native PSD roundtrip is intentionally not claimed in this alpha.',
    parityLevel: 'P1',
  },
  {
    id: 'cloud-ai',
    label: 'Cloud AI processing',
    support: 'unsupported',
    userMessage: 'Cloud AI processing is not enabled by default and requires explicit opt-in before any future use.',
    parityLevel: 'P2',
  },
];

export const DEFINITION_OF_DONE_GATES: DefinitionOfDoneGate[] = [
  {
    id: 'unit-or-integration-test',
    label: 'Unit or integration coverage exists for the touched behavior.',
    evidence: 'test',
    requiredScript: 'test',
  },
  {
    id: 'build-typecheck',
    label: 'TypeScript build and production bundle complete.',
    evidence: 'test',
    requiredScript: 'build',
  },
  {
    id: 'lint-clean',
    label: 'Lint is clean for changed source.',
    evidence: 'test',
    requiredScript: 'lint',
  },
  {
    id: 'performance-metric',
    label: 'Performance-sensitive changes expose a smoke metric or guard.',
    evidence: 'metric',
  },
  {
    id: 'security-review',
    label: 'New file, parser, or network surfaces are reviewed against policy.',
    evidence: 'review',
  },
  {
    id: 'user-facing-copy',
    label: 'User-facing behavior is documented or visible in runtime copy.',
    evidence: 'docs',
  },
  {
    id: 'parity-format-note',
    label: 'Parity or format impact is recorded in project docs.',
    evidence: 'docs',
  },
];

export const validateFoundationPolicy = (availableScripts: Record<string, unknown>) => {
  if (TARGET_PERSONAS.length < 3) {
    throw new Error('Foundation policy requires at least three target personas.');
  }

  const supports = new Set(SCOPE_POLICY.map((entry) => entry.support));
  ['supported', 'partial', 'unsupported'].forEach((support) => {
    if (!supports.has(support as ScopeSupport)) {
      throw new Error(`Foundation scope policy is missing ${support} entries.`);
    }
  });

  const missingScripts = DEFINITION_OF_DONE_GATES
    .flatMap((gate) => (gate.requiredScript ? [gate.requiredScript] : []))
    .filter((script) => !(script in availableScripts));
  if (missingScripts.length > 0) {
    throw new Error(`DoD gates reference missing scripts: ${missingScripts.join(', ')}`);
  }
};
