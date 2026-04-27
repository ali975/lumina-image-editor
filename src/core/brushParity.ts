import { getBrushStrokeDabs } from './brushEngine.ts';
import type { BrushStroke } from './types.ts';

export interface BrushParityFixture {
  id: string;
  stroke: BrushStroke;
  samplePoints: Array<{ x: number; y: number }>;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const accumulateAlpha = (current: number, next: number) => current + next * (1 - current);

export const sampleCpuBrushAlphaAtPoint = (
  stroke: BrushStroke,
  point: { x: number; y: number },
) => {
  let alpha = 0;
  for (const dab of getBrushStrokeDabs(stroke)) {
    const distance = Math.hypot(point.x - dab.x, point.y - dab.y);
    if (distance > dab.radius) {
      continue;
    }

    const hardRadius = dab.radius * (dab.hardness / 100);
    const localAlpha =
      hardRadius >= dab.radius
        ? 1
        : distance <= hardRadius
          ? 1
          : 1 - clamp((distance - hardRadius) / Math.max(1e-6, dab.radius - hardRadius), 0, 1);

    alpha = accumulateAlpha(alpha, localAlpha * dab.opacity);
  }

  return Number(alpha.toFixed(6));
};

export const sampleGpuBrushAlphaAtPoint = (
  stroke: BrushStroke,
  point: { x: number; y: number },
) => {
  let alpha = 0;
  for (const dab of getBrushStrokeDabs(stroke)) {
    const distanceNormalized = Math.hypot(point.x - dab.x, point.y - dab.y) / Math.max(1e-6, dab.radius);
    if (distanceNormalized > 1) {
      continue;
    }

    const hardness = clamp(dab.hardness / 100, 0, 1);
    const localAlpha =
      hardness >= 0.999
        ? 1
        : 1 - smoothstep(hardness, 1, distanceNormalized);

    alpha = accumulateAlpha(alpha, localAlpha * dab.opacity);
  }

  return Number(alpha.toFixed(6));
};

export const materializeBrushParityFixture = (fixture: BrushParityFixture) => ({
  id: fixture.id,
  cpu: fixture.samplePoints.map((point) => sampleCpuBrushAlphaAtPoint(fixture.stroke, point)),
  gpu: fixture.samplePoints.map((point) => sampleGpuBrushAlphaAtPoint(fixture.stroke, point)),
});
