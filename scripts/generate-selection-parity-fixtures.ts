import { materializeSelectionFixture } from '../src/core/selectionParity.ts';
import type { SelectionParityFixture } from '../src/core/selectionParity.ts';

const fixtures: SelectionParityFixture[] = [
  {
    id: 'triangle-edge-aa',
    width: 96,
    height: 96,
    selection: {
      mode: 'polygon',
      bounds: { x: 16, y: 16, width: 48, height: 48 },
      polygonPoints: [
        { x: 16, y: 72 },
        { x: 48, y: 16 },
        { x: 80, y: 72 },
      ],
      regions: [
        {
          id: 'triangle',
          operation: 'add',
          kind: 'polygon',
          points: [
            { x: 16, y: 72 },
            { x: 48, y: 16 },
            { x: 80, y: 72 },
          ],
        },
      ],
      feather: 0,
      inverted: false,
    },
    samplePoints: [
      { x: 48, y: 17 },
      { x: 32, y: 45 },
      { x: 16, y: 71 },
      { x: 10, y: 10 },
    ],
  },
  {
    id: 'large-preview-downscale',
    width: 8192,
    height: 6144,
    selection: {
      mode: 'bounds',
      bounds: { x: 256, y: 256, width: 7680, height: 5632 },
      polygonPoints: null,
      regions: [
        {
          id: 'bounds',
          operation: 'add',
          kind: 'bounds',
          bounds: { x: 256, y: 256, width: 7680, height: 5632 },
        },
      ],
      feather: 24,
      inverted: false,
    },
    samplePoints: [
      { x: 300, y: 300 },
      { x: 40, y: 40 },
      { x: 7930, y: 5800 },
    ],
  },
];

console.log(JSON.stringify(fixtures.map((fixture) => ({
  id: fixture.id,
  width: fixture.width,
  height: fixture.height,
  selection: fixture.selection,
  samplePoints: fixture.samplePoints,
  expected: materializeSelectionFixture(fixture),
})), null, 2));
