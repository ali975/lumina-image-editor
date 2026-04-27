import type { PanelState } from './types.ts';

export type WorkspacePresetId = 'photo' | 'painting' | 'ui';

export interface WorkspaceLayout {
  presetId: WorkspacePresetId;
  panelColumnWidth: number;
  panels: Record<string, PanelState>;
}

export interface WorkspaceViewport {
  width: number;
  height: number;
  devicePixelRatio: number;
  monitorCount: number;
}

export interface WorkspaceLayoutFixture {
  id: string;
  layout: WorkspaceLayout;
  viewport: WorkspaceViewport;
}

export const WORKSPACE_LAYOUT_STORAGE_KEY = 'lumina.workspace-layout.v1';
export const WORKSPACE_PANEL_WIDTH_POLICY = {
  min: 240,
  default: 288,
  max: 420,
} as const;
export const WORKSPACE_PANEL_IDS = ['color', 'properties', 'layers', 'history', 'trust', 'navigator'] as const;

const createPanels = (openPanelIds: string[]): Record<string, PanelState> => {
  const titles: Record<string, string> = {
    color: 'Color',
    properties: 'Properties',
    layers: 'Layers',
    history: 'History',
    trust: 'Trust',
    navigator: 'Navigator',
  };
  return Object.fromEntries(
    WORKSPACE_PANEL_IDS.map((id, index) => [
      id,
      {
        id,
        title: titles[id] ?? id,
        isOpen: openPanelIds.includes(id),
        order: index + 1,
      },
    ]),
  );
};

export const WORKSPACE_PRESETS: Record<WorkspacePresetId, WorkspaceLayout> = {
  photo: {
    presetId: 'photo',
    panelColumnWidth: WORKSPACE_PANEL_WIDTH_POLICY.default,
    panels: createPanels(['color', 'properties', 'layers', 'history', 'trust']),
  },
  painting: {
    presetId: 'painting',
    panelColumnWidth: 304,
    panels: createPanels(['color', 'layers', 'history', 'trust']),
  },
  ui: {
    presetId: 'ui',
    panelColumnWidth: 320,
    panels: createPanels(['properties', 'layers', 'history', 'trust']),
  },
};

export interface WorkspaceLayoutValidation {
  passed: boolean;
  failures: string[];
}

export interface WorkspaceLayoutStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const normalizeWorkspaceLayout = (layout: WorkspaceLayout): WorkspaceLayout => ({
  presetId: layout.presetId,
  panelColumnWidth: Math.max(
    WORKSPACE_PANEL_WIDTH_POLICY.min,
    Math.min(WORKSPACE_PANEL_WIDTH_POLICY.max, Math.round(layout.panelColumnWidth || WORKSPACE_PANEL_WIDTH_POLICY.default)),
  ),
  panels: Object.fromEntries(
    Object.values(layout.panels)
      .sort((a, b) => a.order - b.order)
      .map((panel, index) => [
        panel.id,
        {
          ...panel,
          order: index + 1,
        },
      ]),
  ),
});

export const validateWorkspaceLayout = (layout: WorkspaceLayout): WorkspaceLayoutValidation => {
  const failures: string[] = [];
  if (!WORKSPACE_PRESETS[layout.presetId]) {
    failures.push(`Unknown workspace preset: ${layout.presetId}`);
  }
  if (
    layout.panelColumnWidth < WORKSPACE_PANEL_WIDTH_POLICY.min ||
    layout.panelColumnWidth > WORKSPACE_PANEL_WIDTH_POLICY.max
  ) {
    failures.push(`Panel column width must stay between ${WORKSPACE_PANEL_WIDTH_POLICY.min}px and ${WORKSPACE_PANEL_WIDTH_POLICY.max}px.`);
  }
  if (!Object.values(layout.panels).some((panel) => panel.isOpen)) {
    failures.push('At least one workspace panel must remain open.');
  }
  for (const panelId of WORKSPACE_PANEL_IDS) {
    if (!layout.panels[panelId]) {
      failures.push(`Missing workspace panel: ${panelId}`);
    }
  }

  return {
    passed: failures.length === 0,
    failures,
  };
};

export const reorderWorkspacePanel = (
  layout: WorkspaceLayout,
  panelId: string,
  targetPanelId: string,
): WorkspaceLayout => {
  if (panelId === targetPanelId || !layout.panels[panelId] || !layout.panels[targetPanelId]) {
    return normalizeWorkspaceLayout(layout);
  }

  const orderedPanels = Object.values(layout.panels).sort((a, b) => a.order - b.order);
  const movingPanel = orderedPanels.find((panel) => panel.id === panelId);
  if (!movingPanel) {
    return normalizeWorkspaceLayout(layout);
  }

  const withoutMoving = orderedPanels.filter((panel) => panel.id !== panelId);
  const targetIndex = withoutMoving.findIndex((panel) => panel.id === targetPanelId);
  withoutMoving.splice(Math.max(0, targetIndex), 0, movingPanel);

  return normalizeWorkspaceLayout({
    ...layout,
    presetId: layout.presetId,
    panels: Object.fromEntries(
      withoutMoving.map((panel, index) => [
        panel.id,
        {
          ...panel,
          order: index + 1,
        },
      ]),
    ),
  });
};

export const resolveWorkspaceLayoutForViewport = (layout: WorkspaceLayout, viewport: WorkspaceViewport) => {
  const normalized = normalizeWorkspaceLayout(layout);
  const widthBudget = Math.floor(viewport.width * (viewport.width < 900 ? 0.36 : 0.32));
  const panelColumnWidth = Math.max(
    WORKSPACE_PANEL_WIDTH_POLICY.min,
    Math.min(normalized.panelColumnWidth, WORKSPACE_PANEL_WIDTH_POLICY.max, Math.max(WORKSPACE_PANEL_WIDTH_POLICY.min, widthBudget)),
  );
  const mode = viewport.width < 900 ? 'compact' : viewport.monitorCount > 1 || viewport.width >= 2560 ? 'wide' : 'standard';

  return {
    ...normalized,
    panelColumnWidth,
    mode,
    viewport,
    panelOrder: Object.values(normalized.panels)
      .sort((a, b) => a.order - b.order)
      .map((panel) => panel.id),
    openPanels: Object.values(normalized.panels)
      .filter((panel) => panel.isOpen)
      .sort((a, b) => a.order - b.order)
      .map((panel) => panel.id),
  };
};

export const materializeWorkspaceLayoutFixture = (fixture: WorkspaceLayoutFixture) => {
  const resolved = resolveWorkspaceLayoutForViewport(fixture.layout, fixture.viewport);
  const validation = validateWorkspaceLayout(fixture.layout);
  return {
    id: fixture.id,
    presetId: resolved.presetId,
    mode: resolved.mode,
    panelColumnWidth: resolved.panelColumnWidth,
    panelOrder: resolved.panelOrder,
    openPanels: resolved.openPanels,
    validation,
  };
};

export const readPersistedWorkspaceLayout = (storage?: WorkspaceLayoutStorageLike | null) => {
  const fallback = WORKSPACE_PRESETS.photo;
  if (!storage) {
    return { layout: fallback, persisted: false, validation: validateWorkspaceLayout(fallback), error: null };
  }

  const raw = storage.getItem(WORKSPACE_LAYOUT_STORAGE_KEY);
  if (!raw) {
    return { layout: fallback, persisted: false, validation: validateWorkspaceLayout(fallback), error: null };
  }

  try {
    const parsed = JSON.parse(raw) as { version?: number; layout?: WorkspaceLayout };
    if (parsed.version !== 1 || !parsed.layout) {
      throw new Error('Unsupported workspace layout version');
    }

    const layout = normalizeWorkspaceLayout(parsed.layout);
    const validation = validateWorkspaceLayout(layout);
    return {
      layout: validation.passed ? layout : fallback,
      persisted: validation.passed,
      validation,
      error: validation.passed ? null : validation.failures[0] ?? 'Workspace layout failed validation',
    };
  } catch (error) {
    return {
      layout: fallback,
      persisted: false,
      validation: validateWorkspaceLayout(fallback),
      error: error instanceof Error ? error.message : 'Workspace layout could not be loaded',
    };
  }
};

export const writePersistedWorkspaceLayout = (
  storage: WorkspaceLayoutStorageLike | null | undefined,
  layout: WorkspaceLayout,
) => {
  if (!storage) {
    return false;
  }

  storage.setItem(WORKSPACE_LAYOUT_STORAGE_KEY, JSON.stringify({ version: 1, layout: normalizeWorkspaceLayout(layout) }));
  return true;
};
