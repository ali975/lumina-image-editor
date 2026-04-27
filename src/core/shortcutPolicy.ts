import {
  TOOL_BASELINE_CATALOG,
  getToolCatalogEntry,
  isToolRuntimeSupported,
  type ToolShortcut,
} from './toolBaselineCatalog.ts';
import type { ToolId } from './types.ts';

export const TOOL_SHORTCUT_STORAGE_KEY = 'lumina.tool-shortcuts.v1';

export interface ShortcutBinding {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  display: string;
}

export type ToolShortcutMap = Partial<Record<ToolId, ShortcutBinding | null>>;

export interface ShortcutValidationFailure {
  id: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface ShortcutValidationResult {
  passed: boolean;
  failures: ShortcutValidationFailure[];
}

export interface PersistedShortcutReadResult {
  map: ToolShortcutMap;
  validation: ShortcutValidationResult;
  persisted: boolean;
  error: string | null;
}

export interface ShortcutStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const RESERVED_SHORTCUTS: ReadonlyArray<{
  id: string;
  scope: 'global' | 'editor';
  label: string;
  shortcut: ShortcutBinding;
}> = [
  { id: 'edit.undo', scope: 'global', label: 'Undo', shortcut: { key: 'z', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + Z' } },
  { id: 'edit.redo', scope: 'global', label: 'Redo', shortcut: { key: 'z', shiftKey: true, ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + Shift + Z' } },
  { id: 'file.saveProject', scope: 'global', label: 'Save Session Snapshot', shortcut: { key: 's', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + S' } },
  { id: 'select.selectAll', scope: 'global', label: 'Select All', shortcut: { key: 'a', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + A' } },
  { id: 'select.clearSelection', scope: 'global', label: 'Deselect', shortcut: { key: 'd', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + D' } },
  { id: 'select.invertSelection', scope: 'global', label: 'Invert Selection', shortcut: { key: 'i', shiftKey: true, ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + Shift + I' } },
  { id: 'view.zoomIn.plus', scope: 'global', label: 'Zoom In', shortcut: { key: '+', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + +' } },
  { id: 'view.zoomIn.equals', scope: 'global', label: 'Zoom In', shortcut: { key: '=', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + =' } },
  { id: 'view.zoomOut', scope: 'global', label: 'Zoom Out', shortcut: { key: '-', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + -' } },
  { id: 'view.actualPixels', scope: 'global', label: 'Actual Pixels', shortcut: { key: '0', ctrlKey: true, metaKey: true, display: 'Ctrl/Cmd + 0' } },
  { id: 'help.showShortcuts.question', scope: 'global', label: 'Shortcuts Overlay', shortcut: { key: '?', display: '?' } },
  { id: 'help.showShortcuts.f1', scope: 'global', label: 'Shortcuts Overlay', shortcut: { key: 'f1', display: 'F1' } },
  { id: 'quickMask.toggle', scope: 'editor', label: 'Quick Mask', shortcut: { key: 'q', display: 'Q' } },
  { id: 'temporaryHand', scope: 'editor', label: 'Temporary Hand Tool', shortcut: { key: ' ', display: 'Hold Space' } },
  { id: 'deleteLayer', scope: 'editor', label: 'Delete Layer', shortcut: { key: 'delete', display: 'Delete' } },
  { id: 'commitContext', scope: 'editor', label: 'Apply Crop / Commit Path', shortcut: { key: 'enter', display: 'Enter' } },
  { id: 'cancelContext', scope: 'editor', label: 'Cancel Crop / Cancel Path', shortcut: { key: 'escape', display: 'Esc' } },
  { id: 'brushSize.down', scope: 'editor', label: 'Brush Size Down', shortcut: { key: '[', display: '[' } },
  { id: 'brushSize.up', scope: 'editor', label: 'Brush Size Up', shortcut: { key: ']', display: ']' } },
];

const STORAGE_VERSION = 1;
const MODIFIER_ONLY_KEYS = new Set(['shift', 'control', 'meta', 'alt']);

const createDisplay = (shortcut: Pick<ShortcutBinding, 'key' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>) => {
  const parts: string[] = [];
  if (shortcut.ctrlKey || shortcut.metaKey) {
    parts.push('Ctrl/Cmd');
  }
  if (shortcut.altKey) {
    parts.push('Alt');
  }
  if (shortcut.shiftKey) {
    parts.push('Shift');
  }

  const keyDisplay = shortcut.key === ' ' ? 'Space' : shortcut.key.length === 1 ? shortcut.key.toUpperCase() : shortcut.key.toUpperCase();
  parts.push(keyDisplay);
  return parts.join(' + ');
};

const bindingFromToolShortcut = (shortcut: ToolShortcut): ShortcutBinding => ({
  key: shortcut.key.toLowerCase(),
  ...(shortcut.shiftKey ? { shiftKey: true } : {}),
  display: shortcut.display,
});

export const normalizeShortcutBinding = (
  shortcut: Omit<ShortcutBinding, 'display'> | ShortcutBinding,
): ShortcutBinding => {
  const key = shortcut.key.length === 1 ? shortcut.key.toLowerCase() : shortcut.key.toLowerCase();
  const normalized: Omit<ShortcutBinding, 'display'> = { key };
  if (shortcut.shiftKey) {
    normalized.shiftKey = true;
  }
  if (shortcut.ctrlKey) {
    normalized.ctrlKey = true;
  }
  if (shortcut.metaKey) {
    normalized.metaKey = true;
  }
  if (shortcut.altKey) {
    normalized.altKey = true;
  }
  const display = 'display' in shortcut ? shortcut.display : null;

  return {
    ...normalized,
    display: display || createDisplay(normalized),
  };
};

export const shortcutBindingFromKeyboardEvent = (event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>) => {
  const key = event.key.toLowerCase();
  if (MODIFIER_ONLY_KEYS.has(key)) {
    return null;
  }

  return normalizeShortcutBinding({
    key,
    shiftKey: event.shiftKey,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
  });
};

export const createDefaultToolShortcutMap = (): ToolShortcutMap =>
  Object.fromEntries(
    TOOL_BASELINE_CATALOG.flatMap((entry) =>
      entry.defaultShortcut && isToolRuntimeSupported(entry.id)
        ? [[entry.id, bindingFromToolShortcut(entry.defaultShortcut)]]
        : [],
    ),
  ) as ToolShortcutMap;

export const shortcutSignature = (shortcut: ShortcutBinding) =>
  [
    shortcut.ctrlKey || shortcut.metaKey ? 'mod' : '',
    shortcut.altKey ? 'alt' : '',
    shortcut.shiftKey ? 'shift' : '',
    shortcut.key.toLowerCase(),
  ]
    .filter(Boolean)
    .join('+');

export const mergeToolShortcutMap = (overrides?: ToolShortcutMap | null): ToolShortcutMap => {
  const defaults = createDefaultToolShortcutMap();
  if (!overrides) {
    return defaults;
  }

  const merged: ToolShortcutMap = { ...defaults };
  for (const [toolId, shortcut] of Object.entries(overrides) as Array<[ToolId, ShortcutBinding | null]>) {
    if (shortcut === null) {
      merged[toolId] = null;
      continue;
    }

    merged[toolId] = normalizeShortcutBinding(shortcut);
  }

  return merged;
};

const validateSingleToolShortcut = (toolId: ToolId, shortcut: ShortcutBinding | null | undefined) => {
  const failures: ShortcutValidationFailure[] = [];
  if (!shortcut) {
    return failures;
  }

  if (!isToolRuntimeSupported(toolId)) {
    failures.push({
      id: `${toolId}.unsupported-shortcut`,
      severity: 'error',
      message: `${getToolCatalogEntry(toolId).label} is not currently runtime-supported and cannot receive a shortcut.`,
    });
  }

  if (shortcut.ctrlKey || shortcut.metaKey || shortcut.altKey) {
    failures.push({
      id: `${toolId}.unsupported-modifier`,
      severity: 'error',
      message: `${getToolCatalogEntry(toolId).label} tool shortcuts currently support plain keys or Shift variants only.`,
    });
  }

  if (!shortcut.key || MODIFIER_ONLY_KEYS.has(shortcut.key.toLowerCase())) {
    failures.push({
      id: `${toolId}.invalid-key`,
      severity: 'error',
      message: `${getToolCatalogEntry(toolId).label} shortcut must use a non-modifier key.`,
    });
  }

  return failures;
};

export const validateToolShortcutMap = (map: ToolShortcutMap): ShortcutValidationResult => {
  const failures: ShortcutValidationFailure[] = [];
  const seenToolShortcuts = new Map<string, ToolId>();
  const reservedBySignature = new Map(RESERVED_SHORTCUTS.map((entry) => [shortcutSignature(entry.shortcut), entry]));

  for (const entry of TOOL_BASELINE_CATALOG) {
    const toolId = entry.id;
    const shortcut = map[toolId] ?? null;
    failures.push(...validateSingleToolShortcut(toolId, shortcut));
    if (!shortcut) {
      continue;
    }

    const signature = shortcutSignature(shortcut);
    const existingTool = seenToolShortcuts.get(signature);
    if (existingTool) {
      failures.push({
        id: `${toolId}.duplicate-tool-shortcut`,
        severity: 'error',
        message: `${getToolCatalogEntry(toolId).label} conflicts with ${getToolCatalogEntry(existingTool).label} on ${shortcut.display}.`,
      });
    }
    seenToolShortcuts.set(signature, toolId);

    const reserved = reservedBySignature.get(signature);
    if (reserved) {
      failures.push({
        id: `${toolId}.reserved-shortcut`,
        severity: 'error',
        message: `${getToolCatalogEntry(toolId).label} conflicts with ${reserved.scope} shortcut "${reserved.label}" on ${reserved.shortcut.display}.`,
      });
    }
  }

  return {
    passed: failures.every((failure) => failure.severity !== 'error'),
    failures,
  };
};

export const resolveToolShortcutFromMap = (
  map: ToolShortcutMap,
  input: { key: string; shiftKey?: boolean },
): ToolId | null => {
  const key = input.key.toLowerCase();
  const matchingEntries = TOOL_BASELINE_CATALOG.filter((entry) => {
    const shortcut = map[entry.id];
    return isToolRuntimeSupported(entry.id) && shortcut && shortcut.key.toLowerCase() === key;
  });

  const shiftedEntry = matchingEntries.find((entry) => map[entry.id]?.shiftKey);
  if (input.shiftKey && shiftedEntry) {
    return shiftedEntry.id;
  }

  const unshiftedEntry = matchingEntries.find((entry) => !map[entry.id]?.shiftKey);
  return unshiftedEntry?.id ?? null;
};

export const getToolShortcutBinding = (map: ToolShortcutMap, toolId: ToolId) => map[toolId] ?? null;

export const resolveToolShortcutRows = (map: ToolShortcutMap) =>
  TOOL_BASELINE_CATALOG.flatMap((entry) => {
    const shortcut = getToolShortcutBinding(map, entry.id);
    return isToolRuntimeSupported(entry.id) && shortcut
      ? [{ toolId: entry.id, label: entry.label, shortcut: shortcut.display }]
      : [];
  });

export const readPersistedToolShortcutMap = (storage?: ShortcutStorageLike | null): PersistedShortcutReadResult => {
  const defaultMap = createDefaultToolShortcutMap();
  if (!storage) {
    return {
      map: defaultMap,
      validation: validateToolShortcutMap(defaultMap),
      persisted: false,
      error: null,
    };
  }

  const raw = storage.getItem(TOOL_SHORTCUT_STORAGE_KEY);
  if (!raw) {
    return {
      map: defaultMap,
      validation: validateToolShortcutMap(defaultMap),
      persisted: false,
      error: null,
    };
  }

  try {
    const parsed = JSON.parse(raw) as { version?: number; overrides?: ToolShortcutMap };
    if (parsed.version !== STORAGE_VERSION) {
      throw new Error('Unsupported shortcut map version');
    }

    const map = mergeToolShortcutMap(parsed.overrides);
    const validation = validateToolShortcutMap(map);
    return {
      map: validation.passed ? map : defaultMap,
      validation,
      persisted: validation.passed,
      error: validation.passed ? null : validation.failures[0]?.message ?? 'Shortcut map failed validation',
    };
  } catch (error) {
    return {
      map: defaultMap,
      validation: validateToolShortcutMap(defaultMap),
      persisted: false,
      error: error instanceof Error ? error.message : 'Shortcut map could not be loaded',
    };
  }
};

export const writePersistedToolShortcutMap = (storage: ShortcutStorageLike | null | undefined, map: ToolShortcutMap) => {
  if (!storage) {
    return false;
  }

  storage.setItem(
    TOOL_SHORTCUT_STORAGE_KEY,
    JSON.stringify({
      version: STORAGE_VERSION,
      overrides: map,
    }),
  );
  return true;
};

export const clearPersistedToolShortcutMap = (storage: ShortcutStorageLike | null | undefined) => {
  storage?.removeItem(TOOL_SHORTCUT_STORAGE_KEY);
};
