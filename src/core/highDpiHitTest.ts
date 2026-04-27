import { resolvePointerInteractionModifiers, type PointerModifierInput } from './interactionInputPolicy.ts';
import {
  screenToCanvasCoordinateFromStageRect,
  screenToCanvasPointFromStageRect,
} from './viewport.ts';

export interface HighDpiHitTestFixture {
  id: string;
  documentWidth: number;
  documentHeight: number;
  devicePixelRatio: number;
  stageRect: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  pointer: {
    clientX: number;
    clientY: number;
  } & PointerModifierInput;
}

export const materializeHighDpiHitTestFixture = (fixture: HighDpiHitTestFixture) => {
  const stageRect = fixture.stageRect as DOMRect;
  const coordinate = screenToCanvasCoordinateFromStageRect(fixture.pointer.clientX, fixture.pointer.clientY, {
    stageRect,
    documentWidth: fixture.documentWidth,
    documentHeight: fixture.documentHeight,
  });
  const point = screenToCanvasPointFromStageRect(fixture.pointer.clientX, fixture.pointer.clientY, {
    stageRect,
    documentWidth: fixture.documentWidth,
    documentHeight: fixture.documentHeight,
  });
  const modifiers = resolvePointerInteractionModifiers(fixture.pointer);

  return {
    id: fixture.id,
    documentWidth: fixture.documentWidth,
    documentHeight: fixture.documentHeight,
    devicePixelRatio: fixture.devicePixelRatio,
    canvasCoordinate: {
      x: Number(coordinate.x.toFixed(4)),
      y: Number(coordinate.y.toFixed(4)),
    },
    canvasPoint: point,
    modifiers,
  };
};
