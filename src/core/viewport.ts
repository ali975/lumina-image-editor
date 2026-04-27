import type { CanvasPoint } from './types';

export interface ViewportMetricsInput {
  containerRect: DOMRect;
  documentWidth: number;
  documentHeight: number;
  zoom: number;
  panX: number;
  panY: number;
}

export interface ViewportMetrics {
  scale: number;
  stageLeft: number;
  stageTop: number;
  stageWidth: number;
  stageHeight: number;
}

export interface StageCoordinateInput {
  stageRect: DOMRect;
  documentWidth: number;
  documentHeight: number;
}

export interface ZoomViewportAroundCanvasPointInput {
  containerRect: DOMRect;
  documentWidth: number;
  documentHeight: number;
  clientX: number;
  clientY: number;
  canvasPoint: { x: number; y: number };
  nextZoom: number;
}

export const clampZoom = (zoom: number) => Math.max(1, Math.min(12800, Math.round(zoom)));

export const getElementContentRect = (element: HTMLElement): DOMRect => {
  const rect = element.getBoundingClientRect();
  const computedStyle = window.getComputedStyle(element);
  const paddingLeft = Number.parseFloat(computedStyle.paddingLeft) || 0;
  const paddingRight = Number.parseFloat(computedStyle.paddingRight) || 0;
  const paddingTop = Number.parseFloat(computedStyle.paddingTop) || 0;
  const paddingBottom = Number.parseFloat(computedStyle.paddingBottom) || 0;

  return new DOMRect(
    rect.left + paddingLeft,
    rect.top + paddingTop,
    Math.max(0, rect.width - paddingLeft - paddingRight),
    Math.max(0, rect.height - paddingTop - paddingBottom),
  );
};

export const getViewportMetrics = ({
  containerRect,
  documentWidth,
  documentHeight,
  zoom,
  panX,
  panY,
}: ViewportMetricsInput): ViewportMetrics => {
  const scale = clampZoom(zoom) / 100;
  const stageWidth = documentWidth * scale;
  const stageHeight = documentHeight * scale;
  const stageLeft = containerRect.left + (containerRect.width - stageWidth) / 2 + panX;
  const stageTop = containerRect.top + (containerRect.height - stageHeight) / 2 + panY;

  return {
    scale,
    stageLeft,
    stageTop,
    stageWidth,
    stageHeight,
  };
};

export const screenToCanvasPoint = (
  clientX: number,
  clientY: number,
  input: ViewportMetricsInput,
): CanvasPoint => {
  const metrics = getViewportMetrics(input);

  return {
    x: Math.max(0, Math.min(input.documentWidth - 1, Math.floor((clientX - metrics.stageLeft) / metrics.scale))),
    y: Math.max(0, Math.min(input.documentHeight - 1, Math.floor((clientY - metrics.stageTop) / metrics.scale))),
  };
};

export const screenToCanvasPointFromStageRect = (
  clientX: number,
  clientY: number,
  input: StageCoordinateInput,
): CanvasPoint => {
  const coordinate = screenToCanvasCoordinateFromStageRect(clientX, clientY, input);

  return {
    x: Math.max(0, Math.min(input.documentWidth - 1, Math.floor(coordinate.x))),
    y: Math.max(0, Math.min(input.documentHeight - 1, Math.floor(coordinate.y))),
  };
};

export const screenToCanvasCoordinateFromStageRect = (
  clientX: number,
  clientY: number,
  input: StageCoordinateInput,
) => {
  const widthRatio = input.stageRect.width <= 0 ? 0 : (clientX - input.stageRect.left) / input.stageRect.width;
  const heightRatio = input.stageRect.height <= 0 ? 0 : (clientY - input.stageRect.top) / input.stageRect.height;

  return {
    x: Math.max(0, Math.min(input.documentWidth, widthRatio * input.documentWidth)),
    y: Math.max(0, Math.min(input.documentHeight, heightRatio * input.documentHeight)),
  };
};

export const zoomViewportAroundCanvasPoint = ({
  containerRect,
  documentWidth,
  documentHeight,
  clientX,
  clientY,
  canvasPoint,
  nextZoom,
}: ZoomViewportAroundCanvasPointInput) => {
  const zoom = clampZoom(nextZoom);
  const nextScale = zoom / 100;
  const nextStageWidth = documentWidth * nextScale;
  const nextStageHeight = documentHeight * nextScale;
  const nextCenteredLeft = containerRect.left + (containerRect.width - nextStageWidth) / 2;
  const nextCenteredTop = containerRect.top + (containerRect.height - nextStageHeight) / 2;
  const targetStageLeft = clientX - canvasPoint.x * nextScale;
  const targetStageTop = clientY - canvasPoint.y * nextScale;

  return {
    zoom,
    panX: targetStageLeft - nextCenteredLeft,
    panY: targetStageTop - nextCenteredTop,
  };
};

export const zoomViewportAroundClientPoint = (
  input: ViewportMetricsInput & {
    clientX: number;
    clientY: number;
    nextZoom: number;
  },
) => {
  const currentMetrics = getViewportMetrics(input);
  const nextZoom = clampZoom(input.nextZoom);
  const nextScale = nextZoom / 100;
  const canvasPoint = screenToCanvasPoint(input.clientX, input.clientY, input);
  const nextStageWidth = input.documentWidth * nextScale;
  const nextStageHeight = input.documentHeight * nextScale;
  const nextCenteredLeft = input.containerRect.left + (input.containerRect.width - nextStageWidth) / 2;
  const nextCenteredTop = input.containerRect.top + (input.containerRect.height - nextStageHeight) / 2;
  const targetStageLeft = input.clientX - canvasPoint.x * nextScale;
  const targetStageTop = input.clientY - canvasPoint.y * nextScale;

  return {
    zoom: nextZoom,
    panX: targetStageLeft - nextCenteredLeft,
    panY: targetStageTop - nextCenteredTop,
    currentMetrics,
  };
};
