import {
  MAX_METADATA_IMPORT_BYTES,
  MAX_TIFF_IFD_ENTRIES,
  MAX_TIFF_PAGES,
  MAX_TIFF_TAG_VALUES,
  assertByteRange,
  assertFileSize,
  assertSafeDocumentDimensions,
  checkedAdd,
  checkedMultiply,
  readUint64AsSafeNumber,
} from './fileGuards.ts';
import { assertImportCapability } from './formatSupportPolicy.ts';
import type { OperationSignal } from './operation.ts';
import { IMPORT_EXPORT_RUNTIME_BUDGETS, createRuntimeGuard } from './runtimeGuards.ts';

export interface TiffPageSummary {
  index: number;
  width: number | null;
  height: number | null;
  bitDepth: number | null;
  samplesPerPixel: number;
  compression: number;
  compressionLabel: string;
  colorModeLabel: string;
}

export interface ImportedTiffAsset {
  name: string;
  width: number;
  height: number;
  bitDepth: number;
  samplesPerPixel: number;
  compression: number;
  compressionLabel: string;
  colorModeLabel: string;
  resolution: number | null;
  pages: number;
  byteOrder: 'II' | 'MM';
  bigTiff: boolean;
  pageSummaries: TiffPageSummary[];
}

const typeSizes: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  16: 8,
};

const compressionLabels: Record<number, string> = {
  1: 'Uncompressed',
  5: 'LZW',
  6: 'JPEG (old-style)',
  7: 'JPEG',
  8: 'Deflate',
  32773: 'PackBits',
};

const colorModeFromPhotometric = (photometric: number, samplesPerPixel: number) => {
  if (photometric === 2) {
    return samplesPerPixel >= 4 ? 'RGBA' : 'RGB';
  }

  if (photometric === 5) {
    return 'CMYK';
  }

  if (photometric === 6) {
    return 'YCbCr';
  }

  if (photometric === 8) {
    return 'Lab';
  }

  return 'Grayscale';
};

const toPageSummary = (summary: TiffIfdSummary, index: number): TiffPageSummary => ({
  index,
  width: summary.width,
  height: summary.height,
  bitDepth: summary.bitDepth,
  samplesPerPixel: summary.samplesPerPixel,
  compression: summary.compression,
  compressionLabel: compressionLabels[summary.compression] ?? `Compression ${summary.compression}`,
  colorModeLabel: colorModeFromPhotometric(summary.photometric, summary.samplesPerPixel),
});

const getUint16 = (view: DataView, offset: number, littleEndian: boolean) => view.getUint16(offset, littleEndian);
const getUint32 = (view: DataView, offset: number, littleEndian: boolean) => view.getUint32(offset, littleEndian);
const getUint64 = (view: DataView, offset: number, littleEndian: boolean) =>
  readUint64AsSafeNumber(view, offset, littleEndian, 'TIFF 64-bit offset');

const getValueOffset = (view: DataView, offset: number, littleEndian: boolean, bigTiff: boolean) =>
  bigTiff ? getUint64(view, offset, littleEndian) : getUint32(view, offset, littleEndian);

const getInlineValueSize = (bigTiff: boolean) => (bigTiff ? 8 : 4);

const readNumericValues = (
  view: DataView,
  littleEndian: boolean,
  type: number,
  count: number,
  rawOffset: number,
  bigTiff: boolean,
): number[] => {
  const typeSize = typeSizes[type];
  if (!typeSize) {
    return [];
  }

  if (!Number.isSafeInteger(count) || count < 0 || count > MAX_TIFF_TAG_VALUES) {
    return [];
  }

  const totalSize = checkedMultiply(typeSize, count, 'TIFF tag value');
  const inlineOffset = rawOffset;
  const dataOffset = totalSize <= getInlineValueSize(bigTiff)
    ? inlineOffset
    : getValueOffset(view, rawOffset, littleEndian, bigTiff);
  const values: number[] = [];

  for (let index = 0; index < count; index += 1) {
    const entryOffset = dataOffset + index * typeSize;
    if (entryOffset + typeSize > view.byteLength) {
      break;
    }

    switch (type) {
      case 1:
      case 2:
        values.push(view.getUint8(entryOffset));
        break;
      case 3:
        values.push(getUint16(view, entryOffset, littleEndian));
        break;
      case 4:
        values.push(getUint32(view, entryOffset, littleEndian));
        break;
      case 5: {
        const numerator = getUint32(view, entryOffset, littleEndian);
        const denominator = getUint32(view, entryOffset + 4, littleEndian) || 1;
        values.push(numerator / denominator);
        break;
      }
      case 16:
        values.push(getUint64(view, entryOffset, littleEndian));
        break;
      default:
        return values;
    }
  }

  return values;
};

interface TiffIfdSummary {
  width: number | null;
  height: number | null;
  bitDepth: number | null;
  samplesPerPixel: number;
  compression: number;
  photometric: number;
  resolutionX: number | null;
  resolutionY: number | null;
  resolutionUnit: number | null;
  nextOffset: number;
}

const readIfdSummary = (
  view: DataView,
  littleEndian: boolean,
  ifdOffset: number,
  bigTiff: boolean,
  checkpoint: (phase: string, estimatedBytes?: number) => void = () => undefined,
): TiffIfdSummary => {
  assertByteRange(view, ifdOffset, bigTiff ? 8 : 2, 'TIFF IFD entry count');
  const entryCount = bigTiff ? getUint64(view, ifdOffset, littleEndian) : getUint16(view, ifdOffset, littleEndian);
  if (entryCount > MAX_TIFF_IFD_ENTRIES) {
    throw new Error(`TIFF IFD has too many entries (${entryCount}; max ${MAX_TIFF_IFD_ENTRIES})`);
  }

  const entrySize = bigTiff ? 20 : 12;
  const entryStart = ifdOffset + (bigTiff ? 8 : 2);

  let width: number | null = null;
  let height: number | null = null;
  let bitDepth: number | null = null;
  let samplesPerPixel = 1;
  let compression = 1;
  let photometric = 1;
  let resolutionX: number | null = null;
  let resolutionY: number | null = null;
  let resolutionUnit: number | null = null;

  for (let index = 0; index < entryCount; index += 1) {
    checkpoint('TIFF IFD traversal', view.byteLength);
    const offset = checkedAdd(entryStart, checkedMultiply(index, entrySize, 'TIFF IFD entry'), 'TIFF IFD entry');
    if (checkedAdd(offset, entrySize, 'TIFF IFD entry') > view.byteLength) {
      break;
    }

    const tag = getUint16(view, offset, littleEndian);
    const type = getUint16(view, offset + 2, littleEndian);
    const count = bigTiff ? getUint64(view, offset + 4, littleEndian) : getUint32(view, offset + 4, littleEndian);
    const valueOffset = offset + (bigTiff ? 12 : 8);
    const values = readNumericValues(view, littleEndian, type, count, valueOffset, bigTiff);
    if (values.length === 0) {
      continue;
    }

    switch (tag) {
      case 256:
        width = values[0] ?? width;
        break;
      case 257:
        height = values[0] ?? height;
        break;
      case 258:
        bitDepth = values.reduce((maxValue, value) => (value > maxValue ? value : maxValue), values[0] ?? bitDepth ?? 8);
        break;
      case 259:
        compression = values[0] ?? compression;
        break;
      case 262:
        photometric = values[0] ?? photometric;
        break;
      case 277:
        samplesPerPixel = values[0] ?? samplesPerPixel;
        break;
      case 282:
        resolutionX = values[0] ?? resolutionX;
        break;
      case 283:
        resolutionY = values[0] ?? resolutionY;
        break;
      case 296:
        resolutionUnit = values[0] ?? resolutionUnit;
        break;
      default:
        break;
    }
  }

  const nextOffsetPosition = checkedAdd(
    entryStart,
    checkedMultiply(entryCount, entrySize, 'TIFF IFD entries'),
    'TIFF next IFD offset',
  );
  const nextOffset = checkedAdd(nextOffsetPosition, bigTiff ? 8 : 4, 'TIFF next IFD offset') <= view.byteLength
    ? getValueOffset(view, nextOffsetPosition, littleEndian, bigTiff)
    : 0;

  return {
    width,
    height,
    bitDepth,
    samplesPerPixel,
    compression,
    photometric,
    resolutionX,
    resolutionY,
    resolutionUnit,
    nextOffset,
  };
};

export const readTiffFile = async (
  file: File,
  options: { signal?: OperationSignal } = {},
): Promise<ImportedTiffAsset> => {
  const guard = createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.tiffMetadata);
  options.signal?.report('Checking TIFF size', 0.05);
  options.signal?.throwIfCancelled();
  assertImportCapability(file, 'metadata-shell', ['tiff']);
  assertFileSize(file, MAX_METADATA_IMPORT_BYTES, 'TIFF metadata import');
  guard.checkpoint('file-size guard', file.size);
  options.signal?.report('Reading TIFF bytes', 0.25);
  const buffer = await file.arrayBuffer();
  options.signal?.throwIfCancelled();
  guard.checkpoint('byte read', buffer.byteLength);
  options.signal?.report('Parsing TIFF metadata', 0.55);
  if (buffer.byteLength < 8) {
    throw new Error('TIFF file is too small to contain a valid header');
  }

  const view = new DataView(buffer);
  assertByteRange(view, 0, 8, 'TIFF header');
  const byteOrder = String.fromCharCode(view.getUint8(0), view.getUint8(1)) as 'II' | 'MM';
  if (byteOrder !== 'II' && byteOrder !== 'MM') {
    throw new Error('Unsupported TIFF byte order');
  }

  const littleEndian = byteOrder === 'II';
  const marker = getUint16(view, 2, littleEndian);
  const bigTiff = marker === 43;
  if (marker !== 42 && marker !== 43) {
    throw new Error('Unsupported TIFF header marker');
  }

  const firstIfdOffset = bigTiff
    ? getUint64(view, 8, littleEndian)
    : getUint32(view, 4, littleEndian);
  if (!firstIfdOffset || firstIfdOffset >= view.byteLength) {
    throw new Error('TIFF header reported an invalid first IFD offset');
  }

  const firstSummary = readIfdSummary(view, littleEndian, firstIfdOffset, bigTiff, guard.checkpoint);
  if (!firstSummary.width || !firstSummary.height) {
    throw new Error('Unable to read TIFF dimensions from the first IFD');
  }
  assertSafeDocumentDimensions(firstSummary.width, firstSummary.height, 'TIFF metadata shell');

  let pages = 1;
  const pageSummaries = [toPageSummary(firstSummary, 1)];
  let nextOffset = firstSummary.nextOffset;
  const seenOffsets = new Set<number>([firstIfdOffset]);
  while (nextOffset && !seenOffsets.has(nextOffset) && nextOffset < view.byteLength && pages < MAX_TIFF_PAGES) {
    guard.checkpoint('TIFF page traversal', buffer.byteLength);
    seenOffsets.add(nextOffset);
    const summary = readIfdSummary(view, littleEndian, nextOffset, bigTiff, guard.checkpoint);
    nextOffset = summary.nextOffset;
    pages += 1;
    pageSummaries.push(toPageSummary(summary, pages));
  }

  const dpiMultiplier =
    firstSummary.resolutionUnit === 3
      ? 2.54
      : 1;
  const resolvedResolution =
    firstSummary.resolutionX && firstSummary.resolutionY
      ? Math.round(((firstSummary.resolutionX + firstSummary.resolutionY) / 2) * dpiMultiplier)
      : firstSummary.resolutionX
        ? Math.round(firstSummary.resolutionX * dpiMultiplier)
        : null;
  options.signal?.report('TIFF metadata ready', 1);
  guard.checkpoint('metadata parsed', buffer.byteLength);

  return {
    name: file.name,
    width: firstSummary.width,
    height: firstSummary.height,
    bitDepth: firstSummary.bitDepth ?? 8,
    samplesPerPixel: firstSummary.samplesPerPixel,
    compression: firstSummary.compression,
    compressionLabel: compressionLabels[firstSummary.compression] ?? `Compression ${firstSummary.compression}`,
    colorModeLabel: colorModeFromPhotometric(firstSummary.photometric, firstSummary.samplesPerPixel),
    resolution: resolvedResolution,
    pages,
    byteOrder,
    bigTiff,
    pageSummaries,
  };
};
