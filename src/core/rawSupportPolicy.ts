import { MAX_METADATA_IMPORT_BYTES, assertFileSize, formatBytes } from './fileGuards.ts';
import { assertImportCapability, getFormatCapability, resolveFormatCapability } from './formatSupportPolicy.ts';

export type RawRuntimeSupport = 'unsupported';
export type RawEngineDecision = 'defer-libraw-or-native-decoder-adr';

export interface RawCameraSupportFixture {
  id: string;
  fileName: string;
  mimeType?: string;
  fileSize: number;
  cameraMake?: string;
  cameraModel?: string;
}

export const RAW_SUPPORT_POLICY = {
  runtimeSupport: 'unsupported' satisfies RawRuntimeSupport,
  engineDecision: 'defer-libraw-or-native-decoder-adr' satisfies RawEngineDecision,
  supportLabel: 'Unsupported until licensed RAW pipeline exists',
  cameraListApproach:
    'No camera model is listed as supported yet. Future support must be generated from the chosen decoder capability table and pinned fixture corpus, not marketing copy.',
  colorAndWhiteBalance:
    'RAW color profiles, camera matrices, white balance, demosaicing and highlight reconstruction are not interpreted by the current runtime.',
  performancePolicy:
    'Large RAW files are rejected before decode work; no Bayer buffer, preview pyramid or half-size demosaic allocation happens today.',
  maxRejectedFileBytes: MAX_METADATA_IMPORT_BYTES,
  allowedExtensions: ['raw', 'dng', 'cr2', 'nef', 'arw'],
  allowedMimeTypes: ['image/x-adobe-dng'],
  licensingRequirements: [
    'Choose LibRaw, rawspeed or a native decoder through ADR before implementation.',
    'Record decoder license, patent constraints and redistribution obligations before shipping.',
    'Add open-licensed RAW fixtures with camera make/model/source/license metadata before claiming support.',
  ],
  futureMinimumFeatureSubset: [
    'safe metadata/header probe',
    'camera make/model detection',
    'embedded preview extraction when licensed',
    'linear-to-working-sRGB conversion with explicit white balance policy',
    'bounded large-file decode budget',
  ],
} as const;

export const describeRawSupportPolicy = () =>
  `RAW: ${RAW_SUPPORT_POLICY.runtimeSupport}; ${RAW_SUPPORT_POLICY.supportLabel}; ${RAW_SUPPORT_POLICY.cameraListApproach}`;

export const createRawSupportDiagnostics = () => {
  const capability = getFormatCapability('raw');
  return {
    formatId: 'raw',
    label: capability?.label ?? 'Camera RAW',
    support: capability?.support ?? 'unsupported',
    workflow: capability?.workflow ?? 'unsupported',
    canImport: capability?.canImport ?? false,
    canExport: capability?.canExport ?? false,
    supportLabel: RAW_SUPPORT_POLICY.supportLabel,
    engineDecision: RAW_SUPPORT_POLICY.engineDecision,
    cameraListApproach: RAW_SUPPORT_POLICY.cameraListApproach,
    colorAndWhiteBalance: RAW_SUPPORT_POLICY.colorAndWhiteBalance,
    performancePolicy: RAW_SUPPORT_POLICY.performancePolicy,
    licensingRequirements: [...RAW_SUPPORT_POLICY.licensingRequirements],
    futureMinimumFeatureSubset: [...RAW_SUPPORT_POLICY.futureMinimumFeatureSubset],
    maxRejectedFileBytes: RAW_SUPPORT_POLICY.maxRejectedFileBytes,
  };
};

export const rejectRawImport = (file: File): never => {
  assertFileSize(file, RAW_SUPPORT_POLICY.maxRejectedFileBytes, 'RAW unsupported import guard');
  assertImportCapability(file, 'unsupported', ['raw']);
  throw new Error(
    `RAW import is disabled. ${RAW_SUPPORT_POLICY.supportLabel}. Maximum rejected file size checked before any future decoder work: ${formatBytes(
      RAW_SUPPORT_POLICY.maxRejectedFileBytes,
    )}.`,
  );
};

export const materializeRawCameraSupportFixture = (fixture: RawCameraSupportFixture) => {
  const diagnostics = createRawSupportDiagnostics();
  const capability = resolveFormatCapability({ name: fixture.fileName, type: fixture.mimeType ?? '' });

  return {
    id: fixture.id,
    resolvedFormatId: capability?.id ?? null,
    support: diagnostics.support,
    workflow: diagnostics.workflow,
    canImport: diagnostics.canImport,
    canExport: diagnostics.canExport,
    supportLabel: diagnostics.supportLabel,
    cameraIsClaimedSupported: false,
    cameraListRequiresDecoderAdr: /ADR/i.test(diagnostics.engineDecision),
    colorPipelineImplemented: false,
    whiteBalanceImplemented: false,
    largeFileRejectedBeforeDecode: fixture.fileSize <= diagnostics.maxRejectedFileBytes,
    licensingRequirementCount: diagnostics.licensingRequirements.length,
    futureSubsetCount: diagnostics.futureMinimumFeatureSubset.length,
    hasCameraMetadata: Boolean(fixture.cameraMake && fixture.cameraModel),
  };
};
