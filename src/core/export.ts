import type { Document } from '../types/editor.ts';
import { renderDocumentComposite, renderDocumentCompositeToDataUrl } from './compositor.ts';
import { desktopBridge } from '../native/desktopBridge.ts';
import { validateExportContract, type ExportContractFormat, type ExportContractReport } from './exportContract.ts';
import {
  assertExportProfilePolicySafe,
  createColorManagementDiagnostics,
  createDefaultColorManagementState,
  type ColorManagementRuntimeState,
} from './colorManagement.ts';
import { RASTER_METADATA_POLICY, assertExportCapability } from './formatSupportPolicy.ts';
import { resolveExportEncodingOptions } from './fileIoPerformance.ts';
import { assertFilterExportPolicySafe } from './filterEffectsPolicy.ts';
import { IMPORT_EXPORT_RUNTIME_BUDGETS, createRuntimeGuard, estimateRgbaBytes, withTimeout } from './runtimeGuards.ts';
import { configureCanvasTransformResize } from './transformSampling.ts';

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const flattenCanvasAgainstBackground = (source: HTMLCanvasElement, backgroundColor: string) => {
  const canvas = createCanvas(source.width, source.height);
  const context = canvas.getContext('2d');
  if (!context) {
    return source;
  }

  context.fillStyle = backgroundColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  configureCanvasTransformResize(
    context,
    {
      sourceWidth: source.width,
      sourceHeight: source.height,
      destinationWidth: canvas.width,
      destinationHeight: canvas.height,
    },
    'bilinear',
    'final-composite',
  );
  context.drawImage(source, 0, 0);
  return canvas;
};

export const exportDocumentToSvgMarkup = async (document: Document): Promise<string> => {
  assertExportCapability('svg');
  const compositeDataUrl = await renderDocumentCompositeToDataUrl(document);

  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Flattened raster composite embedded in an SVG wrapper. -->
<svg xmlns="http://www.w3.org/2000/svg" width="${document.width}" height="${document.height}" viewBox="0 0 ${document.width} ${document.height}">
  <image x="0" y="0" width="${document.width}" height="${document.height}" preserveAspectRatio="none" href="${compositeDataUrl}" />
</svg>`;
};

export const exportDocumentAsSvg = async (document: Document): Promise<ExportContractReport> => {
  const markup = await exportDocumentToSvgMarkup(document);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const filename = `${document.name.replace(/\.[^.]+$/, '')}.svg`;
  const saved = await desktopBridge.saveBlob(blob, filename);
  return validateExportContract({
    document,
    format: 'svg',
    filename,
    blob,
    svgMarkup: markup,
    saved,
  });
};

export const exportDocumentAsPng = async (
  document: Document,
  options: {
    mimeType?: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/avif';
    extension?: string;
    quality?: number;
    colorManagement?: ColorManagementRuntimeState;
  } = {},
): Promise<ExportContractReport> => {
  const guard = createRuntimeGuard(IMPORT_EXPORT_RUNTIME_BUDGETS.rasterExport);
  guard.checkpoint('export dimensions', estimateRgbaBytes(document.width, document.height));
  const renderedCanvas = await renderDocumentComposite(document);
  const mimeType = options.mimeType ?? 'image/png';
  const inferredFormat =
    mimeType === 'image/jpeg' ? 'jpeg' : mimeType === 'image/webp' ? 'webp' : mimeType === 'image/avif' ? 'avif' : 'png';
  assertExportCapability(inferredFormat);
  if (RASTER_METADATA_POLICY.export.copiesSourceMetadata) {
    throw new Error('Raster export metadata policy must not copy source metadata by default.');
  }
  assertFilterExportPolicySafe();
  assertExportProfilePolicySafe();
  const colorDiagnostics = createColorManagementDiagnostics(options.colorManagement ?? createDefaultColorManagementState());
  if (colorDiagnostics.sourceProfileCopiedOnExport) {
    throw new Error('Raster export cannot copy source ICC profiles before ICC transform support exists.');
  }
  const encodingPolicy = resolveExportEncodingOptions(inferredFormat);
  const extension = options.extension ?? encodingPolicy.extension;
  const quality = options.quality ?? ('quality' in encodingPolicy ? encodingPolicy.quality : undefined);
  const exportCanvas =
    mimeType === 'image/jpeg'
      ? flattenCanvasAgainstBackground(renderedCanvas, '#ffffff')
      : renderedCanvas;
  guard.checkpoint('composite rendered', estimateRgbaBytes(exportCanvas.width, exportCanvas.height));

  const pngBlob = await withTimeout(new Promise<Blob>((resolve, reject) => {
    exportCanvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }

      reject(new Error('Raster export failed'));
    }, mimeType, quality);
  }), IMPORT_EXPORT_RUNTIME_BUDGETS.rasterExport.timeoutMs, 'Raster export encode');
  guard.checkpoint('blob encoded', pngBlob.size);

  const filename = `${document.name.replace(/\.[^.]+$/, '')}.${extension}`;
  const saved = await desktopBridge.saveBlob(pngBlob, filename);
  return validateExportContract({
    document,
    format: inferredFormat as ExportContractFormat,
    filename,
    blob: pngBlob,
    saved,
  });
};
