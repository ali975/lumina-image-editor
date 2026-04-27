type PointLike = { x: number; y: number };

type BoundsLike = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type StrokeLike = {
  points: Array<PointLike & { pressure: number }>;
};

type GradientLike = {
  start: PointLike;
  end: PointLike;
  clipBounds?: BoundsLike | null;
};

type RetouchLike = {
  points: Array<PointLike & { pressure: number }>;
  sourcePoint?: PointLike | null;
};

type PathPointLike = PointLike & {
  handleIn?: PointLike | null;
  handleOut?: PointLike | null;
};

type PathLike = {
  points: PathPointLike[];
};

type MaskLike = {
  linked?: boolean;
  selectionBounds?: BoundsLike | null;
  strokes?: StrokeLike[];
};

type VectorMaskLike = {
  path: PathLike;
};

type SpatialLayerLike = {
  kind: string;
  transform: BoundsLike & { rotation: number };
  strokes?: StrokeLike[];
  gradients?: GradientLike[];
  retouches?: RetouchLike[];
  path?: PathLike;
  mask?: MaskLike;
  vectorMask?: VectorMaskLike | null;
};

const translatePoint = <T extends PointLike>(point: T, deltaX: number, deltaY: number): T => ({
  ...point,
  x: Math.round(point.x + deltaX),
  y: Math.round(point.y + deltaY),
});

const translateBounds = <T extends BoundsLike>(bounds: T, deltaX: number, deltaY: number): T => ({
  ...bounds,
  x: Math.round(bounds.x + deltaX),
  y: Math.round(bounds.y + deltaY),
});

const translateStroke = <T extends StrokeLike>(stroke: T, deltaX: number, deltaY: number): T => ({
  ...stroke,
  points: stroke.points.map((point) => translatePoint(point, deltaX, deltaY)),
});

const translateGradient = <T extends GradientLike>(gradient: T, deltaX: number, deltaY: number): T => ({
  ...gradient,
  start: translatePoint(gradient.start, deltaX, deltaY),
  end: translatePoint(gradient.end, deltaX, deltaY),
  clipBounds: gradient.clipBounds ? translateBounds(gradient.clipBounds, deltaX, deltaY) : gradient.clipBounds,
});

const translateRetouch = <T extends RetouchLike>(retouch: T, deltaX: number, deltaY: number): T => ({
  ...retouch,
  points: retouch.points.map((point) => translatePoint(point, deltaX, deltaY)),
  sourcePoint: retouch.sourcePoint ? translatePoint(retouch.sourcePoint, deltaX, deltaY) : retouch.sourcePoint,
});

const translatePath = <T extends PathLike>(path: T, deltaX: number, deltaY: number): T => ({
  ...path,
  points: path.points.map((point) => ({
    ...translatePoint(point, deltaX, deltaY),
    handleIn: point.handleIn ? translatePoint(point.handleIn, deltaX, deltaY) : point.handleIn ?? null,
    handleOut: point.handleOut ? translatePoint(point.handleOut, deltaX, deltaY) : point.handleOut ?? null,
  })),
});

const translateMask = <T extends MaskLike>(mask: T, deltaX: number, deltaY: number): T => ({
  ...mask,
  selectionBounds: mask.selectionBounds ? translateBounds(mask.selectionBounds, deltaX, deltaY) : mask.selectionBounds,
  strokes: mask.strokes?.map((stroke) => translateStroke(stroke, deltaX, deltaY)) ?? [],
});

export const translateLayerSpatialData = <T extends SpatialLayerLike>(
  layer: T,
  deltaX: number,
  deltaY: number,
  options: { translateTransform?: boolean } = {},
) => {
  if (deltaX === 0 && deltaY === 0) {
    return layer;
  }

  if (options.translateTransform !== false) {
    layer.transform = {
      ...layer.transform,
      x: Math.round(layer.transform.x + deltaX),
      y: Math.round(layer.transform.y + deltaY),
    };
  }

  if (layer.kind === 'raster') {
    if (layer.strokes) {
      layer.strokes = layer.strokes.map((stroke) => translateStroke(stroke, deltaX, deltaY));
    }

    if (layer.gradients) {
      layer.gradients = layer.gradients.map((gradient) => translateGradient(gradient, deltaX, deltaY));
    }

    if (layer.retouches) {
      layer.retouches = layer.retouches.map((retouch) => translateRetouch(retouch, deltaX, deltaY));
    }
  }

  if (layer.kind === 'shape' && layer.path) {
    layer.path = translatePath(layer.path, deltaX, deltaY);
  }

  if (layer.mask?.linked) {
    layer.mask = translateMask(layer.mask, deltaX, deltaY);
  }

  if (layer.vectorMask?.path) {
    layer.vectorMask = {
      ...layer.vectorMask,
      path: translatePath(layer.vectorMask.path, deltaX, deltaY),
    };
  }

  return layer;
};
