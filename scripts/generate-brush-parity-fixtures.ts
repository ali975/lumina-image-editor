import { materializeBrushParityFixture } from '../src/core/brushParity.ts';
import type { BrushParityFixture } from '../src/core/brushParity.ts';

const fixtures: BrushParityFixture[] = [
  {
    id: 'soft-round-s-32',
    stroke: {
      id: 'soft-round-s-32',
      mode: 'paint',
      color: '#ff8844',
      size: 32,
      hardness: 25,
      opacity: 84,
      spacing: 10,
      smoothing: 18,
      points: [
        { x: 32, y: 32, pressure: 1 },
        { x: 46, y: 36, pressure: 0.85 },
        { x: 60, y: 40, pressure: 0.72 },
      ],
      dabs: [
        { x: 32, y: 32, radius: 16, opacity: 0.84, hardness: 25, pressure: 1 },
        { x: 46, y: 36, radius: 13.6, opacity: 0.714, hardness: 25, pressure: 0.85 },
        { x: 60, y: 40, radius: 11.52, opacity: 0.6048, hardness: 25, pressure: 0.72 },
      ],
    },
    samplePoints: [
      { x: 32, y: 32 },
      { x: 39, y: 34 },
      { x: 54, y: 38 },
      { x: 70, y: 44 },
    ],
  },
  {
    id: 'hard-round-s-18',
    stroke: {
      id: 'hard-round-s-18',
      mode: 'paint',
      color: '#66aaff',
      size: 18,
      hardness: 92,
      opacity: 1,
      spacing: 6,
      smoothing: 6,
      points: [
        { x: 18, y: 18, pressure: 1 },
        { x: 27, y: 18, pressure: 1 },
      ],
      dabs: [
        { x: 18, y: 18, radius: 9, opacity: 1, hardness: 92, pressure: 1 },
        { x: 27, y: 18, radius: 9, opacity: 1, hardness: 92, pressure: 1 },
      ],
    },
    samplePoints: [
      { x: 18, y: 18 },
      { x: 22, y: 18 },
      { x: 31, y: 18 },
      { x: 37, y: 18 },
    ],
  },
];

console.log(JSON.stringify(fixtures.map((fixture) => ({
  id: fixture.id,
  stroke: fixture.stroke,
  samplePoints: fixture.samplePoints,
  expected: materializeBrushParityFixture(fixture),
})), null, 2));
