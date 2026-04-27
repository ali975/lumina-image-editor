import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AUTOSAVE_IDLE_DELAY_MS } from '../../core/autosave';
import { executeAppCommand } from '../../core/commandRegistry';
import { installGlobalCrashHandlers } from '../../core/crashRecovery';
import { createFrameBudgetTracker } from '../../core/frameBudget';
import { KEYBOARD_LAYOUT_PRESETS, resolveNextOnboardingCoachMark } from '../../core/onboardingPolicy';
import {
  resolveToolShortcutFromMap,
  resolveToolShortcutRows,
  shortcutBindingFromKeyboardEvent,
} from '../../core/shortcutPolicy';
import type { ToolId } from '../../core/types';
import { MenuBar } from './MenuBar';
import { Toolbar } from './Toolbar';
import { OptionsBar } from './OptionsBar';
import { Workspace } from './Workspace';
import { PanelsArea } from './PanelsArea';
import { StatusBar } from './StatusBar';
import { setSessionPromptHandler, useEditorStore } from '../../store/editorStore';
import { desktopBridge } from '../../native/desktopBridge';

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return target.isContentEditable || Boolean(target.closest('input, textarea, select, [contenteditable]'));
};

export const AppShell: React.FC = () => {
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [shortcutCaptureTool, setShortcutCaptureTool] = useState<ToolId | null>(null);
  const [dontShowOnboardingAgain, setDontShowOnboardingAgain] = useState(
    () => useEditorStore.getState().onboarding.state.dontShowAgain,
  );
  const [pendingClose, setPendingClose] = useState<
    | { kind: 'document'; documentId: string; documentName: string }
    | { kind: 'app'; dirtyCount: number }
    | { kind: 'replace'; dirtyCount: number; targetLabel: string }
    | null
  >(null);
  const {
    activeDocumentId,
    activeTool,
    brush,
    documents,
    autosave,
    anchorFloatingSelection,
    deleteLayer,
    saveProject,
    closeDocument,
    setActiveTool,
    setToolShortcut,
    resetToolShortcuts,
    applyKeyboardLayoutPreset,
    setBrushSettings,
    setPerformanceMetrics,
    writeRecoverySnapshot,
    refreshRecoverySnapshots,
    restoreRecoverySnapshot,
    dismissRecoverySnapshot,
    completeOnboarding,
    dismissCoachMark,
    commitPendingCrop,
    cancelPendingCrop,
    toggleQuickMask,
    commitPendingPath,
    clearPendingPath,
    shortcutSettings,
    onboarding,
    panels,
    togglePanel,
    workspaceLayout,
  } = useEditorStore();
  const activeDocument = documents.find((document) => document.id === activeDocumentId);
  const shortcutRows = resolveToolShortcutRows(shortcutSettings.toolShortcuts);
  const keyboardLayoutPresets = Object.values(KEYBOARD_LAYOUT_PRESETS).map((preset) => ({
    ...preset,
    validation: preset.id === onboarding.state.selectedKeyboardLayout ? onboarding.presetValidation : null,
  }));
  const coachMark = resolveNextOnboardingCoachMark(onboarding.state, {
    activeTool,
    colorPanelOpen: panels.color.isOpen,
    workspacePersisted: workspaceLayout.persisted,
    shortcutsPersisted: shortcutSettings.persisted,
  });
  const dirtyDocumentCount = documents.filter((document) => document.dirty).length;
  const hasActiveInteraction = documents.some((document) => document.interactionMode !== 'idle');
  const requestDocumentCloseRef = useRef<(documentId: string) => void>(() => {});
  const requestAppCloseRef = useRef<() => void>(() => {});
  const temporaryToolRef = useRef<null | typeof activeTool>(null);
  const documentsRef = useRef(documents);
  const saveProjectRef = useRef(saveProject);
  const closeDocumentRef = useRef(closeDocument);
  const allowBeforeUnloadRef = useRef(false);
  const closeDecisionResolverRef = useRef<((action: 'save' | 'discard' | 'cancel') => void) | null>(null);
  const closeDecisionPromiseRef = useRef<Promise<'save' | 'discard' | 'cancel'> | null>(null);

  useEffect(() => {
    void refreshRecoverySnapshots();
  }, [refreshRecoverySnapshots]);

  useEffect(() => installGlobalCrashHandlers(() => {
    const currentDocuments = documentsRef.current;
    const currentActiveDocument = currentDocuments.find((document) => document.id === activeDocumentId);
    return {
      documentCount: currentDocuments.length,
      activeDocumentName: currentActiveDocument?.name ?? null,
      layerNames: currentActiveDocument?.layers.map((layer) => layer.name) ?? [],
    };
  }), [activeDocumentId]);

  useEffect(() => {
    const tracker = createFrameBudgetTracker();
    let frameHandle = 0;
    let lastPublishedAt = 0;

    const measureFrame = (timestamp: number) => {
      const stats = tracker.recordFrame(timestamp);
      if (stats && timestamp - lastPublishedAt >= 250) {
        lastPublishedAt = timestamp;
        setPerformanceMetrics({
          lastFrameMs: stats.lastFrameMs,
          averageFrameMs: stats.averageFrameMs,
          jankCount: stats.jankCount,
          longFrameCount: stats.longFrameCount,
        });
      }

      frameHandle = window.requestAnimationFrame(measureFrame);
    };

    frameHandle = window.requestAnimationFrame(measureFrame);
    return () => window.cancelAnimationFrame(frameHandle);
  }, [setPerformanceMetrics]);

  useEffect(() => {
    if (dirtyDocumentCount === 0 || hasActiveInteraction) {
      return;
    }

    const autosaveHandle = window.setTimeout(() => {
      void writeRecoverySnapshot();
    }, AUTOSAVE_IDLE_DELAY_MS);

    return () => window.clearTimeout(autosaveHandle);
  }, [dirtyDocumentCount, documents, hasActiveInteraction, writeRecoverySnapshot]);

  useEffect(() => {
    documentsRef.current = documents;
  }, [documents]);

  useEffect(() => {
    saveProjectRef.current = saveProject;
    closeDocumentRef.current = closeDocument;
  }, [closeDocument, saveProject]);

  const requestCloseDecision = useCallback(
    (request: NonNullable<typeof pendingClose>) => {
      if (closeDecisionPromiseRef.current) {
        setPendingClose((current) => current ?? request);
        return closeDecisionPromiseRef.current;
      }

      const decision = new Promise<'save' | 'discard' | 'cancel'>((resolve) => {
        closeDecisionResolverRef.current = (action) => {
          closeDecisionResolverRef.current = null;
          closeDecisionPromiseRef.current = null;
          setPendingClose(null);
          resolve(action);
        };
      });

      closeDecisionPromiseRef.current = decision;
      setPendingClose(request);
      return decision;
    },
    [setPendingClose],
  );

  useEffect(() => {
    requestDocumentCloseRef.current = (documentId: string) => {
      const targetDocument = documentsRef.current.find((document) => document.id === documentId);
      if (!targetDocument) {
        return;
      }

      if (!targetDocument.dirty) {
        closeDocumentRef.current(documentId);
        return;
      }

      void (async () => {
        const action = await requestCloseDecision({
          kind: 'document',
          documentId,
          documentName: targetDocument.name,
        });

        if (action === 'cancel') {
          return;
        }

        if (action === 'save') {
          const saved = await saveProjectRef.current({ documentIds: [documentId] });
          if (!saved) {
            return;
          }
        }

        closeDocumentRef.current(documentId);
      })();
    };

    requestAppCloseRef.current = () => {
      void desktopBridge.requestWindowClose();
    };
  }, [requestCloseDecision]);

  useEffect(() => {
    setSessionPromptHandler(async ({ dirtyDocuments, targetLabel }) =>
      requestCloseDecision({
        kind: 'replace',
        dirtyCount: dirtyDocuments.length,
        targetLabel,
      }),
    );

    return () => {
      setSessionPromptHandler(null);
    };
  }, [requestCloseDecision]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }

      if (showShortcuts && shortcutCaptureTool) {
        event.preventDefault();
        if (event.key === 'Escape') {
          setShortcutCaptureTool(null);
          return;
        }

        const shortcut = shortcutBindingFromKeyboardEvent(event);
        if (!shortcut) {
          return;
        }

        if (setToolShortcut(shortcutCaptureTool, shortcut)) {
          setShortcutCaptureTool(null);
        }
        return;
      }

      const modifier = event.ctrlKey || event.metaKey;
      const isBrushFamilyTool =
        activeTool === 'brush' ||
        activeTool === 'pencil' ||
        activeTool === 'eraser' ||
        activeTool === 'clone' ||
        activeTool === 'healing' ||
        activeTool === 'blur' ||
        activeTool === 'dodge' ||
        activeTool === 'historyBrush';

      if (modifier && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          void executeAppCommand('edit.redo');
        } else {
          void executeAppCommand('edit.undo');
        }
      }

      if (modifier && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        void executeAppCommand('select.selectAll');
      }

      if (modifier && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        void executeAppCommand('select.clearSelection');
      }

      if (modifier && event.shiftKey && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        void executeAppCommand('select.invertSelection');
      }

      if (modifier && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void executeAppCommand('file.saveProject');
      }

      if (modifier && event.key === 'Enter') {
        if (activeDocument?.layers.find((layer) => layer.id === activeDocument.activeLayerId)?.isFloatingSelection) {
          event.preventDefault();
          void anchorFloatingSelection();
        }
      }

      if (modifier && (event.key === '+' || event.key === '=')) {
        event.preventDefault();
        void executeAppCommand('view.zoomIn');
      }

      if (modifier && event.key === '-') {
        event.preventDefault();
        void executeAppCommand('view.zoomOut');
      }

      if (modifier && event.key === '0') {
        event.preventDefault();
        void executeAppCommand('view.actualPixels');
      }

      if (!modifier && event.key.toLowerCase() === 'q') {
        event.preventDefault();
        toggleQuickMask();
      }

      if (!modifier && event.code === 'Space' && !event.repeat) {
        event.preventDefault();
        if (temporaryToolRef.current === null) {
          temporaryToolRef.current = activeTool;
        }
        if (activeTool !== 'hand') {
          setActiveTool('hand');
        }
        return;
      }

      if (!modifier && !event.altKey) {
        if (isBrushFamilyTool) {
          const isDecreaseKey = event.key === '[' || event.key === '{';
          const isIncreaseKey = event.key === ']' || event.key === '}';
          if (isDecreaseKey || isIncreaseKey) {
            event.preventDefault();
            if (event.shiftKey && (activeTool === 'brush' || activeTool === 'eraser')) {
              const hardnessDelta = isIncreaseKey ? 25 : -25;
              setBrushSettings({ hardness: brush.hardness + hardnessDelta });
            } else if (activeTool !== 'pencil') {
              const sizeStep = brush.size >= 200 ? 25 : brush.size >= 80 ? 10 : brush.size >= 20 ? 5 : 1;
              setBrushSettings({ size: brush.size + (isIncreaseKey ? sizeStep : -sizeStep) });
            }
            return;
          }
        }

        const toolShortcut = resolveToolShortcutFromMap(shortcutSettings.toolShortcuts, {
          key: event.key,
          shiftKey: event.shiftKey,
        });
        if (toolShortcut) {
          event.preventDefault();
          setActiveTool(toolShortcut);
          return;
        }
      }

      if (activeTool === 'crop' && activeDocument?.cropPreview && event.key === 'Enter') {
        event.preventDefault();
        commitPendingCrop();
      }

      if (activeTool === 'pen' && activeDocument?.pendingPath && event.key === 'Enter') {
        event.preventDefault();
        commitPendingPath();
      }

      if (event.key === '?' || event.key === 'F1') {
        event.preventDefault();
        setShowShortcuts((current) => !current);
      }

      if (event.key === 'Escape') {
        if (activeTool === 'crop' && activeDocument?.cropPreview) {
          event.preventDefault();
          cancelPendingCrop();
          return;
        }

        if (activeTool === 'pen' && activeDocument?.pendingPath) {
          event.preventDefault();
          clearPendingPath();
          return;
        }

        setShowShortcuts(false);
      }

      if (event.key === 'Delete' && activeDocumentId) {
        event.preventDefault();
        deleteLayer(activeDocumentId);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }

      if (event.code !== 'Space') {
        return;
      }

      if (temporaryToolRef.current !== null) {
        const restoreTool = temporaryToolRef.current;
        temporaryToolRef.current = null;
        setActiveTool(restoreTool);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    activeDocument,
    activeDocumentId,
    activeTool,
    anchorFloatingSelection,
    cancelPendingCrop,
    clearPendingPath,
    commitPendingCrop,
    commitPendingPath,
    deleteLayer,
    brush,
    setActiveTool,
    setToolShortcut,
    setBrushSettings,
    shortcutCaptureTool,
    shortcutSettings.toolShortcuts,
    showShortcuts,
    toggleQuickMask,
  ]);

  useEffect(() => {
    const handleShowShortcuts = () => {
      setShowShortcuts(true);
    };
    const handleOpenOnboarding = () => {
      setDontShowOnboardingAgain(onboarding.state.dontShowAgain);
      useEditorStore.getState().reopenOnboarding();
    };
    const handleRequestCloseDocument = (event: Event) => {
      const detail = (event as CustomEvent<{ documentId?: string }>).detail;
      if (!detail?.documentId) {
        return;
      }

      requestDocumentCloseRef.current(detail.documentId);
    };
    const handleRequestAppClose = () => {
      requestAppCloseRef.current();
    };

    window.addEventListener('lumina:show-shortcuts', handleShowShortcuts);
    window.addEventListener('lumina:open-onboarding', handleOpenOnboarding);
    window.addEventListener('lumina:request-close-document', handleRequestCloseDocument as EventListener);
    window.addEventListener('lumina:request-app-close', handleRequestAppClose);
    return () => {
      window.removeEventListener('lumina:show-shortcuts', handleShowShortcuts);
      window.removeEventListener('lumina:open-onboarding', handleOpenOnboarding);
      window.removeEventListener('lumina:request-close-document', handleRequestCloseDocument as EventListener);
      window.removeEventListener('lumina:request-app-close', handleRequestAppClose);
    };
  }, [onboarding.state.dontShowAgain]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowBeforeUnloadRef.current) {
        return;
      }

      if (documents.some((document) => document.dirty)) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [documents]);

  useEffect(() => {
    let isDisposed = false;
    let unlisten: (() => void) | null = null;
    let isForceClosing = false;

    const finalizeWindowClose = async () => {
      allowBeforeUnloadRef.current = true;
      isForceClosing = true;
      try {
        await desktopBridge.requestWindowClose();
      } catch (error) {
        // Recover from failed native close so future close attempts keep working.
        isForceClosing = false;
        allowBeforeUnloadRef.current = false;
        console.error('Failed to close window:', error);
      }
    };

    void desktopBridge.listenForCloseRequest(async (event) => {
      if (isForceClosing) {
        return; // Bypass preventDefault to allow the natural close to proceed
      }

      // ALWAYS prevent the default close immediately so we can handle it ourselves.
      // If we don't do this, the event is consumed before the async dialog resolves.
      event.preventDefault();

      const latestDirtyDocuments = documentsRef.current.filter((document) => document.dirty);
      if (latestDirtyDocuments.length === 0) {
        // No dirty documents — force close immediately
        await finalizeWindowClose();
        return;
      }

      const action = await requestCloseDecision({
        kind: 'app',
        dirtyCount: latestDirtyDocuments.length,
      });

      if (action === 'cancel') {
        // User chose cancel — do nothing, keep the app open
        return;
      }

      if (action === 'save') {
        const saved = await saveProjectRef.current({
          documentIds: latestDirtyDocuments.map((document) => document.id),
        });
        if (!saved) {
          // Save was cancelled or failed — keep the app open
          return;
        }
      }

      // User chose discard, or save succeeded — force close the window
      await finalizeWindowClose();
    }).then((cleanup) => {
      if (isDisposed) {
        cleanup();
        return;
      }

      unlisten = cleanup;
    });

    return () => {
      isDisposed = true;
      unlisten?.();
    };
  }, [requestCloseDecision]);

  const resolvePendingClose = useCallback((action: 'save' | 'discard' | 'cancel') => {
    if (!pendingClose) {
      return;
    }

    closeDecisionResolverRef.current?.(action);
  }, [pendingClose]);

  return (
    <div className="flex flex-col h-screen w-screen bg-ui-900 text-gray-300 overflow-hidden text-sm">
      <MenuBar />
      <OptionsBar />
      
      <div className="flex flex-1 overflow-hidden">
        <Toolbar />
        <Workspace />
        <PanelsArea />
      </div>
      
      <StatusBar />

      {showShortcuts && (
        <div className="absolute inset-0 z-40 bg-black/55 flex items-center justify-center p-8">
          <div className="w-full max-w-3xl rounded-2xl border border-ui-700 bg-ui-900/95 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-ui-700">
              <div>
                <h2 className="text-sm tracking-[0.18em] text-white">KEYBOARD SHORTCUTS</h2>
                <p className="text-xs text-gray-400 mt-1">Press `?`, `F1`, or `Esc` to close</p>
              </div>
              <button
                onClick={() => setShowShortcuts(false)}
                className="px-3 py-1 rounded bg-ui-800 hover:bg-ui-700 text-xs text-gray-300"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
              {[
                ['Undo', 'Ctrl/Cmd + Z'],
                ['Redo', 'Ctrl/Cmd + Shift + Z'],
                ['Save Session Snapshot', 'Ctrl/Cmd + S'],
                ['Select All', 'Ctrl/Cmd + A'],
                ['Deselect', 'Ctrl/Cmd + D'],
                ['Invert Selection', 'Ctrl/Cmd + Shift + I'],
                ['Zoom In', 'Ctrl/Cmd + +'],
                ['Zoom Out', 'Ctrl/Cmd + -'],
                ['Actual Pixels', 'Ctrl/Cmd + 0'],
                ...shortcutRows.map((row) => [row.label, row.shortcut]),
                ['Brush Size', '[ or ]'],
                ['Brush Hardness', 'Shift + [ or ]'],
                ['Temporary Hand Tool', 'Hold Space'],
                ['Quick Mask', 'Q'],
                ['Apply Crop', 'Enter (while crop preview is active)'],
                ['Cancel Crop', 'Esc (while crop preview is active)'],
                ['Commit Path', 'Enter (while path is active)'],
                ['Cancel Path', 'Esc (while path is active)'],
                ['Delete Layer', 'Delete'],
                ['Shortcuts Overlay', '? or F1'],
              ].map(([label, shortcut]) => (
                <div key={label} className="flex items-center justify-between px-5 py-3 border-b border-ui-800 text-xs">
                  <span className="text-gray-300">{label}</span>
                  <span className="font-mono text-ui-400">{shortcut}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-ui-700 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs tracking-[0.16em] text-white">TOOL SHORTCUTS</h3>
                  <p className="text-xs text-gray-400 mt-1">
                    {shortcutSettings.persisted ? 'Custom shortcut map is saved on this device.' : 'Using default tool shortcuts.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetToolShortcuts();
                    setShortcutCaptureTool(null);
                  }}
                  className="px-3 py-1 rounded bg-ui-800 hover:bg-ui-700 text-xs text-gray-300"
                >
                  Reset
                </button>
              </div>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2">
                {keyboardLayoutPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyKeyboardLayoutPreset(preset.id)}
                    className={`rounded border px-3 py-2 text-left transition-colors ${
                      onboarding.state.selectedKeyboardLayout === preset.id
                        ? 'border-ui-400 bg-ui-800 text-white'
                        : 'border-ui-800 bg-ui-950 text-gray-300 hover:bg-ui-800'
                    }`}
                    title={preset.description}
                  >
                    <div className="text-xs font-semibold">{preset.label}</div>
                    <div className="mt-1 text-[11px] text-gray-400">{preset.description}</div>
                    <div className="mt-2 text-[10px] uppercase tracking-[0.16em] text-ui-300">
                      {(preset.validation?.failures.length ?? 0)} conflicts
                    </div>
                  </button>
                ))}
              </div>
              {shortcutSettings.lastError && (
                <p className="mt-3 text-xs text-rose-300">{shortcutSettings.lastError}</p>
              )}
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                {shortcutRows.map((row) => (
                  <div key={row.toolId} className="flex items-center justify-between gap-3 rounded border border-ui-800 px-3 py-2">
                    <span className="text-xs text-gray-300 truncate">{row.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-ui-400">{row.shortcut}</span>
                      <button
                        type="button"
                        onClick={() => setShortcutCaptureTool(row.toolId)}
                        className="px-2 py-1 rounded bg-ui-800 hover:bg-ui-700 text-xs text-gray-300"
                      >
                        {shortcutCaptureTool === row.toolId ? 'Press key' : 'Edit'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {onboarding.wizardOpen && (
        <div className="absolute inset-0 z-50 bg-black/65 flex items-center justify-center p-6">
          <div className="w-full max-w-2xl rounded-2xl border border-ui-700 bg-ui-900 shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-ui-700">
              <h2 className="text-sm tracking-[0.18em] text-white">WELCOME TO LUMINA</h2>
              <p className="mt-2 text-xs leading-5 text-gray-400">
                Choose a keyboard layout preset for tool switching. You can edit it later from the shortcuts overlay.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-6">
              {Object.values(KEYBOARD_LAYOUT_PRESETS).map((preset) => {
                const isSelected = onboarding.state.selectedKeyboardLayout === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyKeyboardLayoutPreset(preset.id)}
                    className={`rounded-lg border px-4 py-4 text-left transition-colors ${
                      isSelected
                        ? 'border-ui-400 bg-ui-800 text-white'
                        : 'border-ui-800 bg-ui-950 text-gray-300 hover:bg-ui-800'
                    }`}
                  >
                    <div className="text-sm font-semibold">{preset.label}</div>
                    <div className="mt-2 text-xs text-gray-400">{preset.description}</div>
                  </button>
                );
              })}
            </div>
            <div className="border-t border-ui-700 px-6 py-4 bg-ui-950/70">
              <div className="flex items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-xs text-gray-400">
                  <input
                    type="checkbox"
                    checked={dontShowOnboardingAgain}
                    onChange={(event) => setDontShowOnboardingAgain(event.target.checked)}
                    className="accent-ui-500"
                  />
                  Don&apos;t show again
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => completeOnboarding({ dontShowAgain: dontShowOnboardingAgain })}
                    className="px-3 py-1.5 rounded border border-ui-700 text-xs text-gray-300 hover:bg-ui-800"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={() => completeOnboarding({ dontShowAgain: dontShowOnboardingAgain })}
                    className="px-3 py-1.5 rounded bg-ui-500 text-xs font-semibold text-white hover:bg-ui-400"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {coachMark && !showShortcuts && !onboarding.wizardOpen && (
        <div
          className={`absolute z-30 max-w-sm rounded-lg border border-ui-700 bg-ui-900/95 px-4 py-3 shadow-2xl ${
            coachMark.target === 'toolbar' ? 'left-14 top-24' : coachMark.target === 'panels' ? 'right-6 top-24' : 'right-6 bottom-10'
          }`}
        >
          <div className="text-[11px] font-semibold tracking-[0.16em] text-white">{coachMark.title}</div>
          <div className="mt-2 text-xs leading-5 text-gray-400">{coachMark.message}</div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => dismissCoachMark(coachMark.id, { disableAll: true })}
              className="px-2 py-1 rounded border border-ui-700 text-[11px] text-gray-300 hover:bg-ui-800"
            >
              Don&apos;t show again
            </button>
            <button
              type="button"
              onClick={() => {
                if (coachMark.id === 'toolbar-shortcuts') {
                  setShowShortcuts(true);
                }
                if (coachMark.id === 'color-panel' && !panels.color.isOpen) {
                  togglePanel('color');
                }
                dismissCoachMark(coachMark.id);
              }}
              className="px-2 py-1 rounded bg-ui-500 text-[11px] font-semibold text-white hover:bg-ui-400"
            >
              {coachMark.actionLabel}
            </button>
          </div>
        </div>
      )}

      {pendingClose && (
        <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-ui-700 bg-ui-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-ui-700">
              <h2 className="text-sm tracking-[0.18em] text-white">UNSAVED CHANGES</h2>
              <p className="text-xs text-gray-400 mt-2 leading-5">
                {pendingClose.kind === 'document'
                  ? `Save a session snapshot and mark ${pendingClose.documentName} as saved before closing it?`
                  : pendingClose.kind === 'replace'
                    ? `You have ${pendingClose.dirtyCount} unsaved document${pendingClose.dirtyCount === 1 ? '' : 's'}. Save a session snapshot before opening ${pendingClose.targetLabel}?`
                    : `You have ${pendingClose.dirtyCount} unsaved document${pendingClose.dirtyCount === 1 ? '' : 's'}. Save a session snapshot before quitting?`}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-4 bg-ui-950/70">
              <button
                type="button"
                onClick={() => void resolvePendingClose('cancel')}
                className="px-3 py-1.5 rounded border border-ui-700 text-xs text-gray-300 hover:bg-ui-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void resolvePendingClose('discard')}
                className="px-3 py-1.5 rounded border border-rose-500/30 text-xs text-rose-200 hover:bg-rose-500/10"
              >
                Do Not Save
              </button>
              <button
                type="button"
                onClick={() => void resolvePendingClose('save')}
                className="px-3 py-1.5 rounded bg-ui-500 text-xs font-semibold text-white hover:bg-ui-400"
              >
                Save Snapshot
              </button>
            </div>
          </div>
        </div>
      )}

      {autosave.availableRecoveries.length > 0 && (
        <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-6">
          <div className="w-full max-w-lg rounded-2xl border border-ui-700 bg-ui-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-ui-700">
              <h2 className="text-sm tracking-[0.18em] text-white">RECOVERY SNAPSHOT AVAILABLE</h2>
              <p className="text-xs text-gray-400 mt-2 leading-5">
                Lumina found autosaved recovery data from another session. Restore one snapshot or discard it.
              </p>
            </div>
            <div className="max-h-72 overflow-auto">
              {autosave.availableRecoveries.map((recovery) => (
                <div key={recovery.id} className="flex items-center justify-between gap-4 px-5 py-4 border-b border-ui-800">
                  <div className="min-w-0">
                    <div className="text-sm text-gray-200 truncate">
                      {recovery.activeDocumentName ?? 'Recovered session'}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {new Date(recovery.savedAt).toLocaleString()} - {recovery.documentCount} document{recovery.documentCount === 1 ? '' : 's'}
                    </div>
                    <div className="text-[11px] text-gray-600 mt-1 font-mono truncate">
                      {recovery.sessionId}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void dismissRecoverySnapshot(recovery.id)}
                      className="px-3 py-1.5 rounded border border-ui-700 text-xs text-gray-300 hover:bg-ui-800"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      onClick={() => void restoreRecoverySnapshot(recovery.id)}
                      className="px-3 py-1.5 rounded bg-ui-500 text-xs font-semibold text-white hover:bg-ui-400"
                    >
                      Restore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
