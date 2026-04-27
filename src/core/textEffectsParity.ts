import { LAYER_EFFECT_RENDER_ORDER } from './compositingPolicy.ts';
import {
  TEXT_VECTOR_POLICY,
  resolveTextFontFamily,
  type TextFontResolution,
} from './textVectorPolicy.ts';

export interface TextEffectsParityFixture {
  id: string;
  requestedFontFamily: string;
  effects: Array<'drop-shadow' | 'stroke' | 'bevel'>;
  rasterizeText: boolean;
}

export const TEXT_EFFECTS_PARITY_POLICY = {
  effectOrder: LAYER_EFFECT_RENDER_ORDER,
  supportedLayerEffects: ['drop-shadow', 'stroke'],
  unsupportedLayerEffects: ['bevel'],
  fontSubstitutionSource: 'textVectorPolicy.resolveTextFontFamily',
  rasterizeAftermath: {
    editableTextPreserved: false,
    vectorTextPreserved: false,
    pixelAppearancePreserved: true,
    userMessage: 'Rasterize Text Layer preserves the current pixel appearance but converts editable text into a raster layer.',
  },
  visualAcceptance: {
    referenceSpace: 'current bounded sRGB canvas output',
    maxMeanChannelDelta: 3,
  },
} as const;

export const resolveTextEffectSupport = (effect: TextEffectsParityFixture['effects'][number]) => ({
  effect,
  supported: (TEXT_EFFECTS_PARITY_POLICY.supportedLayerEffects as readonly string[]).includes(effect),
  userMessage: (TEXT_EFFECTS_PARITY_POLICY.supportedLayerEffects as readonly string[]).includes(effect)
    ? `${effect} is rendered by the current layer effects pipeline.`
    : `${effect} is not implemented yet and must not be advertised as Photoshop-compatible.`,
});

export const describeRasterizeAftermath = (rasterizeText: boolean) => ({
  rasterizeText,
  editableTextPreserved: rasterizeText
    ? TEXT_EFFECTS_PARITY_POLICY.rasterizeAftermath.editableTextPreserved
    : true,
  vectorTextPreserved: rasterizeText
    ? TEXT_EFFECTS_PARITY_POLICY.rasterizeAftermath.vectorTextPreserved
    : true,
  pixelAppearancePreserved: true,
  userMessage: rasterizeText
    ? TEXT_EFFECTS_PARITY_POLICY.rasterizeAftermath.userMessage
    : 'Editable text remains editable until the explicit rasterize command is used.',
});

export const materializeTextEffectsParityFixture = (fixture: TextEffectsParityFixture) => {
  const fontResolution: TextFontResolution = resolveTextFontFamily(fixture.requestedFontFamily);
  return {
    id: fixture.id,
    effectOrder: TEXT_EFFECTS_PARITY_POLICY.effectOrder,
    fontResolution,
    effects: fixture.effects.map(resolveTextEffectSupport),
    rasterizeAftermath: describeRasterizeAftermath(fixture.rasterizeText),
    psdTextImport: TEXT_VECTOR_POLICY.psdTextImport.support,
  };
};
