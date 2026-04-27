import {
  materializeAdjustmentFilterFixture,
  type AdjustmentFilterFixture,
} from '../src/core/filterEffectsPolicy.ts';

const baseSettings = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  vibrance: 0,
  levels: {
    inputBlack: 0,
    gamma: 1,
    inputWhite: 255,
  },
  lutPreset: 'none' as const,
};

const samplePixels = [
  24, 48, 96, 255,
  96, 128, 160, 220,
  180, 120, 64, 192,
  238, 220, 180, 255,
];

const fixtures: AdjustmentFilterFixture[] = [
  {
    id: 'levels-contrast-warm',
    adjustment: 'levels',
    opacity: 100,
    strength: 100,
    settings: {
      ...baseSettings,
      brightness: 8,
      contrast: 18,
      levels: {
        inputBlack: 12,
        gamma: 0.92,
        inputWhite: 242,
      },
      lutPreset: 'warm',
    },
    inputPixels: samplePixels,
  },
  {
    id: 'hue-saturation-teal-orange',
    adjustment: 'hue-saturation',
    opacity: 85,
    strength: 90,
    settings: {
      ...baseSettings,
      saturation: 28,
      hue: 18,
      vibrance: 12,
      lutPreset: 'teal-orange',
    },
    inputPixels: samplePixels,
  },
  {
    id: 'vibrance-mono-partial',
    adjustment: 'vibrance',
    opacity: 70,
    strength: 65,
    settings: {
      ...baseSettings,
      brightness: -6,
      contrast: 10,
      saturation: -18,
      vibrance: 35,
      lutPreset: 'mono',
    },
    inputPixels: samplePixels,
  },
];

console.log(JSON.stringify(fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeAdjustmentFilterFixture(fixture),
})), null, 2));
