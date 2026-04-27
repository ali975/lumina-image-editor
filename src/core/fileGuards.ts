export const MAX_DOCUMENT_DIMENSION = 32768;
export const MAX_DOCUMENT_PIXELS = 120_000_000;
export const MAX_RASTER_IMPORT_BYTES = 256 * 1024 * 1024;
export const MAX_METADATA_IMPORT_BYTES = 512 * 1024 * 1024;
export const MAX_PROJECT_FILE_BYTES = 256 * 1024 * 1024;
export const MAX_TIFF_IFD_ENTRIES = 4096;
export const MAX_TIFF_TAG_VALUES = 64;
export const MAX_TIFF_PAGES = 64;

export class FileGuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileGuardError';
  }
}

export const checkedAdd = (left: number, right: number, label: string) => {
  const value = left + right;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new FileGuardError(`${label} offset is outside the safe integer range`);
  }

  return value;
};

export const checkedMultiply = (left: number, right: number, label: string) => {
  const value = left * right;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new FileGuardError(`${label} size is outside the safe integer range`);
  }

  return value;
};

export const assertByteRange = (view: DataView, offset: number, byteLength: number, label: string) => {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(byteLength) || offset < 0 || byteLength < 0) {
    throw new FileGuardError(`${label} range is not a safe byte range`);
  }

  const end = checkedAdd(offset, byteLength, label);
  if (end > view.byteLength) {
    throw new FileGuardError(`${label} exceeds file length`);
  }
};

export const assertFileSize = (file: File, maxBytes: number, label: string) => {
  if (file.size > maxBytes) {
    throw new FileGuardError(
      `${label} is too large to open safely (${formatBytes(file.size)}; limit ${formatBytes(maxBytes)}).`,
    );
  }
};

export const assertSafeDocumentDimensions = (width: number, height: number, label: string) => {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 1 ||
    height < 1 ||
    Math.floor(width) !== width ||
    Math.floor(height) !== height
  ) {
    throw new FileGuardError(`${label} has invalid dimensions (${width}x${height}).`);
  }

  if (width > MAX_DOCUMENT_DIMENSION || height > MAX_DOCUMENT_DIMENSION) {
    throw new FileGuardError(
      `${label} exceeds the safe document dimension limit (${width}x${height}; max ${MAX_DOCUMENT_DIMENSION}px per side).`,
    );
  }

  const pixels = checkedMultiply(width, height, label);
  if (pixels > MAX_DOCUMENT_PIXELS) {
    throw new FileGuardError(
      `${label} exceeds the safe pixel limit (${width}x${height}; max ${MAX_DOCUMENT_PIXELS.toLocaleString()} pixels).`,
    );
  }
};

export const readUint64AsSafeNumber = (
  view: DataView,
  offset: number,
  littleEndian: boolean,
  label: string,
) => {
  assertByteRange(view, offset, 8, label);
  const value = view.getBigUint64(offset, littleEndian);
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new FileGuardError(`${label} is too large to represent safely`);
  }

  return Number(value);
};

export const formatBytes = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
