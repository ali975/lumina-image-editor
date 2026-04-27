import {
  mergeToolShortcutMap,
  type ShortcutStorageLike,
  type ShortcutValidationResult,
  type ToolShortcutMap,
  validateToolShortcutMap,
} from './shortcutPolicy.ts';
import type { ToolId } from './types.ts';

export type KeyboardLayoutPresetId = 'lumina' | 'photoshop' | 'gimp';
export type CoachMarkId = 'toolbar-shortcuts' | 'workspace-presets' | 'color-panel';

export interface KeyboardLayoutPreset {
  id: KeyboardLayoutPresetId;
  label: string;
  description: string;
  overrides: ToolShortcutMap;
}

export interface PersistedOnboardingState {
  wizardCompleted: boolean;
  dontShowAgain: boolean;
  coachMarksEnabled: boolean;
  selectedKeyboardLayout: KeyboardLayoutPresetId;
  dismissedCoachMarks: CoachMarkId[];
}

export interface OnboardingReadResult {
  state: PersistedOnboardingState;
  persisted: boolean;
  error: string | null;
}

export interface OnboardingCoachMark {
  id: CoachMarkId;
  title: string;
  message: string;
  actionLabel: string;
  target: 'toolbar' | 'panels' | 'statusbar';
}

export interface OnboardingContext {
  activeTool: ToolId;
  colorPanelOpen: boolean;
  workspacePersisted: boolean;
  shortcutsPersisted: boolean;
}

export const ONBOARDING_STORAGE_KEY = 'lumina.onboarding.v1';
const STORAGE_VERSION = 1;

export const DEFAULT_ONBOARDING_STATE: PersistedOnboardingState = {
  wizardCompleted: false,
  dontShowAgain: false,
  coachMarksEnabled: true,
  selectedKeyboardLayout: 'lumina',
  dismissedCoachMarks: [],
};

const gimpOverrides: ToolShortcutMap = {
  move: { key: 'm', display: 'M' },
  marquee: { key: 'r', display: 'R' },
  lasso: { key: 'f', display: 'F' },
  wand: { key: 'u', display: 'U' },
  crop: { key: 'c', shiftKey: true, display: 'Shift + C' },
  eyedropper: { key: 'o', display: 'O' },
  healing: { key: 'h', display: 'H' },
  brush: { key: 'p', display: 'P' },
  pencil: { key: 'n', display: 'N' },
  clone: { key: 'c', display: 'C' },
  historyBrush: { key: 'y', display: 'Y' },
  eraser: { key: 'e', shiftKey: true, display: 'Shift + E' },
  gradient: { key: 'g', display: 'G' },
  blur: { key: 'b', shiftKey: true, display: 'Shift + B' },
  dodge: { key: 'd', shiftKey: true, display: 'Shift + D' },
  pen: { key: 'b', display: 'B' },
  text: { key: 't', display: 'T' },
  rectangle: { key: 'r', shiftKey: true, display: 'Shift + R' },
  hand: { key: 'a', display: 'A' },
  zoom: { key: 'z', display: 'Z' },
};

export const KEYBOARD_LAYOUT_PRESETS: Record<KeyboardLayoutPresetId, KeyboardLayoutPreset> = {
  lumina: {
    id: 'lumina',
    label: 'Lumina',
    description: 'Uses the runtime default tool catalog shortcuts.',
    overrides: {},
  },
  photoshop: {
    id: 'photoshop',
    label: 'Photoshop-like',
    description: 'Keeps the current Photoshop-oriented single-key tool layout.',
    overrides: {},
  },
  gimp: {
    id: 'gimp',
    label: 'GIMP-like',
    description: 'Applies a curated alternative key map without shadowing editor/global shortcuts.',
    overrides: gimpOverrides,
  },
};

export const resolveKeyboardLayoutMap = (presetId: KeyboardLayoutPresetId): ToolShortcutMap => {
  const preset = KEYBOARD_LAYOUT_PRESETS[presetId];
  return mergeToolShortcutMap(preset?.overrides ?? {});
};

export const validateKeyboardLayoutPreset = (
  presetId: KeyboardLayoutPresetId,
): { preset: KeyboardLayoutPreset; map: ToolShortcutMap; validation: ShortcutValidationResult } => {
  const preset = KEYBOARD_LAYOUT_PRESETS[presetId];
  const map = resolveKeyboardLayoutMap(presetId);
  const validation = validateToolShortcutMap(map);
  return { preset, map, validation };
};

export const normalizeOnboardingState = (
  state: Partial<PersistedOnboardingState> | null | undefined,
): PersistedOnboardingState => ({
  wizardCompleted: Boolean(state?.wizardCompleted),
  dontShowAgain: Boolean(state?.dontShowAgain),
  coachMarksEnabled: state?.coachMarksEnabled !== false,
  selectedKeyboardLayout:
    state?.selectedKeyboardLayout && state.selectedKeyboardLayout in KEYBOARD_LAYOUT_PRESETS
      ? state.selectedKeyboardLayout
      : DEFAULT_ONBOARDING_STATE.selectedKeyboardLayout,
  dismissedCoachMarks: Array.from(new Set((state?.dismissedCoachMarks ?? []).filter((id): id is CoachMarkId =>
    id === 'toolbar-shortcuts' || id === 'workspace-presets' || id === 'color-panel',
  ))),
});

export const readPersistedOnboardingState = (storage?: ShortcutStorageLike | null): OnboardingReadResult => {
  if (!storage) {
    return { state: DEFAULT_ONBOARDING_STATE, persisted: false, error: null };
  }

  const raw = storage.getItem(ONBOARDING_STORAGE_KEY);
  if (!raw) {
    return { state: DEFAULT_ONBOARDING_STATE, persisted: false, error: null };
  }

  try {
    const parsed = JSON.parse(raw) as { version?: number; state?: PersistedOnboardingState };
    if (parsed.version !== STORAGE_VERSION || !parsed.state) {
      throw new Error('Unsupported onboarding state version');
    }

    return {
      state: normalizeOnboardingState(parsed.state),
      persisted: true,
      error: null,
    };
  } catch (error) {
    return {
      state: DEFAULT_ONBOARDING_STATE,
      persisted: false,
      error: error instanceof Error ? error.message : 'Onboarding state could not be loaded',
    };
  }
};

export const writePersistedOnboardingState = (
  storage: ShortcutStorageLike | null | undefined,
  state: PersistedOnboardingState,
) => {
  if (!storage) {
    return false;
  }

  storage.setItem(
    ONBOARDING_STORAGE_KEY,
    JSON.stringify({
      version: STORAGE_VERSION,
      state: normalizeOnboardingState(state),
    }),
  );
  return true;
};

export const resolveNextOnboardingCoachMark = (
  state: PersistedOnboardingState,
  context: OnboardingContext,
): OnboardingCoachMark | null => {
  if (!state.coachMarksEnabled || state.dontShowAgain || !state.wizardCompleted) {
    return null;
  }

  const dismissed = new Set(state.dismissedCoachMarks);

  if (!dismissed.has('toolbar-shortcuts') && !context.shortcutsPersisted) {
    return {
      id: 'toolbar-shortcuts',
      title: 'Keyboard layout is live',
      message: `Tool keys now follow the ${KEYBOARD_LAYOUT_PRESETS[state.selectedKeyboardLayout].label} preset. Open the shortcut overlay to edit or inspect conflicts.`,
      actionLabel: 'Open shortcuts',
      target: 'toolbar',
    };
  }

  if (!dismissed.has('workspace-presets') && !context.workspacePersisted) {
    return {
      id: 'workspace-presets',
      title: 'Workspace presets are device-local',
      message: 'Use Window > Workspace to swap Photo, Painting, and UI layouts without changing the document snapshot.',
      actionLabel: 'Got it',
      target: 'panels',
    };
  }

  if (!dismissed.has('color-panel') && (context.activeTool === 'brush' || context.activeTool === 'pencil') && !context.colorPanelOpen) {
    return {
      id: 'color-panel',
      title: 'Brush color stays in the Color panel',
      message: 'Open the Color panel from the toolbar swatches when you need to swap foreground/background or edit channels precisely.',
      actionLabel: 'Open color panel',
      target: 'panels',
    };
  }

  return null;
};

export const materializeOnboardingFixture = (fixture: {
  id: string;
  presetId: KeyboardLayoutPresetId;
  state?: Partial<PersistedOnboardingState>;
  context: OnboardingContext;
}) => {
  const state = normalizeOnboardingState({
    ...DEFAULT_ONBOARDING_STATE,
    ...fixture.state,
    selectedKeyboardLayout: fixture.presetId,
  });
  const { validation, map } = validateKeyboardLayoutPreset(fixture.presetId);
  return {
    id: fixture.id,
    selectedKeyboardLayout: state.selectedKeyboardLayout,
    validation,
    shortcutCount: Object.values(map).filter(Boolean).length,
    coachMark: resolveNextOnboardingCoachMark(state, fixture.context),
  };
};
