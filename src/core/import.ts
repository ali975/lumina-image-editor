import {
  MAX_RASTER_IMPORT_BYTES,
  assertFileSize,
  assertSafeDocumentDimensions,
} from './fileGuards.ts';
import { createColorManagementDiagnostics, createDefaultColorManagementState } from './colorManagement.ts';
import { assertImportCapability } from './formatSupportPolicy.ts';
import type { OperationSignal } from './operation.ts';
import { IMPORT_EXPORT_RUNTIME_BUDGETS, createRuntimeGuard, estimateRgbaBytes } from './runtimeGuards.ts';

export interface ImportedImageAsset {
  name: string;
  width: number;
  height: number;
  dataUrl: string;
  colorDiagnostics: ReturnType<typeof createColorManagementDiagnostics>;
}

export const readImageFile = async (
  file: File,
  options: { signal?: OperationSignal } = {},
): Promise<ImportedImageAsset> => {
  const guard = createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.rasterImport);
  const colorDiagnostics = createColorManagementDiagnostics(createDefaultColorManagementState());
  options.signal?.report('Checking image size', 0.05);
  options.signal?.throwIfCancelled();
  const capability = assertImportCapability(file, 'raster');
  assertFileSize(file, MAX_RASTER_IMPORT_BYTES, 'Raster image import');
  guard.checkpoint('file-size guard', file.size);
  const isSvgByName = file.name.toLowerCase().endsWith('.svg');
  const isTiffByName = file.name.toLowerCase().endsWith('.tif') || file.name.toLowerCase().endsWith('.tiff');
  if (!file.type.startsWith('image/') && !isSvgByName && capability.id !== 'bmp') {
    throw new Error('Selected file is not an image');
  }

  options.signal?.report('Reading image bytes', 0.2);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read image file: ${file.name}`));
    reader.readAsDataURL(file);
  });
  options.signal?.throwIfCancelled();
  guard.checkpoint('data URL read', dataUrl.length * 2);

  options.signal?.report('Decoding image dimensions', 0.55);
  const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = async () => {
      if (isTiffByName) {
        reject(new Error(`TIFF raster import is not available in this runtime: ${file.name}. Use the TIFF metadata inspector instead.`));
        return;
      }

      if (!isSvgByName && file.type !== 'image/svg+xml') {
        reject(new Error(`Failed to decode image dimensions: ${file.name}`));
        return;
      }

      try {
        const svgText = await file.text();
        const widthMatch = svgText.match(/\bwidth=['"]?([\d.]+)/i);
        const heightMatch = svgText.match(/\bheight=['"]?([\d.]+)/i);
        const viewBoxMatch = svgText.match(/\bviewBox=['"][^'"]*?([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)['"]/i);
        const width = widthMatch ? Number(widthMatch[1]) : viewBoxMatch ? Number(viewBoxMatch[3]) : 1024;
        const height = heightMatch ? Number(heightMatch[1]) : viewBoxMatch ? Number(viewBoxMatch[4]) : 1024;
        resolve({ width, height });
      } catch {
        reject(new Error(`Failed to decode image dimensions: ${file.name}`));
      }
    };
    image.src = dataUrl;
  });
  options.signal?.throwIfCancelled();

  assertSafeDocumentDimensions(dimensions.width, dimensions.height, `Image ${file.name}`);
  guard.checkpoint('decoded dimensions', estimateRgbaBytes(dimensions.width, dimensions.height));
  options.signal?.report('Image import ready', 1);

  return {
    name: file.name,
    width: dimensions.width,
    height: dimensions.height,
    dataUrl,
    colorDiagnostics,
  };
};
