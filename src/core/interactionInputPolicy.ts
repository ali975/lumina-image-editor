export type PointerDeviceKind = 'mouse' | 'pen' | 'touch' | 'unknown';
export type SelectionModifierMode = 'replace' | 'add' | 'toggle';

export interface PointerModifierInput {
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  pointerType?: string;
  pressure?: number;
}

export const INTERACTION_INPUT_POLICY = {
  selectionModifiers: [
    { modifier: 'none', mode: 'replace', runtimeFlags: { appendSelection: false, toggleSelection: false } },
    { modifier: 'Shift', mode: 'add', runtimeFlags: { appendSelection: true, toggleSelection: false } },
    { modifier: 'Ctrl/Cmd', mode: 'toggle', runtimeFlags: { appendSelection: false, toggleSelection: true } },
  ],
  pointerDevices: [
    { kind: 'mouse', pressure: 'uses browser pointer pressure when present, otherwise falls back to full pressure' },
    { kind: 'pen', pressure: 'uses pointer pressure for brush and retouch strokes' },
    { kind: 'touch', pressure: 'accepted as a pointer source, but no gesture-only parity is claimed yet' },
  ],
  accessibilityFallbacks: [
    'Toolbar buttons remain clickable for every runtime tool in the baseline catalog.',
    'Shortcut overlay lists only currently wired tool shortcuts.',
    'Selection combine mode is visible in the status bar.',
  ],
  highDpiHitTesting: 'Canvas coordinates are resolved from client coordinates and viewport zoom before engine hit testing.',
} as const;

export const normalizePointerDeviceKind = (pointerType?: string): PointerDeviceKind => {
  if (pointerType === 'mouse' || pointerType === 'pen' || pointerType === 'touch') {
    return pointerType;
  }

  return 'unknown';
};

export const normalizePointerPressure = (pressure?: number) => {
  if (typeof pressure !== 'number' || !Number.isFinite(pressure) || pressure <= 0) {
    return 1;
  }

  return Math.max(0, Math.min(1, pressure));
};

export const resolveSelectionModifierMode = (
  input: Pick<PointerModifierInput, 'shiftKey' | 'ctrlKey' | 'metaKey'>,
): SelectionModifierMode => {
  if (input.ctrlKey || input.metaKey) {
    return 'toggle';
  }

  if (input.shiftKey) {
    return 'add';
  }

  return 'replace';
};

export const resolvePointerInteractionModifiers = (input: PointerModifierInput) => {
  const selectionMode = resolveSelectionModifierMode(input);
  return {
    appendSelection: selectionMode === 'add',
    toggleSelection: selectionMode === 'toggle',
    altKey: input.altKey,
    pressure: normalizePointerPressure(input.pressure),
    pointerKind: normalizePointerDeviceKind(input.pointerType),
    selectionMode,
  };
};
