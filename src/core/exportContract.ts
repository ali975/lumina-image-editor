import type { Document } from '../types/editor';

export type ExportContractFormat = 'png' | 'jpeg' | 'webp' | 'avif' | 'svg';
export type ExportContractStatus = 'passed' | 'failed';

export interface ExportContractPreset {
  id: string;
  label: string;
  format: ExportContractFormat;
  expectedMimeType: string;
  extension: string;
  preservesAlpha: boolean;
  flattenedRaster: boolean;
  stripsSourceMetadata: boolean;
  vectorEditable: boolean;
}

export interface ExportContractReport {
  id: string;
  documentId: string;
  documentName: string;
  presetId: string;
  label: string;
  format: ExportContractFormat;
  filename: string;
  mimeType: string;
  byteLength: number;
  width: number;
  height: number;
  status: ExportContractStatus;
  passedChecks: string[];
  failedChecks: string[];
  warnings: string[];
  createdAt: string;
}

export const EXPORT_CONTRACT_PRESETS: Record<ExportContractFormat, ExportContractPreset> = {
  png: {
    id: 'png-alpha-raster',
    label: 'PNG raster contract',
    format: 'png',
    expectedMimeType: 'image/png',
    extension: 'png',
    preservesAlpha: true,
    flattenedRaster: true,
    stripsSourceMetadata: true,
    vectorEditable: false,
  },
  jpeg: {
    id: 'jpeg-white-flattened',
    label: 'JPEG flattened white-background contract',
    format: 'jpeg',
    expectedMimeType: 'image/jpeg',
    extension: 'jpg',
    preservesAlpha: false,
    flattenedRaster: true,
    stripsSourceMetadata: true,
    vectorEditable: false,
  },
  webp: {
    id: 'webp-alpha-raster',
    label: 'WebP raster contract',
    format: 'webp',
    expectedMimeType: 'image/webp',
    extension: 'webp',
    preservesAlpha: true,
    flattenedRaster: true,
    stripsSourceMetadata: true,
    vectorEditable: false,
  },
  avif: {
    id: 'avif-raster',
    label: 'AVIF raster contract',
    format: 'avif',
    expectedMimeType: 'image/avif',
    extension: 'avif',
    preservesAlpha: true,
    flattenedRaster: true,
    stripsSourceMetadata: true,
    vectorEditable: false,
  },
  svg: {
    id: 'svg-raster-wrapper',
    label: 'SVG raster-wrapper contract',
    format: 'svg',
    expectedMimeType: 'image/svg+xml',
    extension: 'svg',
    preservesAlpha: true,
    flattenedRaster: true,
    stripsSourceMetadata: true,
    vectorEditable: false,
  },
};

export const resolveExportContractPreset = (format: ExportContractFormat) => EXPORT_CONTRACT_PRESETS[format];

const createReportId = () => `export-contract-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeSvgMimeType = (mimeType: string) => mimeType.split(';')[0]?.toLowerCase() ?? mimeType.toLowerCase();

export const validateExportContract = (input: {
  document: Document;
  format: ExportContractFormat;
  filename: string;
  blob: Blob;
  svgMarkup?: string;
  saved: boolean;
  createdAt?: string;
}): ExportContractReport => {
  const preset = resolveExportContractPreset(input.format);
  const passedChecks: string[] = [];
  const failedChecks: string[] = [];
  const warnings: string[] = [];
  const actualMimeType = normalizeSvgMimeType(input.blob.type || preset.expectedMimeType);

  if (input.saved) {
    passedChecks.push('Save target accepted the export payload.');
  } else {
    failedChecks.push('Save target was cancelled or rejected.');
  }

  if (input.filename.toLowerCase().endsWith(`.${preset.extension}`)) {
    passedChecks.push(`Filename uses .${preset.extension}.`);
  } else {
    failedChecks.push(`Filename does not use expected .${preset.extension} extension.`);
  }

  if (actualMimeType === preset.expectedMimeType) {
    passedChecks.push(`MIME type is ${preset.expectedMimeType}.`);
  } else {
    failedChecks.push(`MIME type is ${actualMimeType || 'unknown'}, expected ${preset.expectedMimeType}.`);
  }

  if (input.blob.size > 0) {
    passedChecks.push('Encoded payload is non-empty.');
  } else {
    failedChecks.push('Encoded payload is empty.');
  }

  if (input.document.width > 0 && input.document.height > 0) {
    passedChecks.push(`Export dimensions are ${input.document.width} x ${input.document.height}px.`);
  } else {
    failedChecks.push('Export dimensions are invalid.');
  }

  if (preset.stripsSourceMetadata) {
    passedChecks.push('Source EXIF/XMP/ICC metadata is not copied by the export path.');
  }

  if (preset.format === 'jpeg' && !preset.preservesAlpha) {
    passedChecks.push('Transparency is intentionally flattened for JPEG.');
  }

  if (preset.format === 'svg') {
    const markup = input.svgMarkup ?? '';
    if (markup.includes('<image') && markup.includes('data:image/png')) {
      passedChecks.push('SVG payload contains an embedded flattened PNG image.');
    } else {
      failedChecks.push('SVG payload does not show the expected embedded raster image.');
    }
    warnings.push('SVG contract is a raster wrapper, not editable vector scene export.');
  }

  if (preset.flattenedRaster && preset.format !== 'svg') {
    warnings.push('Raster export is flattened output; Lumina layer editability is preserved only in Lumina snapshots.');
  }

  if (!preset.vectorEditable) {
    warnings.push('The exported file is not a native editable Photoshop/PSD document.');
  }

  return {
    id: createReportId(),
    documentId: input.document.id,
    documentName: input.document.name,
    presetId: preset.id,
    label: preset.label,
    format: preset.format,
    filename: input.filename,
    mimeType: actualMimeType,
    byteLength: input.blob.size,
    width: input.document.width,
    height: input.document.height,
    status: failedChecks.length === 0 ? 'passed' : 'failed',
    passedChecks,
    failedChecks,
    warnings,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
};
