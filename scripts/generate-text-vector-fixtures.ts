import {
  materializeVectorPathFixture,
  planTextRasterization,
  resolveCanvasTextFont,
  resolveTextFontFamily,
  resolveTextLayerRuntimeContract,
} from '../src/core/textVectorPolicy.ts';

const fixtures = [
  {
    id: 'default-system-font',
    family: 'Inter',
  },
  {
    id: 'unsafe-network-font-syntax',
    family: 'url(https://example.invalid/font.woff2)',
  },
  {
    id: 'editable-text-layer-contract',
    layer: {
      kind: 'text',
      fontFamily: 'Segoe UI',
      fontSize: 28,
    },
  },
  {
    id: 'high-dpi-text-rasterization-plan',
    rasterize: {
      text: 'Headline\nSubhead',
      fontFamily: 'Inter',
      fontSize: 32,
      leading: 1.25,
      textMode: 'box' as const,
      transform: {
        width: 240,
        height: 96,
      },
      devicePixelRatio: 2,
    },
  },
  {
    id: 'pen-path-cubic-commit-contract',
    path: {
      closed: true,
      points: [
        { x: 20, y: 30, handleOut: { x: 48, y: 12 } },
        { x: 120, y: 44, handleIn: { x: 92, y: 18 }, handleOut: { x: 152, y: 72 } },
        { x: 96, y: 140, handleIn: { x: 128, y: 120 } },
      ],
    },
  },
];

const materializeFixture = (fixture: (typeof fixtures)[number]) => {
  if ('layer' in fixture) {
    return resolveTextLayerRuntimeContract(fixture.layer);
  }

  if ('rasterize' in fixture) {
    return planTextRasterization(fixture.rasterize, fixture.rasterize.devicePixelRatio);
  }

  if ('path' in fixture) {
    return materializeVectorPathFixture(fixture);
  }

  return {
    family: resolveTextFontFamily(fixture.family),
    canvasFont: resolveCanvasTextFont(fixture.family, 48).cssFont,
  };
};

console.log(JSON.stringify(fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeFixture(fixture),
})), null, 2));
