import type { BrushDab, BrushPoint, BrushSettings, BrushStroke } from './types';

type BrushStrokeLike = Omit<BrushStroke, 'id'> & { id?: string };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const pointDistance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

const normalizePressure = (pressure: number | undefined) => clamp(pressure && pressure > 0 ? pressure : 1, 0.1, 1);

export const resolveBrushSpacingPx = (size: number, spacing: number, pressure = 1) =>
  Math.max(0.75, size * Math.max(0.01, spacing / 100) * normalizePressure(pressure));

export const smoothBrushPoint = (
  previousPoint: BrushPoint | null,
  nextPoint: BrushPoint,
  smoothing: number,
  final = false,
): BrushPoint => {
  if (!previousPoint || final) {
    return {
      ...nextPoint,
      pressure: normalizePressure(nextPoint.pressure),
    };
  }

  const smoothingFactor = clamp(smoothing / 100, 0, 1);
  const alpha = clamp(1 - smoothingFactor * 0.82, 0.18, 1);

  return {
    x: previousPoint.x + (nextPoint.x - previousPoint.x) * alpha,
    y: previousPoint.y + (nextPoint.y - previousPoint.y) * alpha,
    pressure: previousPoint.pressure + (normalizePressure(nextPoint.pressure) - previousPoint.pressure) * alpha,
  };
};

export const createBrushDab = (
  point: BrushPoint,
  size: number,
  hardness: number,
  opacity: number,
): BrushDab => ({
  x: point.x,
  y: point.y,
  radius: Math.max(0.5, (size * normalizePressure(point.pressure)) / 2),
  opacity: clamp(opacity / 100, 0.01, 1) * clamp(point.pressure, 0.15, 1),
  hardness: clamp(hardness, 0, 100),
  pressure: normalizePressure(point.pressure),
});

const createInterpolatedBrushPoint = (from: BrushPoint, to: BrushPoint, t: number): BrushPoint => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
  pressure: from.pressure + (to.pressure - from.pressure) * t,
});

export const appendBrushStrokePoint = (
  stroke: BrushStroke,
  nextPoint: BrushPoint,
  settings: Pick<BrushSettings, 'spacing' | 'smoothing'>,
  options: { final?: boolean } = {},
): BrushStroke => {
  const normalizedPoint: BrushPoint = {
    x: nextPoint.x,
    y: nextPoint.y,
    pressure: normalizePressure(nextPoint.pressure),
  };

  if (stroke.points.length === 0) {
    return {
      ...stroke,
      spacing: settings.spacing,
      smoothing: settings.smoothing,
      points: [normalizedPoint],
      dabs: [createBrushDab(normalizedPoint, stroke.size, stroke.hardness, stroke.opacity)],
    };
  }

  const lastPoint = stroke.points[stroke.points.length - 1];
  const smoothedPoint = smoothBrushPoint(lastPoint, normalizedPoint, settings.smoothing, options.final);
  const spacingPx = resolveBrushSpacingPx(stroke.size, settings.spacing, (lastPoint.pressure + smoothedPoint.pressure) / 2);
  const distance = pointDistance(lastPoint, smoothedPoint);

  if (distance <= 0.01) {
    if (!options.final) {
      return stroke;
    }

    const finalDab = createBrushDab(smoothedPoint, stroke.size, stroke.hardness, stroke.opacity);
    const currentDabs = stroke.dabs ?? [];
    const previousDab = currentDabs[currentDabs.length - 1];
    if (previousDab && pointDistance(previousDab, finalDab) <= 0.01) {
      return stroke;
    }

    return {
      ...stroke,
      spacing: settings.spacing,
      smoothing: settings.smoothing,
      points: [...stroke.points, smoothedPoint],
      dabs: [...currentDabs, finalDab],
    };
  }

  const steps = Math.max(1, Math.ceil(distance / spacingPx));
  const nextSamples = Array.from({ length: steps }, (_, index) =>
    createInterpolatedBrushPoint(lastPoint, smoothedPoint, (index + 1) / steps),
  );

  return {
    ...stroke,
    spacing: settings.spacing,
    smoothing: settings.smoothing,
    points: [...stroke.points, ...nextSamples],
    dabs: [
      ...(stroke.dabs ?? []),
      ...nextSamples.map((sample) => createBrushDab(sample, stroke.size, stroke.hardness, stroke.opacity)),
    ],
  };
};

export const getBrushStrokeDabs = (stroke: BrushStrokeLike): BrushDab[] =>
  stroke.dabs && stroke.dabs.length > 0
    ? stroke.dabs
    : stroke.points.map((point) => createBrushDab(point, stroke.size, stroke.hardness, stroke.opacity));
