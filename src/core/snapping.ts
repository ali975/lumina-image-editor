import { getTransformBounds, isTransformFlippedX, isTransformFlippedY } from './transform';
import type { DocumentSnapshot, LayerNode, LayerTransform, ResizeHandle, SelectionBounds } from './types';

const SNAP_THRESHOLD = 8;

export interface SnapGuideLine {
  orientation: 'vertical' | 'horizontal';
  position: number;
  start: number;
  end: number;
}

interface AxisReference {
  position: number;
  start: number;
  end: number;
}

interface SnapCandidate {
  value: number;
  delta: number;
  guide: SnapGuideLine;
}

const getVisibleReferenceLayers = (snapshot: DocumentSnapshot, excludedLayerIds: string[]) => {
  const excludedIds = new Set(excludedLayerIds);

  return Object.values(snapshot.layersById).filter(
    (layer) => !excludedIds.has(layer.id) && layer.visible && layer.kind !== 'group' && layer.kind !== 'adjustment',
  );
};

const getVerticalReferences = (snapshot: DocumentSnapshot, layers: LayerNode[]): AxisReference[] => [
  { position: 0, start: 0, end: snapshot.canvasHeight },
  { position: snapshot.canvasWidth / 2, start: 0, end: snapshot.canvasHeight },
  { position: snapshot.canvasWidth, start: 0, end: snapshot.canvasHeight },
  ...layers.flatMap((layer) => {
    const bounds = getTransformBounds(layer.transform);
    return [
      { position: bounds.x, start: bounds.y, end: bounds.bottom },
      {
        position: bounds.centerX,
        start: bounds.y,
        end: bounds.bottom,
      },
      {
        position: bounds.right,
        start: bounds.y,
        end: bounds.bottom,
      },
    ];
  }),
];

const getHorizontalReferences = (snapshot: DocumentSnapshot, layers: LayerNode[]): AxisReference[] => [
  { position: 0, start: 0, end: snapshot.canvasWidth },
  { position: snapshot.canvasHeight / 2, start: 0, end: snapshot.canvasWidth },
  { position: snapshot.canvasHeight, start: 0, end: snapshot.canvasWidth },
  ...layers.flatMap((layer) => {
    const bounds = getTransformBounds(layer.transform);
    return [
      { position: bounds.y, start: bounds.x, end: bounds.right },
      {
        position: bounds.centerY,
        start: bounds.x,
        end: bounds.right,
      },
      {
        position: bounds.bottom,
        start: bounds.x,
        end: bounds.right,
      },
    ];
  }),
];

const findBestSnap = (
  points: Array<{ value: number }>,
  references: AxisReference[],
  orientation: 'vertical' | 'horizontal',
): SnapCandidate | null => {
  let best: SnapCandidate | null = null;

  points.forEach((point) => {
    references.forEach((reference) => {
      const delta = reference.position - point.value;
      if (Math.abs(delta) > SNAP_THRESHOLD) {
        return;
      }

      if (!best || Math.abs(delta) < Math.abs(best.delta)) {
        best = {
          value: point.value,
          delta,
          guide: {
            orientation,
            position: reference.position,
            start: reference.start,
            end: reference.end,
          },
        };
      }
    });
  });

  return best;
};

const applyMoveSnap = (
  snapshot: DocumentSnapshot,
  referenceLayers: LayerNode[],
  transform: LayerTransform,
) => {
  const verticalReferences = getVerticalReferences(snapshot, referenceLayers);
  const horizontalReferences = getHorizontalReferences(snapshot, referenceLayers);

  const verticalSnap = findBestSnap(
    [
      { value: getTransformBounds(transform).x },
      { value: getTransformBounds(transform).centerX },
      { value: getTransformBounds(transform).right },
    ],
    verticalReferences,
    'vertical',
  );

  const horizontalSnap = findBestSnap(
    [
      { value: getTransformBounds(transform).y },
      { value: getTransformBounds(transform).centerY },
      { value: getTransformBounds(transform).bottom },
    ],
    horizontalReferences,
    'horizontal',
  );

  let nextTransform = transform;
  const guides: SnapGuideLine[] = [];

  if (verticalSnap) {
    nextTransform = { ...nextTransform, x: Math.round(nextTransform.x + verticalSnap.delta) };
    guides.push(verticalSnap.guide);
  }

  if (horizontalSnap) {
    nextTransform = { ...nextTransform, y: Math.round(nextTransform.y + horizontalSnap.delta) };
    guides.push(horizontalSnap.guide);
  }

  return { transform: nextTransform, guides };
};

const applyResizeSnap = (
  snapshot: DocumentSnapshot,
  referenceLayers: LayerNode[],
  transform: LayerTransform,
  handle: ResizeHandle,
  initialTransform: LayerTransform,
) => {
  const verticalReferences = getVerticalReferences(snapshot, referenceLayers);
  const horizontalReferences = getHorizontalReferences(snapshot, referenceLayers);

  const nextTransform = { ...transform };
  const guides: SnapGuideLine[] = [];
  const nextBounds = () => getTransformBounds(nextTransform);

  if (handle.includes('w') || handle.includes('e')) {
    const activeMinEdge =
      handle.includes('w')
        ? isTransformFlippedX(transform) === isTransformFlippedX(initialTransform)
        : isTransformFlippedX(transform) !== isTransformFlippedX(initialTransform);
    const snapPoint = activeMinEdge ? nextBounds().x : nextBounds().right;
    const verticalSnap = findBestSnap([{ value: snapPoint }], verticalReferences, 'vertical');
    if (verticalSnap) {
      if (activeMinEdge) {
        const right = nextBounds().right;
        nextTransform.x = Math.round(nextTransform.x + verticalSnap.delta);
        nextTransform.width = Math.max(1, Math.round(right - nextTransform.x));
      } else {
        nextTransform.width = Math.max(1, Math.round(nextTransform.width + verticalSnap.delta));
      }
      guides.push(verticalSnap.guide);
    }
  }

  if (handle.includes('n') || handle.includes('s')) {
    const activeMinEdge =
      handle.includes('n')
        ? isTransformFlippedY(transform) === isTransformFlippedY(initialTransform)
        : isTransformFlippedY(transform) !== isTransformFlippedY(initialTransform);
    const snapPoint = activeMinEdge ? nextBounds().y : nextBounds().bottom;
    const horizontalSnap = findBestSnap(
      [{ value: snapPoint }],
      horizontalReferences,
      'horizontal',
    );
    if (horizontalSnap) {
      if (activeMinEdge) {
        const bottom = nextBounds().bottom;
        nextTransform.y = Math.round(nextTransform.y + horizontalSnap.delta);
        nextTransform.height = Math.max(1, Math.round(bottom - nextTransform.y));
      } else {
        nextTransform.height = Math.max(1, Math.round(nextTransform.height + horizontalSnap.delta));
      }
      guides.push(horizontalSnap.guide);
    }
  }

  return { transform: nextTransform, guides };
};

export const resolveSnappedMoveTransform = (
  snapshot: DocumentSnapshot,
  targetLayerId: string,
  transform: LayerTransform,
) => applyMoveSnap(snapshot, getVisibleReferenceLayers(snapshot, [targetLayerId]), transform);

export const resolveSnappedMoveBounds = (
  snapshot: DocumentSnapshot,
  excludedLayerIds: string[],
  bounds: SelectionBounds,
) => {
  const result = applyMoveSnap(
    snapshot,
    getVisibleReferenceLayers(snapshot, excludedLayerIds),
    {
      ...bounds,
      rotation: 0,
    },
  );

  return {
    bounds: {
      x: result.transform.x,
      y: result.transform.y,
      width: result.transform.width,
      height: result.transform.height,
    },
    guides: result.guides,
  };
};

export const resolveSnappedResizeTransform = (
  snapshot: DocumentSnapshot,
  targetLayerId: string,
  transform: LayerTransform,
  handle: ResizeHandle,
  initialTransform: LayerTransform = transform,
) => applyResizeSnap(snapshot, getVisibleReferenceLayers(snapshot, [targetLayerId]), transform, handle, initialTransform);

export const resolveSnappedResizeBounds = (
  snapshot: DocumentSnapshot,
  excludedLayerIds: string[],
  bounds: SelectionBounds,
  handle: ResizeHandle,
) => {
  const result = applyResizeSnap(
    snapshot,
    getVisibleReferenceLayers(snapshot, excludedLayerIds),
    {
      ...bounds,
      rotation: 0,
    },
    handle,
    {
      ...bounds,
      rotation: 0,
    },
  );

  return {
    bounds: {
      x: result.transform.x,
      y: result.transform.y,
      width: result.transform.width,
      height: result.transform.height,
    },
    transform: result.transform,
    guides: result.guides,
  };
};

export const resolveSnappedResizeGroupTransform = (
  snapshot: DocumentSnapshot,
  excludedLayerIds: string[],
  transform: LayerTransform,
  handle: ResizeHandle,
  initialTransform: LayerTransform,
) => {
  const result = applyResizeSnap(
    snapshot,
    getVisibleReferenceLayers(snapshot, excludedLayerIds),
    transform,
    handle,
    initialTransform,
  );

  return {
    bounds: {
      x: result.transform.x,
      y: result.transform.y,
      width: result.transform.width,
      height: result.transform.height,
    },
    transform: result.transform,
    guides: result.guides,
  };
};
