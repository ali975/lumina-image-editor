export type FormatSupportLevel = 'full' | 'limited' | 'metadata-only' | 'unsupported';
export type FormatWorkflow = 'project' | 'raster' | 'metadata-shell' | 'unsupported';
export type FormatId =
  | 'lumina'
  | 'psdlite'
  | 'png'
  | 'jpeg'
  | 'webp'
  | 'avif'
  | 'gif'
  | 'bmp'
  | 'svg'
  | 'psd'
  | 'psb'
  | 'tiff'
  | 'xcf'
  | 'raw';

export interface FormatCapability {
  id: FormatId;
  label: string;
  extensions: string[];
  mimeTypes: string[];
  support: FormatSupportLevel;
  workflow: FormatWorkflow;
  canImport: boolean;
  canExport: boolean;
  exportFormat?: 'png' | 'jpeg' | 'webp' | 'avif' | 'svg' | 'lumina' | 'psdlite';
  visibleLabel: string;
  userMessage: string;
}

export const FORMAT_SUPPORT_MATRIX = [
  {
    id: 'lumina',
    label: 'Lumina Session Snapshot',
    extensions: ['lumina'],
    mimeTypes: ['application/json'],
    support: 'full',
    workflow: 'project',
    canImport: true,
    canExport: true,
    exportFormat: 'lumina',
    visibleLabel: 'Full editable session snapshot',
    userMessage: '.lumina stores the editable Lumina session snapshot.',
  },
  {
    id: 'psdlite',
    label: 'PSD-lite JSON Snapshot',
    extensions: ['psdlite'],
    mimeTypes: ['application/json'],
    support: 'limited',
    workflow: 'project',
    canImport: true,
    canExport: true,
    exportFormat: 'psdlite',
    visibleLabel: 'Limited JSON snapshot',
    userMessage: '.psdlite is a Lumina JSON snapshot, not a native Adobe PSD roundtrip.',
  },
  {
    id: 'png',
    label: 'PNG',
    extensions: ['png'],
    mimeTypes: ['image/png'],
    support: 'full',
    workflow: 'raster',
    canImport: true,
    canExport: true,
    exportFormat: 'png',
    visibleLabel: 'Full flattened raster import/export',
    userMessage: 'PNG imports and exports as flattened raster pixels with alpha.',
  },
  {
    id: 'jpeg',
    label: 'JPEG',
    extensions: ['jpg', 'jpeg'],
    mimeTypes: ['image/jpeg'],
    support: 'full',
    workflow: 'raster',
    canImport: true,
    canExport: true,
    exportFormat: 'jpeg',
    visibleLabel: 'Full flattened raster import/export',
    userMessage: 'JPEG imports as raster pixels and exports flattened against a white background.',
  },
  {
    id: 'webp',
    label: 'WebP',
    extensions: ['webp'],
    mimeTypes: ['image/webp'],
    support: 'full',
    workflow: 'raster',
    canImport: true,
    canExport: true,
    exportFormat: 'webp',
    visibleLabel: 'Full flattened raster import/export',
    userMessage: 'WebP imports and exports through the browser image codec path; animation is flattened and not preserved.',
  },
  {
    id: 'avif',
    label: 'AVIF',
    extensions: ['avif'],
    mimeTypes: ['image/avif'],
    support: 'limited',
    workflow: 'raster',
    canImport: true,
    canExport: true,
    exportFormat: 'avif',
    visibleLabel: 'Limited browser-codec raster import/export',
    userMessage: 'AVIF availability depends on the runtime browser codec support.',
  },
  {
    id: 'gif',
    label: 'GIF',
    extensions: ['gif'],
    mimeTypes: ['image/gif'],
    support: 'limited',
    workflow: 'raster',
    canImport: true,
    canExport: false,
    visibleLabel: 'Limited first-frame raster import',
    userMessage: 'GIF opens through the browser image path; animation is not preserved.',
  },
  {
    id: 'bmp',
    label: 'BMP',
    extensions: ['bmp'],
    mimeTypes: ['image/bmp'],
    support: 'limited',
    workflow: 'raster',
    canImport: true,
    canExport: false,
    visibleLabel: 'Limited raster import',
    userMessage: 'BMP opens through the browser image path and exports should use PNG/JPEG/WebP/AVIF.',
  },
  {
    id: 'svg',
    label: 'SVG',
    extensions: ['svg'],
    mimeTypes: ['image/svg+xml'],
    support: 'limited',
    workflow: 'raster',
    canImport: true,
    canExport: true,
    exportFormat: 'svg',
    visibleLabel: 'Limited raster import / flattened SVG wrapper export',
    userMessage: 'SVG import is treated as raster image input; SVG export embeds a flattened PNG composite.',
  },
  {
    id: 'psd',
    label: 'Adobe PSD',
    extensions: ['psd'],
    mimeTypes: ['image/vnd.adobe.photoshop', 'application/octet-stream'],
    support: 'metadata-only',
    workflow: 'metadata-shell',
    canImport: true,
    canExport: false,
    visibleLabel: 'Metadata-only shell import',
    userMessage: 'PSD support reads metadata only; original pixels, layers and effects are not imported.',
  },
  {
    id: 'psb',
    label: 'Adobe PSB',
    extensions: ['psb'],
    mimeTypes: ['image/vnd.adobe.photoshop', 'application/octet-stream'],
    support: 'metadata-only',
    workflow: 'metadata-shell',
    canImport: true,
    canExport: false,
    visibleLabel: 'Metadata-only shell import',
    userMessage: 'PSB support reads metadata only; large document pixels and layers are not imported.',
  },
  {
    id: 'tiff',
    label: 'TIFF',
    extensions: ['tif', 'tiff'],
    mimeTypes: ['image/tiff'],
    support: 'metadata-only',
    workflow: 'metadata-shell',
    canImport: true,
    canExport: false,
    visibleLabel: 'Metadata-only shell import',
    userMessage: 'TIFF support reads metadata only; pages and raster pixels are not decoded into layers yet.',
  },
  {
    id: 'xcf',
    label: 'GIMP XCF',
    extensions: ['xcf'],
    mimeTypes: ['application/x-xcf'],
    support: 'unsupported',
    workflow: 'unsupported',
    canImport: false,
    canExport: false,
    visibleLabel: 'Unsupported',
    userMessage:
      'XCF is not supported in this alpha. Export a flattened PNG/WebP from GIMP or keep the source .xcf in GIMP until native XCF work is explicitly implemented.',
  },
  {
    id: 'raw',
    label: 'Camera RAW',
    extensions: ['raw', 'dng', 'cr2', 'nef', 'arw'],
    mimeTypes: ['image/x-adobe-dng'],
    support: 'unsupported',
    workflow: 'unsupported',
    canImport: false,
    canExport: false,
    visibleLabel: 'Unsupported',
    userMessage:
      'Camera RAW formats are not supported in this alpha. Native RAW development is blocked until a licensed demosaicing pipeline, color profile handling and large-file performance guard are implemented.',
  },
] as const satisfies readonly FormatCapability[];

const matrixById = new Map<string, FormatCapability>(FORMAT_SUPPORT_MATRIX.map((entry) => [entry.id, entry]));

const normalizeExtension = (filename: string) => {
  const extension = filename.toLowerCase().split('.').at(-1) ?? '';
  return extension.replace(/[^a-z0-9]/g, '');
};

const normalizeMimeType = (mimeType?: string) => (mimeType ?? '').toLowerCase();

export const getFormatCapability = (id: string) => matrixById.get(id) ?? null;

export const resolveFormatCapability = (input: { name?: string; type?: string }) => {
  const extension = input.name ? normalizeExtension(input.name) : '';
  const mimeType = normalizeMimeType(input.type);
  return (
    FORMAT_SUPPORT_MATRIX.find((entry) => extension && (entry.extensions as readonly string[]).includes(extension)) ??
    FORMAT_SUPPORT_MATRIX.find((entry) => mimeType && (entry.mimeTypes as readonly string[]).includes(mimeType)) ??
    null
  );
};

export const formatUnsupportedMessage = (input: { name?: string; type?: string }, operation: 'import' | 'export') => {
  const capability = resolveFormatCapability(input);
  const label = capability?.label ?? input.name ?? input.type ?? 'Selected file';
  const detail = capability?.userMessage ?? 'This format is not supported in this alpha.';
  return `${label} ${operation} is not available. ${detail}`;
};

export const assertImportCapability = (
  file: File,
  expectedWorkflow?: FormatWorkflow,
  expectedIds?: readonly FormatId[],
) => {
  const capability = resolveFormatCapability(file);
  if (!capability || !capability.canImport) {
    throw new Error(formatUnsupportedMessage(file, 'import'));
  }

  if (expectedWorkflow && capability.workflow !== expectedWorkflow) {
    throw new Error(`${capability.label} must be opened through ${capability.visibleLabel}. ${capability.userMessage}`);
  }

  if (expectedIds && !expectedIds.includes(capability.id as FormatId)) {
    throw new Error(`${capability.label} cannot be opened by this importer. ${capability.userMessage}`);
  }

  return capability;
};

export const assertExportCapability = (format: string) => {
  const capability = FORMAT_SUPPORT_MATRIX.find(
    (entry) => 'exportFormat' in entry && entry.exportFormat === format && entry.canExport,
  );
  if (!capability) {
    throw new Error(formatUnsupportedMessage({ name: `.${format}` }, 'export'));
  }

  return capability;
};

export const buildAcceptString = (workflow: FormatWorkflow | 'project' | 'exportable-raster') => {
  const capabilities = FORMAT_SUPPORT_MATRIX.filter((entry) => {
    if (workflow === 'exportable-raster') {
      return entry.workflow === 'raster' && entry.canExport;
    }

    return entry.workflow === workflow && entry.canImport;
  });
  return capabilities
    .flatMap((entry) => [
      ...entry.extensions.map((extension) => `.${extension}`),
      ...entry.mimeTypes.filter((mimeType) => mimeType !== 'application/octet-stream'),
    ])
    .join(',');
};

export const buildAcceptStringForIds = (ids: readonly FormatId[]) => {
  const idSet = new Set(ids);
  return FORMAT_SUPPORT_MATRIX.filter((entry) => idSet.has(entry.id as FormatId) && entry.canImport)
    .flatMap((entry) => [
      ...entry.extensions.map((extension) => `.${extension}`),
      ...entry.mimeTypes.filter((mimeType) => mimeType !== 'application/octet-stream'),
    ])
    .join(',');
};

export const FULL_RASTER_IMPORT_ACCEPT = buildAcceptString('raster');
export const PROJECT_IMPORT_ACCEPT = buildAcceptString('project');
export const METADATA_SHELL_IMPORT_ACCEPT = buildAcceptString('metadata-shell');
export const LUMINA_PROJECT_IMPORT_ACCEPT = buildAcceptStringForIds(['lumina']);
export const PSDLITE_IMPORT_ACCEPT = buildAcceptStringForIds(['psdlite']);
export const PSD_METADATA_IMPORT_ACCEPT = buildAcceptStringForIds(['psd', 'psb']);
export const TIFF_METADATA_IMPORT_ACCEPT = buildAcceptStringForIds(['tiff']);

export const formatSupportSummary = () =>
  FORMAT_SUPPORT_MATRIX.map((entry) => `${entry.label}: ${entry.visibleLabel}`).join(' | ');

export const RASTER_METADATA_POLICY = {
  workingPixels: 'browser-decoded-rgba-srgb-assumed',
  import: {
    originalExifCopied: false,
    originalXmpCopied: false,
    originalIccProfilePreserved: false,
    note: 'Raster import produces editable RGBA pixels; source EXIF/XMP/ICC metadata is not attached to the document model.',
  },
  export: {
    copiesSourceMetadata: false,
    stripsExifXmp: true,
    embedsIccProfile: false,
    note: 'Canvas export writes a new flattened image and never copies source EXIF/XMP/location metadata.',
  },
  animation: {
    gifImport: 'flattened-browser-raster-frame',
    webpImport: 'flattened-browser-raster-frame',
    animatedExport: false,
  },
} as const;

export const formatMetadataPolicySummary = () =>
  `Raster pixels: ${RASTER_METADATA_POLICY.workingPixels}; source EXIF/XMP/ICC is not preserved; GIF/WebP animation is flattened.`;
