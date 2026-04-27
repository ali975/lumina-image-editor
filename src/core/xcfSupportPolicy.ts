import { MAX_METADATA_IMPORT_BYTES, assertFileSize, formatBytes } from './fileGuards.ts';
import { assertImportCapability, getFormatCapability } from './formatSupportPolicy.ts';

export type XcfSupportPriority = 'P2-optional';
export type XcfRuntimeSupport = 'unsupported';

export interface XcfSupportFixture {
  id: string;
  fileName: string;
  mimeType?: string;
  fileSize: number;
}

export const XCF_SUPPORT_POLICY = {
  priority: 'P2-optional' satisfies XcfSupportPriority,
  runtimeSupport: 'unsupported' satisfies XcfRuntimeSupport,
  productDecision:
    'XCF remains optional secondary support. The current product will not claim GIMP document import until a real parser, open corpus and security review exist.',
  currentUserPath:
    'Use GIMP to export flattened PNG/WebP for pixel editing in Lumina; keep layered .xcf files in GIMP.',
  maxRejectedFileBytes: MAX_METADATA_IMPORT_BYTES,
  plannedFeatureSubset: [
    'header/version validation',
    'canvas dimensions and color mode metadata',
    'layer tree names and bounds as metadata',
    'flattened composite import only after parser hardening',
  ],
  explicitlyUnsupportedUntilParserExists: [
    'editable GIMP layer stack import',
    'masks/channels/parasites roundtrip',
    'native XCF export',
    'GIMP filter/effect stack parity',
  ],
  openLicensedCorpusSources: [
    'GIMP source tree and docs examples with explicit license review',
    'self-authored synthetic XCF header fixtures checked into this repository',
    'future public-domain/CC0 sample files recorded with source URL and license text before use',
  ],
} as const;

export const describeXcfSupportPolicy = () =>
  `XCF: ${XCF_SUPPORT_POLICY.runtimeSupport}; ${XCF_SUPPORT_POLICY.priority}; ${XCF_SUPPORT_POLICY.currentUserPath}`;

export const createXcfSupportDiagnostics = () => {
  const capability = getFormatCapability('xcf');
  return {
    formatId: 'xcf',
    label: capability?.label ?? 'GIMP XCF',
    support: capability?.support ?? 'unsupported',
    workflow: capability?.workflow ?? 'unsupported',
    canImport: capability?.canImport ?? false,
    canExport: capability?.canExport ?? false,
    priority: XCF_SUPPORT_POLICY.priority,
    userMessage: capability?.userMessage ?? XCF_SUPPORT_POLICY.currentUserPath,
    plannedFeatureSubset: [...XCF_SUPPORT_POLICY.plannedFeatureSubset],
    explicitlyUnsupportedUntilParserExists: [...XCF_SUPPORT_POLICY.explicitlyUnsupportedUntilParserExists],
    openLicensedCorpusSources: [...XCF_SUPPORT_POLICY.openLicensedCorpusSources],
    maxRejectedFileBytes: XCF_SUPPORT_POLICY.maxRejectedFileBytes,
  };
};

export const rejectXcfImport = (file: File): never => {
  assertFileSize(file, XCF_SUPPORT_POLICY.maxRejectedFileBytes, 'XCF unsupported import guard');
  assertImportCapability(file, 'unsupported', ['xcf']);
  throw new Error(
    `XCF import is disabled. ${XCF_SUPPORT_POLICY.currentUserPath} Maximum rejected file size checked before any future parser work: ${formatBytes(
      XCF_SUPPORT_POLICY.maxRejectedFileBytes,
    )}.`,
  );
};

export const materializeXcfSupportFixture = (fixture: XcfSupportFixture) => {
  const diagnostics = createXcfSupportDiagnostics();
  const fileLike = { name: fixture.fileName, type: fixture.mimeType ?? '' };

  return {
    id: fixture.id,
    support: diagnostics.support,
    workflow: diagnostics.workflow,
    canImport: diagnostics.canImport,
    canExport: diagnostics.canExport,
    priority: diagnostics.priority,
    plannedFeatureSubsetCount: diagnostics.plannedFeatureSubset.length,
    unsupportedFeatureCount: diagnostics.explicitlyUnsupportedUntilParserExists.length,
    openLicensedCorpusSourceCount: diagnostics.openLicensedCorpusSources.length,
    resolvedMessage: diagnostics.userMessage,
    wouldBeRejectedBeforeParse: fixture.fileSize <= diagnostics.maxRejectedFileBytes,
    matrixMessageIncludesXcf: /XCF/i.test(diagnostics.userMessage),
    filenameResolvesAsXcf: /\.xcf$/i.test(fileLike.name) || fileLike.type === 'application/x-xcf',
  };
};
