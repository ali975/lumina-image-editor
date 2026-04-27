import { materializeHighDpiHitTestFixture, type HighDpiHitTestFixture } from '../src/core/highDpiHitTest.ts';

const fixtures: Array<HighDpiHitTestFixture & { expected: ReturnType<typeof materializeHighDpiHitTestFixture> }> = [
  {
    id: 'retina-centered-stage-pen-add',
    documentWidth: 2400,
    documentHeight: 1600,
    devicePixelRatio: 2,
    stageRect: { left: 312.5, top: 144.25, width: 1200, height: 800 },
    pointer: {
      clientX: 912.5,
      clientY: 544.25,
      shiftKey: true,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      pointerType: 'pen',
      pressure: 0.37,
    },
    expected: null as never,
  },
  {
    id: 'fractional-zoom-mouse-toggle-clamp',
    documentWidth: 4096,
    documentHeight: 2048,
    devicePixelRatio: 1.5,
    stageRect: { left: 81.75, top: 22.5, width: 1536, height: 768 },
    pointer: {
      clientX: 1700,
      clientY: -12,
      shiftKey: true,
      ctrlKey: true,
      metaKey: false,
      altKey: true,
      pointerType: 'mouse',
      pressure: 0,
    },
    expected: null as never,
  },
  {
    id: 'touch-bottom-edge-replace',
    documentWidth: 1024,
    documentHeight: 1024,
    devicePixelRatio: 3,
    stageRect: { left: 10.25, top: 80.75, width: 341.3333, height: 341.3333 },
    pointer: {
      clientX: 351.6,
      clientY: 422.4,
      shiftKey: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      pointerType: 'touch',
      pressure: 0.8,
    },
    expected: null as never,
  },
].map((fixture) => ({
  ...fixture,
  expected: materializeHighDpiHitTestFixture(fixture),
}));

console.log(JSON.stringify(fixtures, null, 2));
