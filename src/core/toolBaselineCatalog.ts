import type { ToolId } from './types';

export type ToolSupportStatus = 'available' | 'partial' | 'unsupported';
export type ToolParityStatus = 'baseline' | 'partial' | 'not-supported';

export interface ToolShortcut {
  key: string;
  shiftKey?: boolean;
  display: string;
}

export interface ToolBaselineEntry {
  id: ToolId;
  label: string;
  photoshopEquivalent: string;
  defaultShortcut: ToolShortcut | null;
  supportStatus: ToolSupportStatus;
  parityStatus: ToolParityStatus;
  runtimeBehavior: string;
  engineEvidence: string[];
  unsupportedMessage?: string;
}

export interface UnsupportedToolMessage {
  id: string;
  label: string;
  photoshopEquivalent: string;
  message: string;
}

export const TOOL_IDS = [
  'move',
  'marquee',
  'lasso',
  'wand',
  'crop',
  'eyedropper',
  'healing',
  'brush',
  'pencil',
  'clone',
  'historyBrush',
  'eraser',
  'gradient',
  'blur',
  'dodge',
  'pen',
  'text',
  'rectangle',
  'hand',
  'zoom',
] as const satisfies readonly ToolId[];

export const TOOL_BASELINE_CATALOG: readonly ToolBaselineEntry[] = [
  {
    id: 'move',
    label: 'Move Tool',
    photoshopEquivalent: 'Move Tool',
    defaultShortcut: { key: 'v', display: 'V' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Moves layers and active floating selections through the CPU document model.',
    engineEvidence: ['engine.beginCanvasInteraction: moveLayer', 'rasterMove.moveSelectedPixelsOnLayer'],
  },
  {
    id: 'marquee',
    label: 'Rectangular Marquee',
    photoshopEquivalent: 'Rectangular Marquee Tool',
    defaultShortcut: { key: 'm', display: 'M' },
    supportStatus: 'available',
    parityStatus: 'partial',
    runtimeBehavior: 'Creates rectangular pixel selections with current selection combine mode.',
    engineEvidence: ['engine.beginCanvasInteraction: marquee', 'selection regions'],
  },
  {
    id: 'lasso',
    label: 'Lasso Tool',
    photoshopEquivalent: 'Lasso Tool',
    defaultShortcut: { key: 'l', display: 'L' },
    supportStatus: 'available',
    parityStatus: 'partial',
    runtimeBehavior: 'Creates polygon selections from pointer traces.',
    engineEvidence: ['engine.beginCanvasInteraction: lasso', 'interactionPreview.lassoPoints'],
  },
  {
    id: 'wand',
    label: 'Magic Wand',
    photoshopEquivalent: 'Magic Wand Tool',
    defaultShortcut: { key: 'w', display: 'W' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Builds tolerance-based raster selections from the active document preview.',
    engineEvidence: ['magicWandSelect', 'buildMagicWandSelectionRegion'],
  },
  {
    id: 'crop',
    label: 'Crop Tool',
    photoshopEquivalent: 'Crop Tool',
    defaultShortcut: { key: 'c', display: 'C' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Creates a pending crop rectangle and commits it through prepared raster layer updates.',
    engineEvidence: ['engine.beginCanvasInteraction: crop', 'commitPendingCrop'],
  },
  {
    id: 'eyedropper',
    label: 'Eyedropper',
    photoshopEquivalent: 'Eyedropper Tool',
    defaultShortcut: { key: 'i', display: 'I' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Samples the composited preview canvas into foreground color, or background color with Alt.',
    engineEvidence: ['Canvas.sampleCompositeColor', 'setPrimaryColor', 'setSecondaryColor'],
  },
  {
    id: 'healing',
    label: 'Spot Healing Brush',
    photoshopEquivalent: 'Spot Healing Brush Tool',
    defaultShortcut: { key: 'j', display: 'J' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Records non-destructive retouch strokes; it does not claim Photoshop healing parity.',
    engineEvidence: ['engine.beginCanvasInteraction: retouch', 'layer.retouches'],
  },
  {
    id: 'brush',
    label: 'Brush Tool',
    photoshopEquivalent: 'Brush Tool',
    defaultShortcut: { key: 'b', display: 'B' },
    supportStatus: 'available',
    parityStatus: 'partial',
    runtimeBehavior: 'Records CPU brush strokes with spacing, smoothing, opacity and mask-target support.',
    engineEvidence: ['appendBrushStrokePoint', 'interactionPreview.paintStroke'],
  },
  {
    id: 'pencil',
    label: 'Pencil Tool',
    photoshopEquivalent: 'Pencil Tool',
    defaultShortcut: { key: 'b', shiftKey: true, display: 'Shift + B' },
    supportStatus: 'available',
    parityStatus: 'partial',
    runtimeBehavior: 'Records hard-edged CPU strokes through the same committed stroke model as brush.',
    engineEvidence: ['appendBrushStrokePoint', 'brush hardness policy'],
  },
  {
    id: 'clone',
    label: 'Clone Stamp',
    photoshopEquivalent: 'Clone Stamp Tool',
    defaultShortcut: { key: 's', display: 'S' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Records clone retouch strokes with an optional source point; raster baking remains bounded.',
    engineEvidence: ['cloneSourcePoint', 'layer.retouches'],
  },
  {
    id: 'historyBrush',
    label: 'History Brush',
    photoshopEquivalent: 'History Brush Tool',
    defaultShortcut: { key: 'y', display: 'Y' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Records history-brush-style retouch strokes without Photoshop history-source parity.',
    engineEvidence: ['engine.beginCanvasInteraction: retouch', 'tool: historyBrush'],
  },
  {
    id: 'eraser',
    label: 'Eraser Tool',
    photoshopEquivalent: 'Eraser Tool',
    defaultShortcut: { key: 'e', display: 'E' },
    supportStatus: 'available',
    parityStatus: 'partial',
    runtimeBehavior: 'Records erase strokes against layer pixels or masks through the brush stroke model.',
    engineEvidence: ['paintStroke.mode: erase', 'activeEditTarget'],
  },
  {
    id: 'gradient',
    label: 'Gradient Tool',
    photoshopEquivalent: 'Gradient Tool',
    defaultShortcut: { key: 'g', display: 'G' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Creates linear gradient records with current foreground/background colors.',
    engineEvidence: ['engine.beginCanvasInteraction: gradient', 'layer.gradients'],
  },
  {
    id: 'blur',
    label: 'Blur Tool',
    photoshopEquivalent: 'Blur Tool',
    defaultShortcut: { key: 'r', display: 'R' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Records blur retouch strokes; it is not a destructive raster blur filter.',
    engineEvidence: ['engine.beginCanvasInteraction: retouch', 'tool: blur'],
  },
  {
    id: 'dodge',
    label: 'Dodge Tool',
    photoshopEquivalent: 'Dodge Tool',
    defaultShortcut: { key: 'o', display: 'O' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Records dodge retouch strokes; burn/sponge parity is not claimed.',
    engineEvidence: ['engine.beginCanvasInteraction: retouch', 'tool: dodge'],
  },
  {
    id: 'pen',
    label: 'Pen Tool',
    photoshopEquivalent: 'Pen Tool',
    defaultShortcut: { key: 'p', display: 'P' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Builds and commits editable vector paths with Enter/Escape lifecycle controls.',
    engineEvidence: ['pendingPath', 'commitPendingPath'],
  },
  {
    id: 'text',
    label: 'Type Tool',
    photoshopEquivalent: 'Type Tool',
    defaultShortcut: { key: 't', display: 'T' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Creates and updates point or box text layers without full typography parity.',
    engineEvidence: ['createTextLayerAt', 'updateTextLayer'],
  },
  {
    id: 'rectangle',
    label: 'Rectangle Tool',
    photoshopEquivalent: 'Rectangle Tool',
    defaultShortcut: { key: 'u', display: 'U' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Creates shape layers with primitive shape and stroke settings.',
    engineEvidence: ['engine.beginCanvasInteraction: drawShape', 'shapePrimitive'],
  },
  {
    id: 'hand',
    label: 'Hand Tool',
    photoshopEquivalent: 'Hand Tool',
    defaultShortcut: { key: 'h', display: 'H' },
    supportStatus: 'available',
    parityStatus: 'baseline',
    runtimeBehavior: 'Pans the document viewport and participates in the temporary Space hand-tool path.',
    engineEvidence: ['engine.beginCanvasInteraction: pan', 'setViewport'],
  },
  {
    id: 'zoom',
    label: 'Zoom Tool',
    photoshopEquivalent: 'Zoom Tool',
    defaultShortcut: { key: 'z', display: 'Z' },
    supportStatus: 'partial',
    parityStatus: 'partial',
    runtimeBehavior: 'Selects the zoom tool; command shortcuts perform the actual viewport zoom operations.',
    engineEvidence: ['setActiveTool', 'view.zoomIn', 'view.zoomOut'],
  },
] as const;

export const TOOL_BASELINE_STATUS_COPY =
  'Tool baseline catalog: runtime-wired tools use catalog shortcuts; missing tools are called out explicitly.';

export const UNSUPPORTED_TOOL_MESSAGES: readonly UnsupportedToolMessage[] = [
  {
    id: 'smudge',
    label: 'Smudge Tool',
    photoshopEquivalent: 'Smudge Tool',
    message: 'Smudge is not implemented yet; no destructive or brush-based smearing behavior is claimed.',
  },
  {
    id: 'burn',
    label: 'Burn Tool',
    photoshopEquivalent: 'Burn Tool',
    message: 'Burn is not implemented yet; Dodge exists as a partial retouch stroke path, but Burn parity is not claimed.',
  },
  {
    id: 'sponge',
    label: 'Sponge Tool',
    photoshopEquivalent: 'Sponge Tool',
    message: 'Sponge is not implemented yet; saturation edits should use adjustment layers instead.',
  },
] as const;

export const getToolCatalogEntry = (toolId: ToolId) => {
  const entry = TOOL_BASELINE_CATALOG.find((candidate) => candidate.id === toolId);
  if (!entry) {
    throw new Error(`Missing tool baseline catalog entry for ${toolId}`);
  }

  return entry;
};

export const isToolRuntimeSupported = (toolId: ToolId) => getToolCatalogEntry(toolId).supportStatus !== 'unsupported';

export const resolveUnsupportedToolMessage = (toolId: ToolId | string) => {
  const unsupportedTool = UNSUPPORTED_TOOL_MESSAGES.find((entry) => entry.id === toolId);
  if (unsupportedTool) {
    return unsupportedTool.message;
  }

  const entry = TOOL_IDS.includes(toolId as ToolId) ? getToolCatalogEntry(toolId as ToolId) : null;
  if (!entry) {
    return `Unsupported tool "${toolId}" is not part of the current runtime tool catalog.`;
  }

  return entry.supportStatus === 'unsupported'
    ? entry.unsupportedMessage ?? `${entry.label} is not implemented yet.`
    : null;
};

export const SUPPORTED_TOOL_SHORTCUT_ROWS = TOOL_BASELINE_CATALOG.flatMap((entry) =>
  entry.supportStatus !== 'unsupported' && entry.defaultShortcut
    ? [{ toolId: entry.id, label: entry.label, shortcut: entry.defaultShortcut.display }]
    : [],
);

export const resolveToolShortcut = (input: { key: string; shiftKey?: boolean }): ToolId | null => {
  const key = input.key.toLowerCase();
  const matchingEntries = TOOL_BASELINE_CATALOG.filter(
    (entry) =>
      entry.supportStatus !== 'unsupported' &&
      entry.defaultShortcut &&
      entry.defaultShortcut.key.toLowerCase() === key,
  );

  const shiftedEntry = matchingEntries.find((entry) => entry.defaultShortcut?.shiftKey);
  if (input.shiftKey && shiftedEntry) {
    return shiftedEntry.id;
  }

  const unshiftedEntry = matchingEntries.find((entry) => !entry.defaultShortcut?.shiftKey);
  return unshiftedEntry?.id ?? null;
};

export const createToolBaselineDiagnostics = () => {
  const supportedCount = TOOL_BASELINE_CATALOG.filter((entry) => entry.supportStatus !== 'unsupported').length;
  const unsupportedCount = TOOL_BASELINE_CATALOG.length - supportedCount;
  return {
    totalTools: TOOL_BASELINE_CATALOG.length,
    supportedCount,
    unsupportedCount,
    unsupportedMessageCount: UNSUPPORTED_TOOL_MESSAGES.length,
    shortcutCount: SUPPORTED_TOOL_SHORTCUT_ROWS.length,
    statusCopy: TOOL_BASELINE_STATUS_COPY,
  };
};

export const validateToolBaselineCatalog = () => {
  const errors: string[] = [];
  const catalogIds = new Set<ToolId>();
  const expectedIds = new Set<ToolId>(TOOL_IDS);
  const shortcutKeys = new Set<string>();

  for (const entry of TOOL_BASELINE_CATALOG) {
    if (catalogIds.has(entry.id)) {
      errors.push(`Duplicate tool catalog entry: ${entry.id}`);
    }
    catalogIds.add(entry.id);

    if (!entry.label || !entry.photoshopEquivalent || !entry.runtimeBehavior || entry.engineEvidence.length === 0) {
      errors.push(`Incomplete tool catalog metadata: ${entry.id}`);
    }

    if (entry.supportStatus === 'unsupported') {
      if (entry.defaultShortcut) {
        errors.push(`Unsupported tool must not expose a default shortcut: ${entry.id}`);
      }
      if (!entry.unsupportedMessage) {
        errors.push(`Unsupported tool must expose user messaging: ${entry.id}`);
      }
      continue;
    }

    if (entry.defaultShortcut) {
      const shortcutKey = `${entry.defaultShortcut.shiftKey ? 'shift+' : ''}${entry.defaultShortcut.key.toLowerCase()}`;
      if (shortcutKeys.has(shortcutKey)) {
        errors.push(`Duplicate supported tool shortcut: ${shortcutKey}`);
      }
      shortcutKeys.add(shortcutKey);
    }
  }

  for (const expectedId of expectedIds) {
    if (!catalogIds.has(expectedId)) {
      errors.push(`Missing tool catalog entry: ${expectedId}`);
    }
  }

  for (const catalogId of catalogIds) {
    if (!expectedIds.has(catalogId)) {
      errors.push(`Unknown tool catalog entry: ${catalogId}`);
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    ...createToolBaselineDiagnostics(),
  };
};
