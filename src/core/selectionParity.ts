import { pointInSelection } from './selection.ts';
import { SELECTION_RENDER_POLICY, resolveSelectionPreviewSize, resolveSelectionStressProfile } from './selectionPolicy.ts';
import type { SelectionState } from './types.ts';

export interface SelectionParityFixture {
  id: string;
  width: number;
  height: number;
  selection: SelectionState;
  samplePoints: Array<{ x: number; y: number }>;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const sampleSelectionAlphaAtPoint = (
  selection: SelectionState,
  point: { x: number; y: number },
) => {
  const samplesPerAxis = SELECTION_RENDER_POLICY.antiAliasSamplesPerAxis;
  if (selection.mode === 'none') {
    return 0;
  }

  let hits = 0;
  const totalSamples = samplesPerAxis * samplesPerAxis;
  for (let yIndex = 0; yIndex < samplesPerAxis; yIndex += 1) {
    for (let xIndex = 0; xIndex < samplesPerAxis; xIndex += 1) {
      const samplePoint = {
        x: point.x - 0.5 + (xIndex + 0.5) / samplesPerAxis,
        y: point.y - 0.5 + (yIndex + 0.5) / samplesPerAxis,
      };
      hits += pointInSelection(selection, samplePoint) ? 1 : 0;
    }
  }

  return Number(clamp(hits / totalSamples, 0, 1).toFixed(6));
};

export const materializeSelectionFixture = (fixture: SelectionParityFixture) => {
  const preview = resolveSelectionPreviewSize(fixture.width, fixture.height);
  return {
    id: fixture.id,
    previewWidth: preview.width,
    previewHeight: preview.height,
    scaledPreview: preview.scaled,
    alpha: fixture.samplePoints.map((point) => sampleSelectionAlphaAtPoint(fixture.selection, point)),
  };
};

export const materializeSelectionStressFixture = (width: number, height: number) =>
  resolveSelectionStressProfile(width, height);
