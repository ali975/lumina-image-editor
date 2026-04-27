import React from 'react';
import type { DisplayProfileOverride } from '../../core/colorManagement';
import { COLOR_MANAGEMENT_STATUS_COPY } from '../../core/colorManagement';
import { PRIVACY_STATUS_COPY, SENSITIVE_CONTENT_STATUS_COPY } from '../../core/privacy';
import { getToolCatalogEntry } from '../../core/toolBaselineCatalog';
import { classifyPerformanceRisk } from '../../core/performanceRisk';
import {
  LOCAL_AUTOMATION_STATUS_COPY,
  NETWORK_SECURITY_STATUS_COPY,
  NATIVE_PLATFORM_STATUS_COPY,
  PACKAGING_STATUS_COPY,
  PLUGIN_SECURITY_STATUS_COPY,
  RAW_UNSUPPORTED_STATUS_COPY,
  TELEMETRY_STATUS_COPY,
  XCF_UNSUPPORTED_STATUS_COPY,
} from '../../ui/trustCopy';
import { useEditorStore } from '../../store/editorStore';

const nextDisplayProfileOverride = (profile: DisplayProfileOverride): DisplayProfileOverride => {
  if (profile === 'browser-managed') {
    return 'srgb-reference';
  }

  if (profile === 'srgb-reference') {
    return 'display-p3-reference';
  }

  return 'browser-managed';
};

export const StatusBar: React.FC = () => {
  const {
    documents,
    activeDocumentId,
    activeTool,
    lastError,
    clearError,
    performanceMetrics,
    autosave,
    activeOperation,
    cancelActiveOperation,
    actionRecorder,
    privacy,
    colorManagement,
    setSensitiveContentMode,
    setDisplayProfileOverride,
    requestSoftProof,
    shortcutSettings,
    onboarding,
    workspaceLayout,
    networkSecurity,
    telemetry,
    exportContract,
    visualDiff,
    setTelemetryOptIn,
  } = useEditorStore();
  const activeDoc = documents.find(d => d.id === activeDocumentId);
  const activeToolCatalog = getToolCatalogEntry(activeTool);
  const activeLayer = activeDoc?.layers.find((layer) => layer.id === activeDoc.activeLayerId);
  const performanceRisk = activeDoc ? classifyPerformanceRisk({ document: activeDoc, performanceMetrics }) : null;
  const metadataShellKind =
    activeDoc?.history[0]?.name === 'Import PSD Shell'
      ? 'PSD'
      : activeDoc?.history[0]?.name === 'Import PSB Shell'
        ? 'PSB'
        : activeDoc?.history[0]?.name === 'Import TIFF Shell'
          ? 'TIFF'
          : null;
  
  if (!activeDoc) {
    return (
      <div className="h-6 bg-ui-800 border-t border-ui-700 flex items-center px-4 text-xs text-gray-500">
        Ready
      </div>
    );
  }

  return (
    <div className="h-6 bg-ui-800 border-t border-ui-700 flex items-center px-4 text-[11px] text-gray-400">
      <div className="flex items-center space-x-4">
        <span>{activeDoc.zoom}%</span>
        <span title={activeToolCatalog.runtimeBehavior}>
          Tool: {activeToolCatalog.label} ({activeToolCatalog.parityStatus})
        </span>
        <span>Doc: {(activeDoc.width * activeDoc.height * 4 / (1024 * 1024)).toFixed(1)}M / {(activeDoc.width * activeDoc.height * 4 * 2 / (1024 * 1024)).toFixed(1)}M</span>
        <span>{activeDoc.dirty ? 'Unsaved changes' : 'Saved state'}</span>
        {metadataShellKind && (
          <span className="text-amber-300">
            Metadata Shell ({metadataShellKind}): headers only, original layers/pixels are not imported
          </span>
        )}
        {activeLayer && <span>Active Layer: {activeLayer.name}</span>}
        {activeLayer?.isFloatingSelection && (
          <span>Floating Selection: source {activeLayer.floatingSelectionSourceLayerId ?? 'detached'}</span>
        )}
        <span>
          {activeDoc.selection.mode !== 'none' && activeDoc.selection.bounds
            ? `Selection: ${activeDoc.selection.bounds.width} x ${activeDoc.selection.bounds.height}${activeDoc.selection.inverted ? ' (inverted)' : ''}`
            : 'Selection: none'}
        </span>
        <span>Selection Kind: {activeDoc.selection.mode}</span>
        <span>Select Mode: {activeDoc.selectionCombineMode}</span>
        <span>Quick Mask: {activeDoc.quickMaskEnabled ? 'On' : 'Off'}</span>
        <span>Edit Target: {activeDoc.activeEditTarget === 'mask' ? 'Layer Mask' : 'Layer Pixels'}</span>
        {activeDoc.cloneSourcePoint && <span>Clone Source: {activeDoc.cloneSourcePoint.x}, {activeDoc.cloneSourcePoint.y}</span>}
        {activeDoc.pendingPath && <span>Path: {activeDoc.pendingPath.points.length} pts</span>}
        <span>Layers: {activeDoc.selectedLayerIds.length} selected</span>
        <span>Actions: {actionRecorder.commands.length}{actionRecorder.isRecording ? ' (rec)' : ''}</span>
        <span title={visualDiff.activeReport?.summary ?? 'No revision diff has been computed yet'}>
          Diff: {visualDiff.activeReport ? visualDiff.activeReport.status : 'none'}
        </span>
        {activeDoc.cropPreview && (
          <span>Crop: {activeDoc.cropPreview.width} x {activeDoc.cropPreview.height} (pending)</span>
        )}
        {activeDoc.layerMarqueePreview && (
          <span>Layer Marquee: {activeDoc.layerMarqueePreview.width} x {activeDoc.layerMarqueePreview.height}</span>
        )}
        <span>Pan: {activeDoc.panX}, {activeDoc.panY}</span>
        {activeDoc.interactionMode !== 'idle' && <span>Tool Session: {activeDoc.interactionMode}</span>}
      </div>
      
      <div className="ml-auto flex items-center space-x-4">
        {lastError && (
          <button
            onClick={clearError}
            className="text-[11px] text-rose-300 hover:text-rose-200"
            title={lastError}
          >
            Error: {lastError}
          </button>
        )}
        {activeOperation && (
          <button
            type="button"
            onClick={cancelActiveOperation}
            className="text-[11px] text-amber-200 hover:text-amber-100"
            title={activeOperation.phase}
          >
            {activeOperation.label}: {Math.round(activeOperation.progress * 100)}% - Cancel
          </button>
        )}
        {activeLayer && (
          <span>
            Active Layer Opacity: {activeLayer.opacity}% | Mode: {activeLayer.blendMode}
          </span>
        )}
        <span>Frame: {performanceMetrics.lastFrameMs.toFixed(2)}ms</span>
        <span>Avg: {performanceMetrics.averageFrameMs.toFixed(2)}ms</span>
        <span>Jank: {performanceMetrics.jankCount}</span>
        <span>Long: {performanceMetrics.longFrameCount}</span>
        <span>Mem: {performanceMetrics.estimatedMemoryMb.toFixed(1)}MB</span>
        <span>Tiles: {performanceMetrics.tileCount}</span>
        <span>LOD: {performanceMetrics.previewLodTier.toUpperCase()}</span>
        <span>Composite: {performanceMetrics.compositePath.toUpperCase()}</span>
        <span
          title={performanceRisk?.summary ?? 'No performance risk report'}
          className={
            performanceRisk?.level === 'critical'
              ? 'text-rose-300'
              : performanceRisk?.level === 'high'
                ? 'text-amber-300'
                : performanceRisk?.level === 'watch'
                  ? 'text-sky-300'
                  : ''
          }
        >
          Perf Risk: {performanceRisk ? `${performanceRisk.level} / ${performanceRisk.score}` : 'none'}
        </span>
        <span>Brush Preview: {performanceMetrics.brushPreviewPath.toUpperCase()}</span>
        <span>Brush GPU Warmup: {performanceMetrics.shaderCompileMs.toFixed(2)}ms</span>
        <span>Brush Preview Frame: {performanceMetrics.brushPreviewMs.toFixed(2)}ms</span>
        <span>Shell: {performanceMetrics.shell}</span>
        <span title={NATIVE_PLATFORM_STATUS_COPY}>Native: {performanceMetrics.shell}</span>
        <span title={LOCAL_AUTOMATION_STATUS_COPY}>Local AI: disabled</span>
        <span title={PACKAGING_STATUS_COPY}>Packaging: manual</span>
        <button
          type="button"
          onClick={() => setDisplayProfileOverride(nextDisplayProfileOverride(colorManagement.displayProfileOverride))}
          className="text-[11px] text-sky-300 hover:text-sky-200"
          title={COLOR_MANAGEMENT_STATUS_COPY}
        >
          Display: {colorManagement.displayProfileOverride}
        </button>
        <button
          type="button"
          onClick={() =>
            requestSoftProof(
              colorManagement.softProof.requested
                ? { requested: false }
                : { requested: true, targetProfile: 'generic-cmyk', renderingIntent: 'relative-colorimetric' },
            )
          }
          className="text-[11px] text-amber-300 hover:text-amber-200"
          title={colorManagement.softProof.warning ?? COLOR_MANAGEMENT_STATUS_COPY}
        >
          Soft Proof: {colorManagement.softProof.enabled ? colorManagement.softProof.targetProfile : colorManagement.softProof.requested ? 'blocked' : 'off'}
        </button>
        <span>
          Autosave: {autosave.pending
            ? 'pending'
            : autosave.skippedReason
              ? 'skipped'
              : autosave.lastSavedAt
                ? new Date(autosave.lastSavedAt).toLocaleTimeString()
                : 'waiting'}
        </span>
        <span>Recovery: {autosave.availableRecoveries.length}</span>
        <span>{PRIVACY_STATUS_COPY}</span>
        <span title={NETWORK_SECURITY_STATUS_COPY}>
          Network: https-only / {networkSecurity.lastBlockedReason ? 'blocked' : 'clear'}
        </span>
        <span title={PLUGIN_SECURITY_STATUS_COPY}>Plugins: disabled</span>
        <span title={XCF_UNSUPPORTED_STATUS_COPY}>XCF: unsupported</span>
        <span title={RAW_UNSUPPORTED_STATUS_COPY}>RAW: unsupported</span>
        <span title={shortcutSettings.lastError ?? 'Tool shortcut map validation status'}>
          Shortcuts: {shortcutSettings.persisted ? 'custom' : 'default'} / {shortcutSettings.validation.failures.length} conflicts
        </span>
        <span title={onboarding.lastError ?? 'Keyboard layout and onboarding status'}>
          Layout: {onboarding.state.selectedKeyboardLayout} / Onboarding: {onboarding.state.wizardCompleted ? 'done' : onboarding.wizardOpen ? 'open' : 'pending'}
        </span>
        <span title={workspaceLayout.lastError ?? 'Workspace layout persistence status'}>
          Workspace: {workspaceLayout.layout.presetId} / {workspaceLayout.persisted ? 'saved' : 'default'}
        </span>
        <span
          title={
            exportContract.lastReport
              ? [
                  ...exportContract.lastReport.passedChecks,
                  ...exportContract.lastReport.failedChecks,
                  ...exportContract.lastReport.warnings,
                ].join(' | ')
              : 'No export contract has been validated yet'
          }
          className={exportContract.lastReport?.status === 'failed' ? 'text-rose-300' : exportContract.lastReport ? 'text-emerald-300' : ''}
        >
          Export Contract: {exportContract.lastReport ? `${exportContract.lastReport.status} / ${exportContract.lastReport.format}` : 'none'}
        </span>
        <button
          type="button"
          onClick={() => setTelemetryOptIn(!telemetry.state.optedIn)}
          className={telemetry.state.optedIn ? 'text-emerald-300 hover:text-emerald-200' : 'hover:text-gray-200'}
          title={telemetry.lastError ?? TELEMETRY_STATUS_COPY}
        >
          Telemetry: {telemetry.state.optedIn ? `${telemetry.state.provider} / ${telemetry.summary.totalEvents}` : 'off'}
        </button>
        <span title={networkSecurity.lastOpenedUrl ?? networkSecurity.lastBlockedReason ?? NETWORK_SECURITY_STATUS_COPY}>
          Links: {networkSecurity.openedCount} opened
        </span>
        <button
          type="button"
          onClick={() => {
            void setSensitiveContentMode(!privacy.sensitiveContentMode);
          }}
          className={privacy.sensitiveContentMode ? 'text-amber-200 hover:text-amber-100' : 'hover:text-gray-200'}
          title={privacy.sensitiveContentMode ? SENSITIVE_CONTENT_STATUS_COPY : 'Enable sensitive mode to stop recovery snapshots and disk tile cache'}
        >
          Sensitive: {privacy.sensitiveContentMode ? 'On' : 'Off'}
        </button>
        <span>{activeDoc.width}px x {activeDoc.height}px ({activeDoc.resolution} ppi)</span>
      </div>
    </div>
  );
};
