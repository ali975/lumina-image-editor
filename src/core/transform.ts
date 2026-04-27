import type { CanvasPoint, LayerTransform, ResizeHandle, SelectionBounds } from './types';

export interface TransformBounds extends SelectionBounds {
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

export const clampTransformDimension = (value: number) =>
  Number.isFinite(value) ? Math.max(1, Math.round(Math.abs(value))) : 1;

export const isTransformFlippedX = (transform: LayerTransform) => Boolean(transform.flipX);

export const isTransformFlippedY = (transform: LayerTransform) => Boolean(transform.flipY);

export const getTransformBounds = (transform: LayerTransform): TransformBounds => {
  const width = clampTransformDimension(transform.width);
  const height = clampTransformDimension(transform.height);
  const x = Math.round(transform.x);
  const y = Math.round(transform.y);

  return {
    x,
    y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    centerX: x + width / 2,
    centerY: y + height / 2,
  };
};

export const getTransformCenterLineEndpoints = (transform: LayerTransform) => {
  const bounds = getTransformBounds(transform);
  return {
    start: { x: bounds.x, y: bounds.centerY },
    end: { x: bounds.right, y: bounds.centerY },
  };
};

export const withFlippedTransformContext = (
  context: CanvasRenderingContext2D,
  transform: LayerTransform,
  draw: () => void,
) => {
  const flipX = isTransformFlippedX(transform);
  const flipY = isTransformFlippedY(transform);
  if (!flipX && !flipY) {
    draw();
    return;
  }

  const bounds = getTransformBounds(transform);
  context.save();
  context.translate(bounds.x + (flipX ? bounds.width : 0), bounds.y + (flipY ? bounds.height : 0));
  context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  context.translate(-bounds.x, -bounds.y);
  draw();
  context.restore();
};

export const mapPointToTransformSpace = (point: CanvasPoint, transform: LayerTransform) => {
  const bounds = getTransformBounds(transform);
  let relativeX = (point.x - bounds.x) / Math.max(1, bounds.width);
  let relativeY = (point.y - bounds.y) / Math.max(1, bounds.height);

  if (isTransformFlippedX(transform)) {
    relativeX = 1 - relativeX;
  }

  if (isTransformFlippedY(transform)) {
    relativeY = 1 - relativeY;
  }

  return {
    x: relativeX,
    y: relativeY,
  };
};

export const resizeLayerTransformWithFlip = (
  initialTransform: LayerTransform,
  handle: ResizeHandle,
  deltaX: number,
  deltaY: number,
): LayerTransform => {
  const initialBounds = getTransformBounds(initialTransform);
  const initialFlipX = isTransformFlippedX(initialTransform);
  const initialFlipY = isTransformFlippedY(initialTransform);
  let nextX = initialBounds.x;
  let nextY = initialBounds.y;
  let nextWidth = initialBounds.width;
  let nextHeight = initialBounds.height;
  let nextFlipX = initialFlipX;
  let nextFlipY = initialFlipY;

  if (handle.includes('w') || handle.includes('e')) {
    const anchorX = handle.includes('w') ? initialBounds.right : initialBounds.x;
    const draggedX = handle.includes('w') ? initialBounds.x + deltaX : initialBounds.right + deltaX;
    const crossedX = handle.includes('w') ? draggedX > anchorX : draggedX < anchorX;
    nextX = Math.round(Math.min(anchorX, draggedX));
    nextWidth = clampTransformDimension(anchorX - draggedX);
    nextFlipX = crossedX ? !initialFlipX : initialFlipX;
  }

  if (handle.includes('n') || handle.includes('s')) {
    const anchorY = handle.includes('n') ? initialBounds.bottom : initialBounds.y;
    const draggedY = handle.includes('n') ? initialBounds.y + deltaY : initialBounds.bottom + deltaY;
    const crossedY = handle.includes('n') ? draggedY > anchorY : draggedY < anchorY;
    nextY = Math.round(Math.min(anchorY, draggedY));
    nextHeight = clampTransformDimension(anchorY - draggedY);
    nextFlipY = crossedY ? !initialFlipY : initialFlipY;
  }

  return {
    ...initialTransform,
    x: nextX,
    y: nextY,
    width: nextWidth,
    height: nextHeight,
    flipX: nextFlipX,
    flipY: nextFlipY,
  };
};

export const scaleTransformWithinBoundsWithFlip = (
  initialBounds: SelectionBounds,
  nextTransform: LayerTransform,
  transform: LayerTransform,
): LayerTransform => {
  const nextBounds = getTransformBounds(nextTransform);
  const transformBounds = getTransformBounds(transform);
  const scaleX = initialBounds.width === 0 ? 1 : nextBounds.width / initialBounds.width;
  const scaleY = initialBounds.height === 0 ? 1 : nextBounds.height / initialBounds.height;
  const initialRight = initialBounds.x + initialBounds.width;
  const initialBottom = initialBounds.y + initialBounds.height;
  const offsetLeft = transformBounds.x - initialBounds.x;
  const offsetRight = initialRight - transformBounds.right;
  const offsetTop = transformBounds.y - initialBounds.y;
  const offsetBottom = initialBottom - transformBounds.bottom;

  return {
    ...transform,
    x: Math.round(
      isTransformFlippedX(nextTransform)
        ? nextBounds.x + offsetRight * scaleX
        : nextBounds.x + offsetLeft * scaleX,
    ),
    y: Math.round(
      isTransformFlippedY(nextTransform)
        ? nextBounds.y + offsetBottom * scaleY
        : nextBounds.y + offsetTop * scaleY,
    ),
    width: clampTransformDimension(transformBounds.width * scaleX),
    height: clampTransformDimension(transformBounds.height * scaleY),
    flipX: Boolean(transform.flipX) !== isTransformFlippedX(nextTransform),
    flipY: Boolean(transform.flipY) !== isTransformFlippedY(nextTransform),
  };
};
