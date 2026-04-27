import type { SelectionBounds } from '../core/types';
import type { Document } from '../types/editor';
import { resolveLocalModelFeature } from '../core/localAutomationPolicy';

export interface BackgroundRemovalHook {
  run(document: Document): Promise<{ maskBounds: SelectionBounds | null }>;
}

export interface GenerativeRegionHook {
  fill(document: Document, region: SelectionBounds, prompt: string): Promise<{ ok: boolean; provider: string }>;
}

export const unsupportedBackgroundRemoval: BackgroundRemovalHook = {
  async run() {
    resolveLocalModelFeature('background-removal');
    return { maskBounds: null };
  },
};

export const unsupportedGenerativeFill: GenerativeRegionHook = {
  async fill() {
    resolveLocalModelFeature('generative-fill');
    return { ok: false, provider: 'unconfigured' };
  },
};
