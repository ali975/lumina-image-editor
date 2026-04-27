export const SELECTION_RENDER_POLICY = {
  antiAliasSamplesPerAxis: 4,
  previewPixelBudget: 2_250_000,
  contourFullResolutionPixelThreshold: 4_000_000,
  largeSelectionPixelThreshold: 9_000_000,
} as const;

export const estimateSelectionMaskBytes = (width: number, height: number) =>
  Math.max(1, Math.round(width) * Math.round(height) * 4);

export const resolveSelectionPreviewSize = (
  width: number,
  height: number,
  maxPreviewPixels = SELECTION_RENDER_POLICY.previewPixelBudget,
) => {
  const sourceWidth = Math.max(1, Math.round(width));
  const sourceHeight = Math.max(1, Math.round(height));
  const sourcePixels = sourceWidth * sourceHeight;
  if (sourcePixels <= maxPreviewPixels) {
    return {
      width: sourceWidth,
      height: sourceHeight,
      scaleX: 1,
      scaleY: 1,
      scaled: false,
    };
  }

  const scale = Math.sqrt(maxPreviewPixels / sourcePixels);
  const previewWidth = Math.max(1, Math.round(sourceWidth * scale));
  const previewHeight = Math.max(1, Math.round(sourceHeight * scale));
  return {
    width: previewWidth,
    height: previewHeight,
    scaleX: previewWidth / sourceWidth,
    scaleY: previewHeight / sourceHeight,
    scaled: true,
  };
};

export const resolveSelectionContourSampleStep = (width: number, height: number) => {
  const pixels = Math.max(1, Math.round(width) * Math.round(height));
  if (pixels <= SELECTION_RENDER_POLICY.contourFullResolutionPixelThreshold) {
    return 1;
  }

  return Math.max(2, Math.ceil(Math.sqrt(pixels / SELECTION_RENDER_POLICY.contourFullResolutionPixelThreshold)));
};

export const resolveSelectionStressProfile = (width: number, height: number) => {
  const preview = resolveSelectionPreviewSize(width, height);
  const sourcePixels = Math.max(1, Math.round(width) * Math.round(height));
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
    sourcePixels,
    sourceBytes: estimateSelectionMaskBytes(width, height),
    previewWidth: preview.width,
    previewHeight: preview.height,
    previewBytes: estimateSelectionMaskBytes(preview.width, preview.height),
    contourSampleStep: resolveSelectionContourSampleStep(width, height),
    scaledPreview: preview.scaled,
    isLargeSelection: sourcePixels >= SELECTION_RENDER_POLICY.largeSelectionPixelThreshold,
  };
};
