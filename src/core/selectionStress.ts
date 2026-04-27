import { estimateSelectionMaskBytes, resolveSelectionStressProfile } from './selectionPolicy.ts';

export interface SelectionStressMetrics {
  width: number;
  height: number;
  iterations: number;
  sourceBytes: number;
  previewBytes: number;
  contourSampleStep: number;
  scaledPreview: boolean;
  totalPreviewBytesAllocated: number;
}

export const runSelectionStressBenchmark = (
  width = 8192,
  height = 8192,
  iterations = 5,
): SelectionStressMetrics => {
  const profile = resolveSelectionStressProfile(width, height);
  return {
    width: profile.width,
    height: profile.height,
    iterations,
    sourceBytes: estimateSelectionMaskBytes(width, height),
    previewBytes: profile.previewBytes,
    contourSampleStep: profile.contourSampleStep,
    scaledPreview: profile.scaledPreview,
    totalPreviewBytesAllocated: profile.previewBytes * Math.max(1, iterations),
  };
};
