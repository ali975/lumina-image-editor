import {
  materializeTextEffectsParityFixture,
  type TextEffectsParityFixture,
} from '../src/core/textEffectsParity.ts';

const fixtures: TextEffectsParityFixture[] = [
  {
    id: 'supported-shadow-stroke-with-local-font',
    requestedFontFamily: 'Segoe UI',
    effects: ['drop-shadow', 'stroke'],
    rasterizeText: false,
  },
  {
    id: 'unsupported-bevel-and-rasterize-aftermath',
    requestedFontFamily: '@font-face { font-family: Remote; }',
    effects: ['bevel'],
    rasterizeText: true,
  },
];

console.log(JSON.stringify(fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeTextEffectsParityFixture(fixture),
})), null, 2));
