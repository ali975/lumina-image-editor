import {
  materializeTransformSamplingFixture,
  type TransformSamplingFixture,
} from '../src/core/transformSampling.ts';

const checkerPixels = [
  0, 0, 0, 255,
  255, 255, 255, 255,
  255, 255, 255, 255,
  0, 0, 0, 255,
];

const gradientPixels = [
  0, 0, 0, 255,
  64, 0, 128, 255,
  128, 0, 64, 255,
  255, 255, 255, 255,
];

const fixtures: TransformSamplingFixture[] = [
  {
    id: 'nearest-checker-upscale',
    mode: 'nearest',
    sourceWidth: 2,
    sourceHeight: 2,
    destinationWidth: 4,
    destinationHeight: 4,
    sourcePixels: checkerPixels,
    samplePoints: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 3 },
    ],
  },
  {
    id: 'bilinear-gradient-upscale',
    mode: 'bilinear',
    sourceWidth: 2,
    sourceHeight: 2,
    destinationWidth: 4,
    destinationHeight: 4,
    sourcePixels: gradientPixels,
    samplePoints: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 3 },
    ],
  },
  {
    id: 'bilinear-gradient-downscale',
    mode: 'bilinear',
    sourceWidth: 2,
    sourceHeight: 2,
    destinationWidth: 1,
    destinationHeight: 1,
    sourcePixels: gradientPixels,
    samplePoints: [
      { x: 0, y: 0 },
    ],
  },
  {
    id: 'bicubic-gradient-upscale',
    mode: 'bicubic',
    sourceWidth: 2,
    sourceHeight: 2,
    destinationWidth: 4,
    destinationHeight: 4,
    sourcePixels: gradientPixels,
    samplePoints: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 3 },
    ],
  },
  {
    id: 'lanczos3-gradient-downscale',
    mode: 'lanczos3',
    sourceWidth: 2,
    sourceHeight: 2,
    destinationWidth: 1,
    destinationHeight: 1,
    sourcePixels: gradientPixels,
    samplePoints: [
      { x: 0, y: 0 },
    ],
  },
];

console.log(JSON.stringify(fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeTransformSamplingFixture(fixture),
})), null, 2));
