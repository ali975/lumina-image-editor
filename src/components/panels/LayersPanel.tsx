import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { PanelContainer } from './PanelContainer';
import { Eye, EyeOff, Lock, Image as ImageIcon, SlidersHorizontal, Type, Square, Folder, Plus, Trash2, Group, CornerDownRight, ChevronRight, ChevronDown, Ungroup } from 'lucide-react';
import { cn } from '../../utils/cn';
import { LAYER_PREVIEW_FALLBACK_LABEL, LAYER_PREVIEW_FALLBACK_TITLE } from '../../ui/trustCopy';
import { PanelNotice } from './PanelNotice';
import { PANEL_PERFORMANCE_POLICY, resolveVirtualPanelWindow } from '../../core/panelPerformancePolicy';

export const LayersPanel: React.FC = () => {
  const [draggingLayerId, setDraggingLayerId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ layerId: string; mode: 'before' | 'inside' } | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(420);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const listRef = useRef<HTMLDivElement | null>(null);
  const {
    documents,
    activeDocumentId,
    lastError,
    clearError,
    setActiveLayer,
    setSelectedLayers,
    setActiveEditTarget,
    toggleLayerVisibility,
    toggleLayerLock,
    updateLayerAppearance,
    moveLayerInTree,
    addLayer,
    groupActiveLayer,
    ungroupActiveLayer,
    toggleGroupExpanded,
    deleteLayer,
  } = useEditorStore();
  const activeDoc = documents.find(d => d.id === activeDocumentId);
  const activeLayer = activeDoc?.layers.find((layer) => layer.id === activeDoc.activeLayerId);
  const selectedLayers = activeDoc
    ? activeDoc.layers.filter((layer) => activeDoc.selectedLayerIds.includes(layer.id))
    : [];
  const topLevelSelectedLayers = activeDoc
    ? selectedLayers.filter((layer) => !activeDoc.selectedLayerIds.includes(layer.parentId ?? '__root__'))
    : [];
  const hiddenLayerCount = activeDoc ? activeDoc.layers.filter((layer) => !layer.visible).length : 0;
  const lockedLayerCount = activeDoc ? activeDoc.layers.filter((layer) => layer.locked).length : 0;
  const canGroupSelection =
    topLevelSelectedLayers.length > 1
      ? topLevelSelectedLayers.every((layer) => !layer.locked) &&
        new Set(topLevelSelectedLayers.map((layer) => layer.parentId ?? '__root__')).size === 1
      : Boolean(activeLayer && !activeLayer.locked && activeLayer.kind !== 'group');
  const virtualWindow = useMemo(
    () =>
      resolveVirtualPanelWindow({
        totalRows: activeDoc?.layers.length ?? 0,
        scrollTop,
        viewportHeight,
      }),
    [activeDoc?.layers.length, scrollTop, viewportHeight],
  );
  const visibleLayers = useMemo(
    () =>
      activeDoc
        ? activeDoc.layers.slice(virtualWindow.startIndex, virtualWindow.endIndex)
        : [],
    [activeDoc, virtualWindow.endIndex, virtualWindow.startIndex],
  );

  useEffect(() => {
    if (!activeDoc?.activeLayerId) {
      return;
    }

    const activeRow = rowRefs.current[activeDoc.activeLayerId];
    if (activeRow) {
      activeRow.scrollIntoView({ block: 'nearest' });
      return;
    }

    const activeLayerIndex = activeDoc.layers.findIndex((layer) => layer.id === activeDoc.activeLayerId);
    if (activeLayerIndex === -1 || !listRef.current) {
      return;
    }

    listRef.current.scrollTop = Math.max(
      0,
      activeLayerIndex * PANEL_PERFORMANCE_POLICY.layerRowHeight - viewportHeight / 2,
    );
  }, [activeDoc?.activeLayerId, activeDoc?.layers, viewportHeight]);

  useEffect(() => {
    const node = listRef.current;
    if (!node) {
      return;
    }

    const updateViewportHeight = () => setViewportHeight(node.clientHeight || 420);
    updateViewportHeight();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateViewportHeight);
      return () => window.removeEventListener('resize', updateViewportHeight);
    }

    const observer = new ResizeObserver(() => updateViewportHeight());
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeDoc?.activeLayerId]);

  if (!activeDoc) {
    return (
      <PanelContainer panelId="layers" height="h-64">
        <div className="p-4 text-center text-xs text-gray-500">No active document</div>
      </PanelContainer>
    );
  }

  const getLayerIcon = (type: string) => {
    switch(type) {
      case 'text': return <Type size={14} className="text-gray-400" />;
      case 'shape': return <Square size={14} className="text-gray-400" />;
      case 'group': return <Folder size={14} className="text-gray-400" />;
      case 'adjustment': return <SlidersHorizontal size={14} className="text-gray-400" />;
      default: return <ImageIcon size={14} className="text-gray-400" />;
    }
  };

  const getSiblingIndex = (parentId: string | null, layerId: string) =>
    activeDoc.layers.filter((entry) => entry.parentId === parentId).findIndex((entry) => entry.id === layerId);

  const getRangeSelection = (fromLayerId: string, toLayerId: string) => {
    const fromIndex = activeDoc.layers.findIndex((layer) => layer.id === fromLayerId);
    const toIndex = activeDoc.layers.findIndex((layer) => layer.id === toLayerId);
    if (fromIndex === -1 || toIndex === -1) {
      return [toLayerId];
    }

    const start = Math.min(fromIndex, toIndex);
    const end = Math.max(fromIndex, toIndex);
    return activeDoc.layers.slice(start, end + 1).map((layer) => layer.id);
  };

  const getNextActiveLayerId = (nextSelection: string[], interactedLayerId: string) => {
    if (nextSelection.includes(interactedLayerId)) {
      return interactedLayerId;
    }

    if (activeDoc.activeLayerId && nextSelection.includes(activeDoc.activeLayerId)) {
      return activeDoc.activeLayerId;
    }

    return nextSelection.at(-1) ?? null;
  };

  return (
    <PanelContainer panelId="layers" height="h-64">
      <div className="flex flex-col h-full">
        <PanelNotice message={lastError} onDismiss={clearError} />
        {/* Layer Controls */}
        <div className="px-2 py-1.5 flex items-center justify-between border-b border-ui-700 bg-ui-800 text-xs">
          <div className="flex items-center space-x-2">
            <div className="flex items-center rounded border border-ui-700 overflow-hidden">
              <button
                onClick={() => setActiveEditTarget('layer')}
                className={cn(
                  'px-2 py-0.5 text-[11px] transition-colors',
                  activeDoc.activeEditTarget === 'layer' ? 'bg-ui-600 text-white' : 'bg-ui-900 text-gray-300 hover:bg-ui-800',
                )}
              >
                Layer
              </button>
              <button
                onClick={() => setActiveEditTarget('mask')}
                disabled={!activeLayer || activeLayer.kind === 'group'}
                className={cn(
                  'px-2 py-0.5 text-[11px] transition-colors disabled:opacity-40',
                  activeDoc.activeEditTarget === 'mask' ? 'bg-amber-600/70 text-white' : 'bg-ui-900 text-gray-300 hover:bg-ui-800',
                )}
              >
                Mask
              </button>
            </div>
            <select
              value={activeLayer?.blendMode ?? 'normal'}
              onChange={(event) => activeLayer && updateLayerAppearance(activeLayer.id, { blendMode: event.target.value as typeof activeLayer.blendMode })}
              className="bg-ui-900 border border-ui-700 rounded px-1 py-0.5 text-[11px] text-gray-300 outline-none capitalize"
            >
              <option value="normal">Normal</option>
              <option value="multiply">Multiply</option>
              <option value="screen">Screen</option>
              <option value="overlay">Overlay</option>
              <option value="soft-light">Soft Light</option>
            </select>
            <div className="w-px h-3 bg-ui-700"></div>
            <input
              type="number"
              value={activeLayer?.opacity ?? 100}
              onChange={(event) => activeLayer && updateLayerAppearance(activeLayer.id, { opacity: Number(event.target.value) })}
              className="w-14 bg-ui-900 border border-ui-700 rounded px-1 py-0.5 text-[11px] text-gray-300 outline-none"
            />
          </div>
          <div className="flex items-center space-x-1">
            <button
              className="p-1 text-gray-500 hover:text-gray-300 transition-colors disabled:opacity-40"
              title="Toggle Clipping Mask"
              disabled={!activeLayer || activeLayer.kind === 'group' || activeLayer.kind === 'adjustment'}
              onClick={() =>
                activeLayer &&
                updateLayerAppearance(activeLayer.id, {
                  isClippingMask: !activeLayer.isClippingMask,
                })
              }
            >
              <CornerDownRight size={12} className={cn(activeLayer?.isClippingMask && 'text-ui-400')} />
            </button>
            <Lock size={12} className="text-gray-500" />
            <div className="w-4 h-4 border border-ui-700 bg-transparent flex items-center justify-center rounded-sm">
              <div className="w-2 h-2 bg-transparent checkerboard opacity-50"></div>
            </div>
          </div>
        </div>

        <div className="px-2 py-1 flex items-center justify-between border-b border-ui-800 bg-ui-900/80 text-[11px] text-gray-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="rounded border border-ui-700 bg-ui-950 px-1.5 py-0.5 text-gray-300">
              {selectedLayers.length === 0 ? 'No selection' : `${selectedLayers.length} selected`}
            </span>
            <span className="truncate">
              {activeLayer ? `Active: ${activeLayer.name}` : 'Active: none'}
            </span>
            <span className="uppercase tracking-[0.18em] text-[10px] text-amber-200/80">
              {activeDoc.activeEditTarget}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {virtualWindow.enabled && <span>{virtualWindow.endIndex - virtualWindow.startIndex} rendered</span>}
            {hiddenLayerCount > 0 && <span>{hiddenLayerCount} hidden</span>}
            {lockedLayerCount > 0 && <span>{lockedLayerCount} locked</span>}
            <span>{activeDoc.layers.length} total</span>
          </div>
        </div>

        {/* Layers List */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto"
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        >
          <div style={{ height: `${virtualWindow.beforeHeight}px` }} />
          {visibleLayers.map((layer) => (
            <div 
              key={layer.id}
              ref={(element) => {
                rowRefs.current[layer.id] = element;
              }}
              draggable
              onClick={(event) => {
                if (event.shiftKey && activeDoc.activeLayerId) {
                  const rangeSelection = getRangeSelection(activeDoc.activeLayerId, layer.id);
                  setSelectedLayers(rangeSelection, layer.id);
                  return;
                }

                if (event.ctrlKey || event.metaKey) {
                  const isSelected = activeDoc.selectedLayerIds.includes(layer.id);
                  const nextSelection = isSelected
                    ? activeDoc.selectedLayerIds.filter((layerId) => layerId !== layer.id)
                    : [...activeDoc.selectedLayerIds, layer.id];
                  setSelectedLayers(nextSelection, getNextActiveLayerId(nextSelection, layer.id));
                  return;
                }

                setActiveLayer(activeDoc.id, layer.id);
              }}
              onDragStart={() => {
                setDraggingLayerId(activeDoc.selectedLayerIds.includes(layer.id) ? layer.id : layer.id);
                if (!activeDoc.selectedLayerIds.includes(layer.id)) {
                  setSelectedLayers([layer.id], layer.id);
                }
                setDropTarget(null);
              }}
              onDragEnd={() => {
                setDraggingLayerId(null);
                setDropTarget(null);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                if (!draggingLayerId || draggingLayerId === layer.id) {
                  return;
                }

                const rect = event.currentTarget.getBoundingClientRect();
                const shouldNest = layer.kind === 'group' && event.clientX > rect.left + 120;
                setDropTarget({ layerId: layer.id, mode: shouldNest ? 'inside' : 'before' });
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (!draggingLayerId || draggingLayerId === layer.id) {
                  setDropTarget(null);
                  return;
                }

                if (dropTarget?.layerId !== layer.id) {
                  setDropTarget(null);
                  return;
                }

                if (dropTarget.mode === 'inside' && layer.kind === 'group') {
                  moveLayerInTree(draggingLayerId, layer.id, layer.children?.length ?? 0);
                } else {
                  moveLayerInTree(
                    draggingLayerId,
                    layer.parentId,
                    Math.max(0, getSiblingIndex(layer.parentId, layer.id)),
                  );
                }

                setDraggingLayerId(null);
                setDropTarget(null);
              }}
              className={cn(
                "flex items-center px-1 py-1 cursor-pointer border-b border-ui-800 transition-colors relative",
                activeDoc.selectedLayerIds.includes(layer.id)
                  ? activeDoc.activeLayerId === layer.id
                    ? "bg-ui-600 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)]"
                    : "bg-ui-700/70"
                  : "hover:bg-ui-800",
                draggingLayerId === layer.id && "opacity-40"
              )}
              style={{ height: `${PANEL_PERFORMANCE_POLICY.layerRowHeight}px` }}
              >
              {dropTarget?.layerId === layer.id && dropTarget.mode === 'before' && (
                <div className="absolute left-0 right-0 top-0 h-px bg-ui-400 shadow-[0_0_0_1px_rgba(56,189,248,0.25)]" />
              )}
              {dropTarget?.layerId === layer.id && dropTarget.mode === 'inside' && (
                <div className="absolute inset-y-0 right-2 left-24 border border-dashed border-ui-400 bg-ui-500/10 pointer-events-none rounded" />
              )}
              <div style={{ width: `${layer.depth * 14}px` }} className="shrink-0" />
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  if (layer.kind === 'group') {
                    toggleGroupExpanded(layer.id);
                  }
                }}
                className="w-4 h-6 flex items-center justify-center shrink-0 text-gray-500 hover:text-gray-300 disabled:opacity-0"
                disabled={layer.kind !== 'group'}
                title={layer.kind === 'group' ? (layer.expanded ? 'Collapse Group' : 'Expand Group') : undefined}
              >
                {layer.kind === 'group' ? (layer.expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />) : <ChevronRight size={12} className="opacity-0" />}
              </button>
              <div 
                className="w-6 h-6 flex items-center justify-center shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLayerVisibility(activeDoc.id, layer.id);
                }}
              >
                {layer.visible ? <Eye size={14} className="text-gray-400" /> : <EyeOff size={14} className="text-gray-600" />}
              </div>
              
              <div
                className="w-8 h-8 checkerboard rounded-sm overflow-hidden border border-ui-700 flex items-center justify-center shrink-0 bg-white ml-1 mr-2"
                title={LAYER_PREVIEW_FALLBACK_TITLE}
              >
                {layer.name === 'Background' ? (
                  <div className="w-full h-full bg-white" />
                ) : layer.previewColor ? (
                  <div className="w-full h-full" style={{ backgroundColor: layer.previewColor }} />
                ) : (
                  <div className="text-[7px] text-gray-500 text-center leading-3 px-0.5">{LAYER_PREVIEW_FALLBACK_LABEL}</div>
                )}
              </div>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveLayer(activeDoc.id, layer.id);
                  setActiveEditTarget('mask');
                }}
                disabled={layer.kind === 'group'}
                className={cn(
                  'w-6 h-6 mr-2 rounded-sm border text-[9px] tracking-[0.18em] shrink-0 transition-colors disabled:opacity-30',
                  activeDoc.activeLayerId === layer.id && activeDoc.activeEditTarget === 'mask'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-ui-700 bg-ui-900 text-gray-500 hover:text-gray-300 hover:border-ui-500',
                )}
                title={layer.mask ? `Mask (${layer.mask.strokes.length} strokes)` : 'Target layer mask'}
              >
                M
              </button>
              
              <div className="flex-1 truncate text-xs flex items-center">
                {layer.isClippingMask && <CornerDownRight size={12} className="text-ui-400 mr-1 shrink-0" />}
                {getLayerIcon(layer.type)}
                <span className={cn("ml-2 truncate", activeDoc.activeLayerId === layer.id ? "text-white" : "text-gray-300")}>
                  {layer.name}
                </span>
                {layer.isFloatingSelection && (
                  <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] tracking-[0.18em] bg-amber-500/10 text-amber-200 border border-amber-300/30">
                    FLOAT
                  </span>
                )}
                {activeDoc.activeLayerId === layer.id && (
                  <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] tracking-[0.18em] bg-ui-900/90 text-ui-100 border border-ui-500/60">
                    ACTIVE
                  </span>
                )}
                {layer.mask && (
                  <span className="ml-2 text-[10px] text-amber-300/80">
                    {layer.mask.strokes.length}
                  </span>
                )}
              </div>
              
              <div 
                className="w-6 h-6 flex items-center justify-center shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLayerLock(activeDoc.id, layer.id);
                }}
              >
                {layer.locked && <Lock size={12} className="text-gray-400" />}
              </div>
            </div>
          ))}
          <div style={{ height: `${virtualWindow.afterHeight}px` }} />
        </div>

        {/* Layer Bottom Actions */}
        <div className="h-8 border-t border-ui-700 bg-ui-800 flex items-center justify-end px-2 space-x-2 shrink-0">
          <button
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors disabled:opacity-40"
            title={selectedLayers.length > 1 ? 'Delete Selected Layers' : 'Delete Layer'}
            disabled={!activeDoc.activeLayerId}
            onClick={() => deleteLayer(activeDoc.id)}
          >
            <Trash2 size={14} />
          </button>
          <button
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
            title="New Layer"
            onClick={() => addLayer(activeDoc.id, 'raster')}
          >
            <Plus size={14} />
          </button>
          <button
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors disabled:opacity-40"
            title={topLevelSelectedLayers.length > 1 ? `Group ${topLevelSelectedLayers.length} Selected Layers` : 'Group Active Layer'}
            disabled={!canGroupSelection}
            onClick={groupActiveLayer}
          >
            <Group size={14} />
          </button>
          <button
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors disabled:opacity-40"
            title="Ungroup Active Group"
            disabled={activeLayer?.kind !== 'group'}
            onClick={ungroupActiveLayer}
          >
            <Ungroup size={14} />
          </button>
          <button
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
            title="New Group"
            onClick={() => addLayer(activeDoc.id, 'group')}
          >
            <Folder size={14} />
          </button>
          <button
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
            title="New Adjustment Layer"
            onClick={() => addLayer(activeDoc.id, 'adjustment')}
          >
            <SlidersHorizontal size={14} />
          </button>
        </div>
      </div>
    </PanelContainer>
  );
};
