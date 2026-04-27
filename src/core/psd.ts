import {
  MAX_METADATA_IMPORT_BYTES,
  assertByteRange,
  assertFileSize,
  assertSafeDocumentDimensions,
  checkedAdd,
  readUint64AsSafeNumber,
} from './fileGuards.ts';
import { createPsdSmartFilterMetadataExpectation } from './filterEffectsPolicy.ts';
import { assertImportCapability } from './formatSupportPolicy.ts';
import type { OperationSignal } from './operation.ts';
import { IMPORT_EXPORT_RUNTIME_BUDGETS, createRuntimeGuard } from './runtimeGuards.ts';

export interface ImportedPsdAsset {
  name: string;
  formatLabel: 'PSD' | 'PSB';
  version: 1 | 2;
  width: number;
  height: number;
  channels: number;
  depth: number;
  colorMode: number;
  colorModeLabel: string;
  resolution: number | null;
  hasLayerAndMaskData: boolean;
  layerCountEstimate: number | null;
  mergedAlphaChannel: boolean;
  sectionByteLengths: {
    colorModeData: number;
    imageResources: number;
    layerAndMask: number;
  };
  smartFilterMetadataExpectation: ReturnType<typeof createPsdSmartFilterMetadataExpectation>;
  unsupportedFeatureSummary: string[];
}

const colorModeMap: Record<number, string> = {
  0: 'Bitmap',
  1: 'Grayscale',
  2: 'Indexed',
  3: 'RGB',
  4: 'CMYK',
  7: 'Multichannel',
  8: 'Duotone',
  9: 'Lab',
};

export const readPsdFile = async (
  file: File,
  options: { signal?: OperationSignal } = {},
): Promise<ImportedPsdAsset> => {
  const guard = createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.psdMetadata);
  options.signal?.report('Checking PSD size', 0.05);
  options.signal?.throwIfCancelled();
  assertImportCapability(file, 'metadata-shell', ['psd', 'psb']);
  assertFileSize(file, MAX_METADATA_IMPORT_BYTES, 'PSD metadata import');
  guard.checkpoint('file-size guard', file.size);
  options.signal?.report('Reading PSD bytes', 0.25);
  const buffer = await file.arrayBuffer();
  options.signal?.throwIfCancelled();
  guard.checkpoint('byte read', buffer.byteLength);
  options.signal?.report('Parsing PSD metadata', 0.55);
  if (buffer.byteLength < 30) {
    throw new Error('PSD file is too small to contain a valid header');
  }

  const view = new DataView(buffer);
  assertByteRange(view, 0, 30, 'PSD header');
  const signature = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  if (signature !== '8BPS') {
    throw new Error('Unsupported PSD signature');
  }

  const version = view.getUint16(4, false);
  if (version !== 1 && version !== 2) {
    throw new Error(`Unsupported PSD version: ${version}`);
  }
  const psdVersion = version as 1 | 2;

  const channels = view.getUint16(12, false);
  const height = view.getUint32(14, false);
  const width = view.getUint32(18, false);
  const depth = view.getUint16(22, false);
  const colorMode = view.getUint16(24, false);

  assertSafeDocumentDimensions(width, height, 'PSD metadata shell');

  const colorModeDataLength = view.getUint32(26, false);
  let cursor = checkedAdd(30, colorModeDataLength, 'PSD color mode block');
  assertByteRange(view, cursor, 4, 'PSD image resources length');

  const imageResourcesLength = view.getUint32(cursor, false);
  cursor += 4;
  const imageResourcesEnd = checkedAdd(cursor, imageResourcesLength, 'PSD image resources block');
  assertByteRange(view, cursor, imageResourcesLength, 'PSD image resources block');

  let resolution: number | null = null;
  while (cursor + 12 <= imageResourcesEnd) {
    guard.checkpoint('image resource traversal', buffer.byteLength);
    const resourceSignature = String.fromCharCode(
      view.getUint8(cursor),
      view.getUint8(cursor + 1),
      view.getUint8(cursor + 2),
      view.getUint8(cursor + 3),
    );
    cursor += 4;
    if (resourceSignature !== '8BIM') {
      break;
    }

    const resourceId = view.getUint16(cursor, false);
    cursor += 2;
    const nameLength = view.getUint8(cursor);
    cursor += 1;
    cursor = checkedAdd(cursor, nameLength, 'PSD image resource name');
    if ((1 + nameLength) % 2 !== 0) {
      cursor = checkedAdd(cursor, 1, 'PSD image resource name padding');
    }
    if (cursor > imageResourcesEnd) {
      throw new Error('PSD image resource name exceeds image resources block');
    }

    if (checkedAdd(cursor, 4, 'PSD image resource size') > imageResourcesEnd) {
      break;
    }

    const resourceSize = view.getUint32(cursor, false);
    cursor += 4;
    const resourceDataOffset = cursor;
    const paddedResourceSize = resourceSize + (resourceSize % 2);
    cursor = checkedAdd(cursor, paddedResourceSize, 'PSD image resource data');
    if (cursor > imageResourcesEnd) {
      throw new Error('PSD image resource data exceeds image resources block');
    }

    if (resourceId === 1005 && resourceDataOffset + 16 <= imageResourcesEnd) {
      const horizontalResolution = view.getUint32(resourceDataOffset, false) / 65536;
      const verticalResolution = view.getUint32(resourceDataOffset + 8, false) / 65536;
      resolution = Math.round((horizontalResolution + verticalResolution) / 2);
    }
  }

  const layerInfoLengthSize = psdVersion === 2 ? 8 : 4;
  assertByteRange(view, imageResourcesEnd, layerInfoLengthSize, 'PSD layer and mask length');

  const layerAndMaskLength = psdVersion === 2
    ? readUint64AsSafeNumber(view, imageResourcesEnd, false, 'PSD layer and mask length')
    : view.getUint32(imageResourcesEnd, false);
  const hasLayerAndMaskData = layerAndMaskLength > 0;
  const layerAndMaskStart = checkedAdd(imageResourcesEnd, layerInfoLengthSize, 'PSD layer and mask block');
  assertByteRange(view, layerAndMaskStart, layerAndMaskLength, 'PSD layer and mask block');

  let layerCountEstimate: number | null = null;
  let mergedAlphaChannel = false;
  if (hasLayerAndMaskData && layerAndMaskLength >= layerInfoLengthSize + 2) {
    const layerInfoLength = psdVersion === 2
      ? readUint64AsSafeNumber(view, layerAndMaskStart, false, 'PSD layer info length')
      : view.getUint32(layerAndMaskStart, false);
    const layerInfoStart = checkedAdd(layerAndMaskStart, layerInfoLengthSize, 'PSD layer info block');
    const layerInfoEnd = checkedAdd(layerInfoStart, layerInfoLength, 'PSD layer info block');
    const layerAndMaskEnd = checkedAdd(layerAndMaskStart, layerAndMaskLength, 'PSD layer and mask block');
    if (layerInfoLength >= 2 && layerInfoEnd <= layerAndMaskEnd) {
      const rawLayerCount = view.getInt16(layerInfoStart, false);
      layerCountEstimate = Math.abs(rawLayerCount);
      mergedAlphaChannel = rawLayerCount < 0;
    }
  }

  guard.checkpoint('metadata parsed', buffer.byteLength);
  options.signal?.report('PSD metadata ready', 1);
  const smartFilterMetadataExpectation = createPsdSmartFilterMetadataExpectation({
    hasLayerAndMaskData,
    layerCountEstimate,
  });

  return {
    name: file.name,
    formatLabel: psdVersion === 2 ? 'PSB' : 'PSD',
    version: psdVersion,
    width,
    height,
    channels,
    depth,
    colorMode,
    colorModeLabel: colorModeMap[colorMode] ?? `Mode ${colorMode}`,
    resolution,
    hasLayerAndMaskData,
    layerCountEstimate,
    mergedAlphaChannel,
    sectionByteLengths: {
      colorModeData: colorModeDataLength,
      imageResources: imageResourcesLength,
      layerAndMask: layerAndMaskLength,
    },
    smartFilterMetadataExpectation,
    unsupportedFeatureSummary: [
      'Pixels are not decoded from native PSD/PSB image data yet.',
      'Layer records, masks and effects are reported as metadata only.',
      ...smartFilterMetadataExpectation.diagnostics,
      psdVersion === 2 ? 'Large PSB offsets are bounded by safe 64-bit guards before inspection.' : 'PSD offsets are bounded before inspection.',
    ],
  };
};
