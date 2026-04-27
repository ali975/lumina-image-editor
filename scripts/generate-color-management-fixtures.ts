import {
  materializeColorManagementFixture,
  srgbToLab,
  type ColorManagementFixture,
} from '../src/core/colorManagement.ts';

const fixtureInputs: Array<Omit<ColorManagementFixture, 'goldenLab'>> = [
  { id: 'srgb-red-d65-lab', srgb: [255, 0, 0], maxDeltaE: 0.0001 },
  { id: 'srgb-green-d65-lab', srgb: [0, 255, 0], maxDeltaE: 0.0001 },
  { id: 'srgb-blue-d65-lab', srgb: [0, 0, 255], maxDeltaE: 0.0001 },
  { id: 'neutral-gray-d65-lab', srgb: [128, 128, 128], maxDeltaE: 0.0001 },
  { id: 'warm-sample-d65-lab', srgb: [240, 180, 80], maxDeltaE: 0.0001 },
];

const fixtures: ColorManagementFixture[] = fixtureInputs.map((fixture) => ({
  ...fixture,
  goldenLab: srgbToLab(fixture.srgb),
}));

console.log(JSON.stringify(fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeColorManagementFixture(fixture),
})), null, 2));
