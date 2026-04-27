import { materializeCompositingFixture } from '../src/core/compositingParity.ts';
import type { CompositingParityFixture } from '../src/core/compositingParity.ts';

const fixtures: CompositingParityFixture[] = [
  {
    id: 'normal-alpha',
    mode: 'normal',
    backdrop: { r: 32, g: 64, b: 128, a: 255 },
    source: { r: 240, g: 180, b: 80, a: 160 },
    opacity: 100,
  },
  {
    id: 'multiply-midtones',
    mode: 'multiply',
    backdrop: { r: 180, g: 120, b: 90, a: 255 },
    source: { r: 120, g: 210, b: 180, a: 200 },
    opacity: 82,
  },
  {
    id: 'screen-alpha-edge',
    mode: 'screen',
    backdrop: { r: 24, g: 48, b: 90, a: 180 },
    source: { r: 210, g: 120, b: 60, a: 140 },
    opacity: 76,
  },
  {
    id: 'overlay-contrast',
    mode: 'overlay',
    backdrop: { r: 96, g: 140, b: 190, a: 255 },
    source: { r: 220, g: 160, b: 110, a: 180 },
    opacity: 90,
  },
  {
    id: 'soft-light-layer',
    mode: 'soft-light',
    backdrop: { r: 70, g: 90, b: 120, a: 255 },
    source: { r: 180, g: 200, b: 230, a: 190 },
    opacity: 88,
  },
];

console.log(JSON.stringify(fixtures.map((fixture) => ({
  id: fixture.id,
  mode: fixture.mode,
  backdrop: fixture.backdrop,
  source: fixture.source,
  opacity: fixture.opacity,
  expected: materializeCompositingFixture(fixture),
})), null, 2));
