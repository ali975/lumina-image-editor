import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileImage, FileType2, FolderOpen, ImageDown, Layers, Radio, RotateCcw, RotateCw, Save } from 'lucide-react';
import { executeAppCommand } from '../../core/commandRegistry';
import {
  FULL_RASTER_IMPORT_ACCEPT,
  LUMINA_PROJECT_IMPORT_ACCEPT,
  PSD_METADATA_IMPORT_ACCEPT,
  PSDLITE_IMPORT_ACCEPT,
  TIFF_METADATA_IMPORT_ACCEPT,
} from '../../core/formatSupportPolicy';
import { TOOL_BASELINE_STATUS_COPY, createToolBaselineDiagnostics } from '../../core/toolBaselineCatalog';
import { useEditorStore } from '../../store/editorStore';
import { desktopBridge } from '../../native/desktopBridge';
import {
  EXPORT_FLATTENED_SVG_LABEL,
  GENERIC_RASTER_IMPORT_ACCEPT,
  INSPECT_PSD_METADATA_LABEL,
  INSPECT_TIFF_METADATA_LABEL,
  LOCAL_AUTOMATION_STATUS_COPY,
  NATIVE_PLATFORM_STATUS_COPY,
  NETWORK_PROXY_POLICY_COPY,
  NETWORK_SECURITY_STATUS_COPY,
  OPEN_PSDLITE_LABEL,
  OPEN_TAURI_SECURITY_GUIDE_LABEL,
  OPEN_PROJECT_LABEL,
  PACKAGING_STATUS_COPY,
  PLUGIN_SECURITY_STATUS_COPY,
  RAW_UNSUPPORTED_STATUS_COPY,
  SAVE_PSDLITE_LABEL,
  SAVE_PROJECT_LABEL,
  SUPPLY_CHAIN_STATUS_COPY,
  TELEMETRY_STATUS_COPY,
  UPDATE_CHANNEL_STATUS_COPY,
  XCF_UNSUPPORTED_STATUS_COPY,
} from '../../ui/trustCopy';

type MenuItem = {
  label: string;
  enabled: boolean;
  action: () => void;
};

const confirmMetadataShellImport = (format: 'PSD' | 'TIFF') =>
  window.confirm(
    `${format} import currently loads metadata shell only.\n\n` +
      `What you get:\n- header metadata preview\n- canvas/document dimensions\n\n` +
      `What you do NOT get yet:\n- original pixel data\n- original layer stack\n\n` +
      `Continue with metadata-only import?`,
  );

export const MenuBar: React.FC = () => {
  const menuBarRef = useRef<HTMLDivElement>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const {
    documents,
    panels,
    canUndo,
    canRedo,
    activeDocumentId,
    exportActiveDocument,
    savePsdLite,
    openProjectFile,
    openPsdLiteFile,
    importImageAsDocument,
    importPsdAsDocument,
    importTiffAsDocument,
    actionRecorder,
    toggleActionRecording,
    clearRecordedActions,
    runBatchExport,
    selectActiveLayerBounds,
    toggleQuickMask,
    expandSelection,
    contractSelection,
    createMaskFromSelection,
    selectFromActiveMask,
    addLayer,
    duplicateActiveLayer,
    anchorFloatingSelection,
    deleteLayer,
    groupActiveLayer,
    ungroupActiveLayer,
    removeBackgroundFromActiveLayer,
    rasterizeTextLayer,
    cropToSelection,
    setViewport,
    togglePanel,
    createDocument,
    shortcutSettings,
    onboarding,
    workspaceLayout,
    applyWorkspacePreset,
    applyKeyboardLayoutPreset,
    networkSecurity,
    telemetry,
    setTelemetryOptIn,
    exportTelemetrySummary,
    openExternalUrl,
  } = useEditorStore();
  const activeDocument = documents.find((document) => document.id === activeDocumentId) ?? null;
  const toolBaselineDiagnostics = createToolBaselineDiagnostics();
  const activeLayer = activeDocument?.layers.find((layer) => layer.id === activeDocument.activeLayerId) ?? null;
  const canRemoveBackground = Boolean(activeLayer?.kind === 'raster' && !activeLayer.locked);
  const canRasterizeText = Boolean(activeLayer?.kind === 'text' && !activeLayer.locked);
  const topLevelSelectedLayers = activeDocument
    ? activeDocument.layers.filter(
        (layer) =>
          activeDocument.selectedLayerIds.includes(layer.id) &&
          !activeDocument.selectedLayerIds.includes(layer.parentId ?? '__root__'),
      )
    : [];
  const canGroupSelection =
    topLevelSelectedLayers.length > 1
      ? topLevelSelectedLayers.every((layer) => !layer.locked) &&
        new Set(topLevelSelectedLayers.map((layer) => layer.parentId ?? '__root__')).size === 1
      : Boolean(activeLayer && !activeLayer.locked && activeLayer.kind !== 'group');
  const canUngroupSelection = Boolean(activeLayer?.kind === 'group');
  const deleteLayerLabel =
    activeDocument && activeDocument.selectedLayerIds.length > 1 ? 'Delete Selected Layers' : 'Delete Layer';
  const groupLayerLabel =
    topLevelSelectedLayers.length > 1 ? `Group ${topLevelSelectedLayers.length} Selected Layers` : 'Group Layer';

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuBarRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const menus = useMemo<Record<string, MenuItem[]>>(
    () => ({
      File: [
        { label: 'New Document', enabled: true, action: () => createDocument(`Untitled-${documents.length + 1}`, 1920, 1080) },
        {
          label: OPEN_PROJECT_LABEL,
          enabled: true,
          action: () => {
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: LUMINA_PROJECT_IMPORT_ACCEPT, multiple: false });
                if (files[0]) {
                  await openProjectFile(files[0]);
                }
              } catch (error) {
                console.error('Open project picker failed', error);
              }
            })();
          },
        },
        {
          label: OPEN_PSDLITE_LABEL,
          enabled: true,
          action: () => {
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: PSDLITE_IMPORT_ACCEPT, multiple: false });
                if (files[0]) {
                  await openPsdLiteFile(files[0]);
                }
              } catch (error) {
                console.error('Open PSD-lite picker failed', error);
              }
            })();
          },
        },
        {
          label: 'Import Image',
          enabled: true,
          action: () => {
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: FULL_RASTER_IMPORT_ACCEPT, multiple: false });
                if (files[0]) {
                  await importImageAsDocument(files[0]);
                }
              } catch (error) {
                console.error('Import image picker failed', error);
              }
            })();
          },
        },
        {
          label: INSPECT_PSD_METADATA_LABEL,
          enabled: true,
          action: () => {
            if (!confirmMetadataShellImport('PSD')) {
              return;
            }
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: PSD_METADATA_IMPORT_ACCEPT, multiple: false });
                if (!files[0]) {
                  return;
                }

                const imported = await importPsdAsDocument(files[0]);
                if (imported) {
                  window.alert('Imported PSD metadata shell. Original layers/pixels are not loaded yet.');
                }
              } catch (error) {
                console.error('PSD metadata import picker failed', error);
              }
            })();
          },
        },
        {
          label: INSPECT_TIFF_METADATA_LABEL,
          enabled: true,
          action: () => {
            if (!confirmMetadataShellImport('TIFF')) {
              return;
            }
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: TIFF_METADATA_IMPORT_ACCEPT, multiple: false });
                if (!files[0]) {
                  return;
                }

                const imported = await importTiffAsDocument(files[0]);
                if (imported) {
                  window.alert('Imported TIFF metadata shell. Original layers/pixels are not loaded yet.');
                }
              } catch (error) {
                console.error('TIFF metadata import picker failed', error);
              }
            })();
          },
        },
        { label: SAVE_PROJECT_LABEL, enabled: Boolean(activeDocumentId), action: () => void executeAppCommand('file.saveProject') },
        { label: SAVE_PSDLITE_LABEL, enabled: Boolean(activeDocumentId), action: () => void savePsdLite() },
        { label: 'Export PNG', enabled: Boolean(activeDocumentId), action: () => void exportActiveDocument('png') },
        { label: 'Export JPEG', enabled: Boolean(activeDocumentId), action: () => void exportActiveDocument('jpeg') },
        { label: 'Export WebP', enabled: Boolean(activeDocumentId), action: () => void exportActiveDocument('webp') },
        { label: 'Export AVIF', enabled: Boolean(activeDocumentId), action: () => void exportActiveDocument('avif') },
        { label: EXPORT_FLATTENED_SVG_LABEL, enabled: Boolean(activeDocumentId), action: () => void exportActiveDocument('svg') },
        {
          label: 'Close Document',
          enabled: Boolean(activeDocumentId),
          action: () => activeDocumentId && void executeAppCommand('window.requestCloseDocument', { documentId: activeDocumentId }),
        },
        { label: 'Quit', enabled: true, action: () => void executeAppCommand('window.requestAppClose') },
      ],
      Edit: [
        { label: 'Undo', enabled: canUndo, action: () => void executeAppCommand('edit.undo') },
        { label: 'Redo', enabled: canRedo, action: () => void executeAppCommand('edit.redo') },
        { label: 'Select All', enabled: Boolean(activeDocumentId), action: () => void executeAppCommand('select.selectAll') },
        { label: 'Deselect', enabled: Boolean(activeDocument?.selection.mode !== 'none'), action: () => void executeAppCommand('select.clearSelection') },
        { label: deleteLayerLabel, enabled: Boolean(activeDocument?.activeLayerId), action: () => activeDocumentId && deleteLayer(activeDocumentId) },
        { label: 'Start/Stop Actions', enabled: true, action: toggleActionRecording },
        { label: 'Clear Recorded Actions', enabled: actionRecorder.commands.length > 0, action: clearRecordedActions },
      ],
      Image: [
        { label: 'Crop To Selection', enabled: Boolean(activeDocument?.selection.bounds), action: cropToSelection },
        { label: 'Remove Background', enabled: canRemoveBackground, action: () => void removeBackgroundFromActiveLayer() },
        { label: 'Center Canvas', enabled: Boolean(activeDocument), action: () => activeDocument && setViewport(activeDocument.id, { panX: 0, panY: 0 }) },
      ],
      Layer: [
        { label: 'New Layer', enabled: Boolean(activeDocumentId), action: () => activeDocumentId && addLayer(activeDocumentId, 'raster') },
        { label: 'Duplicate Layer', enabled: Boolean(activeDocument?.activeLayerId), action: duplicateActiveLayer },
        { label: 'New Adjustment Layer', enabled: Boolean(activeDocumentId), action: () => activeDocumentId && addLayer(activeDocumentId, 'adjustment') },
        { label: 'New Text Layer', enabled: Boolean(activeDocumentId), action: () => activeDocumentId && addLayer(activeDocumentId, 'text') },
        { label: 'New Shape Layer', enabled: Boolean(activeDocumentId), action: () => activeDocumentId && addLayer(activeDocumentId, 'shape') },
        { label: 'Anchor Floating Selection', enabled: Boolean(activeDocument?.layers.find((layer) => layer.id === activeDocument.activeLayerId)?.isFloatingSelection), action: () => void anchorFloatingSelection() },
        { label: 'Rasterize Text Layer', enabled: canRasterizeText, action: () => activeLayer && rasterizeTextLayer(activeLayer.id) },
        { label: groupLayerLabel, enabled: canGroupSelection, action: groupActiveLayer },
        { label: 'Ungroup', enabled: canUngroupSelection, action: ungroupActiveLayer },
        { label: deleteLayerLabel, enabled: Boolean(activeDocument?.activeLayerId), action: () => activeDocumentId && deleteLayer(activeDocumentId) },
      ],
      Select: [
        { label: 'Select All', enabled: Boolean(activeDocumentId), action: () => void executeAppCommand('select.selectAll') },
        { label: 'Deselect', enabled: Boolean(activeDocument?.selection.mode !== 'none'), action: () => void executeAppCommand('select.clearSelection') },
        { label: 'Invert Selection', enabled: Boolean(activeDocument?.selection.mode !== 'none'), action: () => void executeAppCommand('select.invertSelection') },
        { label: 'Select Active Layer Bounds', enabled: Boolean(activeDocument?.activeLayerId), action: selectActiveLayerBounds },
        { label: 'Expand Selection 8px', enabled: Boolean(activeDocument?.selection.mode !== 'none'), action: () => expandSelection(8) },
        { label: 'Contract Selection 8px', enabled: Boolean(activeDocument?.selection.mode !== 'none'), action: () => contractSelection(8) },
        { label: 'Mask From Selection', enabled: Boolean(activeDocument?.selection.mode !== 'none' && activeDocument?.activeLayerId), action: createMaskFromSelection },
        { label: 'Selection From Active Mask', enabled: Boolean(activeDocument?.activeLayerId), action: selectFromActiveMask },
        { label: 'Quick Mask', enabled: Boolean(activeDocumentId), action: toggleQuickMask },
      ],
      Filter: [
        { label: 'Batch Export PNG', enabled: Boolean(activeDocumentId), action: () => void runBatchExport('png') },
        { label: 'Batch Export WebP', enabled: Boolean(activeDocumentId), action: () => void runBatchExport('webp') },
        { label: 'Batch Export AVIF', enabled: Boolean(activeDocumentId), action: () => void runBatchExport('avif') },
      ],
      View: [
        { label: 'Zoom In', enabled: Boolean(activeDocument), action: () => void executeAppCommand('view.zoomIn') },
        { label: 'Zoom Out', enabled: Boolean(activeDocument), action: () => void executeAppCommand('view.zoomOut') },
        { label: 'Actual Pixels (100%)', enabled: Boolean(activeDocument), action: () => void executeAppCommand('view.actualPixels') },
        { label: 'Reset Pan', enabled: Boolean(activeDocument), action: () => activeDocument && setViewport(activeDocument.id, { panX: 0, panY: 0 }) },
      ],
      Window: [
        { label: 'Workspace: Photo', enabled: workspaceLayout.layout.presetId !== 'photo', action: () => applyWorkspacePreset('photo') },
        { label: 'Workspace: Painting', enabled: workspaceLayout.layout.presetId !== 'painting', action: () => applyWorkspacePreset('painting') },
        { label: 'Workspace: UI', enabled: workspaceLayout.layout.presetId !== 'ui', action: () => applyWorkspacePreset('ui') },
        { label: `${panels.layers.isOpen ? 'Hide' : 'Show'} Layers`, enabled: true, action: () => togglePanel('layers') },
        { label: `${panels.history.isOpen ? 'Hide' : 'Show'} History`, enabled: true, action: () => togglePanel('history') },
        { label: `${panels.properties.isOpen ? 'Hide' : 'Show'} Properties`, enabled: true, action: () => togglePanel('properties') },
        { label: `${panels.color.isOpen ? 'Hide' : 'Show'} Color`, enabled: true, action: () => togglePanel('color') },
      ],
      Help: [
        {
          label: 'Open Onboarding',
          enabled: true,
          action: () => window.dispatchEvent(new CustomEvent('lumina:open-onboarding')),
        },
        { label: `Keyboard Layout: Lumina`, enabled: onboarding.state.selectedKeyboardLayout !== 'lumina', action: () => applyKeyboardLayoutPreset('lumina') },
        { label: `Keyboard Layout: Photoshop-like`, enabled: onboarding.state.selectedKeyboardLayout !== 'photoshop', action: () => applyKeyboardLayoutPreset('photoshop') },
        { label: `Keyboard Layout: GIMP-like`, enabled: onboarding.state.selectedKeyboardLayout !== 'gimp', action: () => applyKeyboardLayoutPreset('gimp') },
        { label: 'Reset View To 100%', enabled: Boolean(activeDocument), action: () => activeDocument && setViewport(activeDocument.id, { zoom: 100, panX: 0, panY: 0 }) },
        { label: 'Open Shortcuts Overlay', enabled: true, action: () => void executeAppCommand('help.showShortcuts') },
        { label: OPEN_TAURI_SECURITY_GUIDE_LABEL, enabled: true, action: () => void openExternalUrl('https://tauri.app/security/') },
        {
          label: telemetry.state.optedIn ? 'Disable Local Telemetry' : 'Enable Local Telemetry',
          enabled: true,
          action: () => setTelemetryOptIn(!telemetry.state.optedIn),
        },
        {
          label: `Export Local Telemetry Summary (${telemetry.summary.totalEvents})`,
          enabled: telemetry.summary.totalEvents > 0,
          action: () => {
            const blob = new Blob([exportTelemetrySummary()], { type: 'application/json' });
            const href = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = href;
            anchor.download = 'lumina-telemetry-summary.json';
            anchor.click();
            URL.revokeObjectURL(href);
          },
        },
        {
          label: `Onboarding: ${onboarding.state.wizardCompleted ? 'completed' : onboarding.wizardOpen ? 'open' : 'pending'}`,
          enabled: false,
          action: () => undefined,
        },
        {
          label: `Shortcut Map: ${shortcutSettings.persisted ? 'custom saved' : 'defaults'}, ${shortcutSettings.validation.failures.length} conflicts`,
          enabled: false,
          action: () => undefined,
        },
        {
          label: `Tool Support: ${toolBaselineDiagnostics.supportedCount}/${toolBaselineDiagnostics.totalTools} runtime, ${toolBaselineDiagnostics.unsupportedCount} unavailable`,
          enabled: false,
          action: () => undefined,
        },
        {
          label: `Missing Tool Notes: ${toolBaselineDiagnostics.unsupportedMessageCount} documented`,
          enabled: false,
          action: () => undefined,
        },
        {
          label: TOOL_BASELINE_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: `Network Links: ${networkSecurity.openedCount} opened, ${networkSecurity.lastBlockedReason ? 'last blocked' : 'no blocks'}`,
          enabled: false,
          action: () => undefined,
        },
        {
          label: NETWORK_SECURITY_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: NATIVE_PLATFORM_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: LOCAL_AUTOMATION_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: PACKAGING_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: NETWORK_PROXY_POLICY_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: PLUGIN_SECURITY_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: SUPPLY_CHAIN_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: UPDATE_CHANNEL_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: TELEMETRY_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: XCF_UNSUPPORTED_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
        {
          label: RAW_UNSUPPORTED_STATUS_COPY,
          enabled: false,
          action: () => undefined,
        },
      ],
    }),
    [
      activeDocument,
      activeDocumentId,
      activeLayer,
      canRemoveBackground,
      canRasterizeText,
      actionRecorder.commands.length,
      addLayer,
      applyWorkspacePreset,
      anchorFloatingSelection,
      canRedo,
      canUndo,
      canGroupSelection,
      clearRecordedActions,
      deleteLayerLabel,
      contractSelection,
      createDocument,
      createMaskFromSelection,
      cropToSelection,
      deleteLayer,
      documents.length,
      duplicateActiveLayer,
      expandSelection,
      exportActiveDocument,
      groupLayerLabel,
      groupActiveLayer,
      importImageAsDocument,
      importPsdAsDocument,
      importTiffAsDocument,
      openProjectFile,
      openPsdLiteFile,
      panels.color.isOpen,
      panels.history.isOpen,
      panels.layers.isOpen,
      panels.properties.isOpen,
      removeBackgroundFromActiveLayer,
      rasterizeTextLayer,
      runBatchExport,
      savePsdLite,
      onboarding.state.selectedKeyboardLayout,
      onboarding.state.wizardCompleted,
      onboarding.wizardOpen,
      networkSecurity.lastBlockedReason,
      networkSecurity.openedCount,
      telemetry.state.optedIn,
      telemetry.summary.totalEvents,
      exportTelemetrySummary,
      canUngroupSelection,
      openExternalUrl,
      selectActiveLayerBounds,
      selectFromActiveMask,
      setViewport,
      shortcutSettings.persisted,
      shortcutSettings.validation.failures.length,
      applyKeyboardLayoutPreset,
      setTelemetryOptIn,
      toggleActionRecording,
      togglePanel,
      toggleQuickMask,
      toolBaselineDiagnostics.supportedCount,
      toolBaselineDiagnostics.totalTools,
      toolBaselineDiagnostics.unsupportedCount,
      toolBaselineDiagnostics.unsupportedMessageCount,
      ungroupActiveLayer,
      workspaceLayout.layout.presetId,
    ],
  );

  const runMenuAction = (item: MenuItem) => {
    if (!item.enabled) {
      return;
    }

    setOpenMenu(null);
    item.action();
  };

  return (
    <div ref={menuBarRef} className="flex items-center h-8 bg-ui-800 border-b border-ui-700 px-2 select-none relative z-30">
      <div className="flex items-center text-ui-500 mr-4">
        <Layers size={16} className="mr-2" />
        <span className="font-semibold text-xs tracking-wider">LUMINA</span>
      </div>

      <div className="flex space-x-1">
        {Object.entries(menus).map(([menuLabel, items]) => (
          <div
            key={menuLabel}
            className="relative"
            onMouseEnter={() => {
              if (openMenu) {
                setOpenMenu(menuLabel);
              }
            }}
          >
            <button
              type="button"
              onClick={() => setOpenMenu((current) => (current === menuLabel ? null : menuLabel))}
              className={`px-2 py-1 rounded text-[13px] transition-colors ${openMenu === menuLabel ? 'bg-ui-700 text-white' : 'text-gray-300 hover:bg-ui-700'}`}
            >
              {menuLabel}
            </button>
            {openMenu === menuLabel && (
              <div className="absolute left-0 top-full mt-1 min-w-56 rounded border border-ui-700 bg-ui-900 shadow-2xl overflow-hidden">
                {items.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={!item.enabled}
                    onClick={() => runMenuAction(item)}
                    className="w-full text-left px-3 py-2 text-xs text-gray-300 hover:bg-ui-800 disabled:text-gray-600 disabled:hover:bg-transparent"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-1">
        <button
          onClick={() => void executeAppCommand('file.saveProject')}
          disabled={!activeDocumentId}
          className="flex items-center gap-1 px-2 py-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200 disabled:opacity-40"
          title={SAVE_PROJECT_LABEL}
        >
          <Save size={14} />
        </button>
        <button
          onClick={() => {
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: '.lumina,application/json', multiple: false });
                const file = files[0];
                if (file) {
                  await openProjectFile(file);
                }
              } catch (error) {
                console.error('Open project picker failed', error);
              }
            })();
          }}
          className="flex items-center gap-1 px-2 py-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200"
          title={OPEN_PROJECT_LABEL}
        >
          <FolderOpen size={14} />
        </button>
        <button
          onClick={() => void savePsdLite()}
          disabled={!activeDocumentId}
          className="flex items-center gap-1 px-2 py-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200 disabled:opacity-40"
          title={SAVE_PSDLITE_LABEL}
        >
          <Save size={14} />
          <span className="text-[10px] font-semibold">JSN</span>
        </button>
        <button
          onClick={() => {
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: '.psdlite,application/json', multiple: false });
                const file = files[0];
                if (file) {
                  await openPsdLiteFile(file);
                }
              } catch (error) {
                console.error('Open PSD-lite picker failed', error);
              }
            })();
          }}
          className="flex items-center gap-1 px-2 py-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200"
          title={OPEN_PSDLITE_LABEL}
        >
          <FolderOpen size={14} />
          <span className="text-[10px] font-semibold">JSN</span>
        </button>
        <button
          onClick={() => {
            void (async () => {
              try {
                const files = await desktopBridge.pickFiles({ accept: GENERIC_RASTER_IMPORT_ACCEPT, multiple: false });
                const file = files[0];
                if (file) {
                  await importImageAsDocument(file);
                }
              } catch (error) {
                console.error('Import image picker failed', error);
              }
            })();
          }}
          className="flex items-center gap-1 px-2 py-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200"
          title="Import Raster Image"
        >
          <ImageDown size={14} />
        </button>
        <button
          onClick={() => void exportActiveDocument('png')}
          disabled={!activeDocumentId}
          className="flex items-center gap-1 px-2 py-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200 disabled:opacity-40"
          title="Quick Export PNG"
        >
          <Download size={14} />
          <FileImage size={14} />
        </button>
        <button
          onClick={() => void exportActiveDocument('svg')}
          disabled={!activeDocumentId}
          className="flex items-center gap-1 px-2 py-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200 disabled:opacity-40"
          title={EXPORT_FLATTENED_SVG_LABEL}
        >
          <Download size={14} />
          <FileType2 size={14} />
        </button>
        <button
          onClick={toggleActionRecording}
          className={`flex items-center gap-1 px-2 py-1 rounded ${actionRecorder.isRecording ? 'text-rose-300 bg-rose-500/10' : 'text-gray-400 hover:bg-ui-700 hover:text-gray-200'}`}
          title="Toggle Action Recording"
        >
          <Radio size={14} />
          <span className="text-[10px] font-semibold">{actionRecorder.isRecording ? 'REC' : 'ACT'}</span>
        </button>
        <button
          onClick={() => void executeAppCommand('edit.undo')}
          disabled={!canUndo}
          className="p-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200 disabled:opacity-40"
          title="Undo (Ctrl+Z)"
        >
          <RotateCcw size={14} />
        </button>
        <button
          onClick={() => void executeAppCommand('edit.redo')}
          disabled={!canRedo}
          className="p-1 rounded text-gray-400 hover:bg-ui-700 hover:text-gray-200 disabled:opacity-40"
          title="Redo (Ctrl+Shift+Z)"
        >
          <RotateCw size={14} />
        </button>
      </div>
    </div>
  );
};
