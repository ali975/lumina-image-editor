export type PreviewLodTier = 'full' | 'half' | 'quarter';

export const TILE_LOD_POLICY = {
  tileSize: 256,
  lowInteractionPreviewBudget: 1_600_000,
  mediumInteractionPreviewBudget: 2_400_000,
} as const;

const LOW_PREVIEW_MODES = new Set(['paint', 'retouch'] as const);
const MEDIUM_PREVIEW_MODES = new Set(['moveLayer', 'moveSelection', 'resizeLayer', 'pan', 'gradient', 'drawShape'] as const);

export const resolvePreviewLod = (options: {
  width: number;
  height: number;
  interactionMode: string;
}) => {
  const documentPixels = Math.max(1, options.width * options.height);
  const maxPreviewPixels = LOW_PREVIEW_MODES.has(options.interactionMode as 'paint' | 'retouch')
    ? TILE_LOD_POLICY.lowInteractionPreviewBudget
    : MEDIUM_PREVIEW_MODES.has(options.interactionMode as 'moveLayer' | 'moveSelection' | 'resizeLayer' | 'pan' | 'gradient' | 'drawShape')
      ? TILE_LOD_POLICY.mediumInteractionPreviewBudget
      : undefined;

  if (!maxPreviewPixels || documentPixels <= maxPreviewPixels) {
    return {
      maxPreviewPixels,
      tier: 'full' as PreviewLodTier,
      scale: 1,
    };
  }

  const scale = Math.sqrt(maxPreviewPixels / documentPixels);
  return {
    maxPreviewPixels,
    tier: scale >= 0.7 ? ('half' as PreviewLodTier) : ('quarter' as PreviewLodTier),
    scale,
  };
};
