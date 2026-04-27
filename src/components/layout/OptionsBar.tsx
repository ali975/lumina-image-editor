import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { Settings, AlignLeft, AlignCenter, AlignRight, Type, WandSparkles, SquareDashedMousePointer } from 'lucide-react';
import type { BrushPresetId } from '../../core/types';
import { MOVE_TOOL_PRIMARY_COPY, MOVE_TOOL_SECONDARY_COPY, TEXT_WEIGHT_STATUS_COPY } from '../../ui/trustCopy';

type VisibleBrushPreset = {
  id: BrushPresetId;
  label: string;
  hint: string;
  settings: {
    presetId: BrushPresetId;
    size: number;
    hardness: number;
    opacity: number;
    flow: number;
    spacing: number;
    smoothing: number;
  };
};

const BRUSH_PRESET_OPTIONS: VisibleBrushPreset[] = [
  {
    id: 'soft-round',
    label: 'Soft Round',
    hint: 'Soft edge blending',
    settings: { presetId: 'soft-round', size: 48, hardness: 28, opacity: 100, flow: 100, spacing: 14, smoothing: 18 },
  },
  {
    id: 'hard-round',
    label: 'Hard Round',
    hint: 'Crisp round edge',
    settings: { presetId: 'hard-round', size: 36, hardness: 96, opacity: 100, flow: 100, spacing: 12, smoothing: 10 },
  },
  {
    id: 'airbrush',
    label: 'Airbrush',
    hint: 'Low flow buildup',
    settings: { presetId: 'airbrush', size: 72, hardness: 18, opacity: 100, flow: 32, spacing: 6, smoothing: 24 },
  },
  {
    id: 'marker',
    label: 'Marker',
    hint: 'Dense paint feel',
    settings: { presetId: 'marker', size: 28, hardness: 72, opacity: 92, flow: 78, spacing: 8, smoothing: 12 },
  },
  {
    id: 'precision',
    label: 'Precision',
    hint: 'Tight controlled stroke',
    settings: { presetId: 'precision', size: 12, hardness: 100, opacity: 100, flow: 100, spacing: 2, smoothing: 4 },
  },
];

const ERASER_PRESET_OPTIONS: VisibleBrushPreset[] = [
  {
    id: 'soft-round',
    label: 'Soft Eraser',
    hint: 'Feathered erase',
    settings: { presetId: 'soft-round', size: 48, hardness: 24, opacity: 100, flow: 100, spacing: 14, smoothing: 18 },
  },
  {
    id: 'hard-round',
    label: 'Hard Eraser',
    hint: 'Firm edge removal',
    settings: { presetId: 'hard-round', size: 36, hardness: 100, opacity: 100, flow: 100, spacing: 10, smoothing: 10 },
  },
  {
    id: 'airbrush',
    label: 'Airbrush Eraser',
    hint: 'Low flow transparency',
    settings: { presetId: 'airbrush', size: 72, hardness: 18, opacity: 100, flow: 28, spacing: 6, smoothing: 24 },
  },
  {
    id: 'precision',
    label: 'Precision Eraser',
    hint: 'Small exact cleanup',
    settings: { presetId: 'precision', size: 10, hardness: 100, opacity: 100, flow: 100, spacing: 2, smoothing: 4 },
  },
];

export const OptionsBar: React.FC = () => {
  const activeTool = useEditorStore((state) => state.activeTool);
  const activeDoc = useEditorStore((state) => state.documents.find((doc) => doc.id === state.activeDocumentId));
  const activeLayer = activeDoc?.layers.find((layer) => layer.id === activeDoc.activeLayerId);
  const brush = useEditorStore((state) => state.brush);
  const {
    selectAll,
    clearSelection,
    invertSelection,
    selectActiveLayerBounds,
    cropToSelection,
    commitPendingCrop,
    cancelPendingCrop,
    anchorFloatingSelection,
    setSelectionFeather,
    setSelectionCombineMode,
    toggleQuickMask,
    expandSelection,
    contractSelection,
    createMaskFromSelection,
    selectFromActiveMask,
    setBrushSettings,
    toolPresets,
    setTextToolMode,
    setShapePrimitive,
    setMagicWandTolerance,
    setGradientReverse,
    setActiveEditTarget,
    updateTextLayer,
  } = useEditorStore();
  const visibleBrushPresets = activeTool === 'eraser' ? ERASER_PRESET_OPTIONS : BRUSH_PRESET_OPTIONS;
  
  // Render contextual options based on active tool
  const renderToolOptions = () => {
    switch (activeTool) {
      case 'text':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
              <Type size={14} className="text-ui-400" />
              <select
                value={activeLayer?.kind === 'text' ? activeLayer.fontFamily ?? 'Inter' : 'Inter'}
                onChange={(event) => activeLayer?.kind === 'text' && updateTextLayer(activeLayer.id, { fontFamily: event.target.value })}
                className="bg-ui-900 border border-ui-700 rounded px-2 py-0.5 text-xs outline-none"
              >
                <option>Inter</option>
                <option>Roboto</option>
                <option>Helvetica</option>
              </select>
              <input
                type="number"
                value={activeLayer?.kind === 'text' ? activeLayer.fontSize ?? 24 : 24}
                onChange={(event) => activeLayer?.kind === 'text' && updateTextLayer(activeLayer.id, { fontSize: Number(event.target.value) })}
                className="bg-ui-900 border border-ui-700 rounded px-2 py-0.5 text-xs w-14 outline-none"
              />
              <span className="text-xs text-gray-400">px</span>
              <span className="text-xs text-amber-300/90">{TEXT_WEIGHT_STATUS_COPY}</span>
            </div>
            
            <div className="flex items-center space-x-1 border-r border-ui-700 pr-4">
              <button
                onClick={() => activeLayer?.kind === 'text' && updateTextLayer(activeLayer.id, { align: 'left' })}
                className={`p-1 rounded ${activeLayer?.kind === 'text' && activeLayer.textAlign === 'left' ? 'bg-ui-600 text-white' : 'hover:bg-ui-700'}`}
              >
                <AlignLeft size={14} />
              </button>
              <button
                onClick={() => activeLayer?.kind === 'text' && updateTextLayer(activeLayer.id, { align: 'center' })}
                className={`p-1 rounded ${activeLayer?.kind === 'text' && activeLayer.textAlign === 'center' ? 'bg-ui-600 text-white' : 'hover:bg-ui-700'}`}
              >
                <AlignCenter size={14} />
              </button>
              <button
                onClick={() => activeLayer?.kind === 'text' && updateTextLayer(activeLayer.id, { align: 'right' })}
                className={`p-1 rounded ${activeLayer?.kind === 'text' && activeLayer.textAlign === 'right' ? 'bg-ui-600 text-white' : 'hover:bg-ui-700'}`}
              >
                <AlignRight size={14} />
              </button>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={activeLayer?.kind === 'text' ? activeLayer.textColor ?? '#ffffff' : '#ffffff'}
                onChange={(event) => activeLayer?.kind === 'text' && updateTextLayer(activeLayer.id, { color: event.target.value })}
                className="bg-ui-900 border border-ui-700 rounded px-2 py-0.5 text-xs w-24 outline-none uppercase"
              />
            </div>

            <div className="flex items-center space-x-2 border-l border-ui-700 pl-4">
              <button
                onClick={() => setTextToolMode('point')}
                className={`px-2 py-1 rounded text-xs ${toolPresets.textMode === 'point' ? 'bg-ui-600 text-white' : 'hover:bg-ui-700 text-gray-300'}`}
              >
                Point
              </button>
              <button
                onClick={() => setTextToolMode('box')}
                className={`px-2 py-1 rounded text-xs ${toolPresets.textMode === 'box' ? 'bg-ui-600 text-white' : 'hover:bg-ui-700 text-gray-300'}`}
              >
                Box
              </button>
            </div>

            <div className="flex items-center space-x-2 border-l border-ui-700 pl-4 text-xs text-gray-400">
              <span>Click to place or edit text.</span>
              <span className="text-gray-300">Enter</span>
              <span>apply</span>
              <span className="text-gray-300">Shift+Enter</span>
              <span>new line</span>
              <span className="text-gray-300">Esc</span>
              <span>cancel</span>
            </div>
          </div>
        );
        
      case 'brush':
      case 'pencil':
      case 'eraser':
      case 'clone':
      case 'healing':
      case 'blur':
      case 'dodge':
      case 'historyBrush':
        return (
          <div className="flex items-center space-x-4">
            {(activeTool === 'brush' || activeTool === 'pencil' || activeTool === 'eraser') && (
              <div className="flex items-center space-x-1 border-r border-ui-700 pr-4">
                <button
                  onClick={() => setActiveEditTarget('layer')}
                  className={`px-2 py-1 rounded text-xs transition-colors ${
                    activeDoc?.activeEditTarget === 'layer' ? 'bg-ui-600 text-white' : 'hover:bg-ui-700 text-gray-300'
                  }`}
                >
                  Layer
                </button>
                <button
                  onClick={() => setActiveEditTarget('mask')}
                  disabled={!activeLayer || activeLayer.kind === 'group'}
                  className={`px-2 py-1 rounded text-xs transition-colors disabled:opacity-40 ${
                    activeDoc?.activeEditTarget === 'mask' ? 'bg-amber-600/70 text-white' : 'hover:bg-ui-700 text-gray-300'
                  }`}
                >
                  Mask
                </button>
              </div>
            )}

            {(activeTool === 'brush' || activeTool === 'eraser') && (
              <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
                <span className="text-xs text-gray-400">Brush Type:</span>
                <div className="flex items-center gap-1">
                  {visibleBrushPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.hint}
                      onClick={() => setBrushSettings(preset.settings)}
                      className={`px-2 py-1 rounded text-xs transition-colors ${
                        brush.presetId === preset.id ? 'bg-ui-500 text-white' : 'bg-ui-900 text-gray-300 hover:bg-ui-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(activeTool === 'brush' || activeTool === 'eraser') && (
              <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
                <span className="text-xs text-gray-400">Preview:</span>
                <div className="relative flex h-7 w-14 items-center justify-center rounded border border-ui-700 bg-ui-900">
                  <div
                    className="rounded-full border border-white/90"
                    style={{
                      width: `${Math.max(4, Math.min(24, brush.size / 3))}px`,
                      height: `${Math.max(4, Math.min(24, brush.size / 3))}px`,
                      opacity: Math.max(0.25, brush.opacity / 100),
                    }}
                  />
                </div>
                <div className="text-[11px] text-gray-400 leading-4">
                  <div>{brush.size}px</div>
                  <div>{brush.hardness}% hard</div>
                </div>
              </div>
            )}

            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
              <span className="text-xs text-gray-400">Size:</span>
              <input
                type="range"
                min="1"
                max="1000"
                value={activeTool === 'pencil' ? 1 : brush.size}
                onChange={(event) => setBrushSettings({ size: Number(event.target.value) })}
                disabled={activeTool === 'pencil'}
                className="w-24 accent-ui-500"
              />
              <input
                type="number"
                value={activeTool === 'pencil' ? 1 : brush.size}
                onChange={(event) => setBrushSettings({ size: Number(event.target.value) })}
                disabled={activeTool === 'pencil'}
                className="bg-ui-900 border border-ui-700 rounded px-1 py-0.5 text-xs w-16 outline-none"
              />
            </div>
            
            {activeTool === 'brush' || activeTool === 'eraser' ? (
              <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
                <span className="text-xs text-gray-400">Hardness:</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={brush.hardness}
                  onChange={(event) => setBrushSettings({ hardness: Number(event.target.value) })}
                  className="w-24 accent-ui-500"
                />
                <span className="text-xs">{brush.hardness}%</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2 border-r border-ui-700 pr-4 text-xs text-gray-400">
                <span>{activeTool === 'pencil' ? 'Exact 1px hard painting.' : 'Clone/retouch commits into raster history.'}</span>
              </div>
            )}

            {activeTool === 'pencil' ? (
              <div className="flex items-center space-x-2 border-r border-ui-700 pr-4 text-xs text-gray-400">
                <span>Pixel-perfect</span>
                <span className="text-gray-300">1px</span>
                <span>hard edge</span>
                <span className="text-gray-300">100%</span>
                <span>opacity</span>
              </div>
            ) : (
              <>
                <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
                  <span className="text-xs text-gray-400">Opacity:</span>
                  <input
                    type="number"
                    value={brush.opacity}
                    onChange={(event) => setBrushSettings({ opacity: Number(event.target.value) })}
                    className="bg-ui-900 border border-ui-700 rounded px-1 py-0.5 text-xs w-12 outline-none"
                  />
                  <span className="text-xs">%</span>
                </div>

                <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
                  <span className="text-xs text-gray-400">Flow:</span>
                  <input
                    type="number"
                    value={brush.flow}
                    onChange={(event) => setBrushSettings({ flow: Number(event.target.value) })}
                    className="bg-ui-900 border border-ui-700 rounded px-1 py-0.5 text-xs w-12 outline-none"
                  />
                  <span className="text-xs">%</span>
                </div>

                <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
                  <span className="text-xs text-gray-400">Spacing:</span>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={brush.spacing}
                    onChange={(event) => setBrushSettings({ spacing: Number(event.target.value) })}
                    className="w-20 accent-ui-500"
                  />
                  <span className="text-xs">{brush.spacing}%</span>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-400">Smooth:</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={brush.smoothing}
                    onChange={(event) => setBrushSettings({ smoothing: Number(event.target.value) })}
                    className="w-20 accent-ui-500"
                  />
                  <span className="text-xs">{brush.smoothing}%</span>
                </div>
              </>
            )}

            {(activeTool === 'clone' || activeTool === 'healing') && (
              <div
                className={`flex items-center space-x-2 border-l border-ui-700 pl-4 text-xs ${
                  activeDoc?.cloneSourcePoint ? 'text-emerald-300/90' : 'text-amber-300/90'
                }`}
              >
                <span>{activeDoc?.cloneSourcePoint ? 'Sample ready' : 'Alt-click'}</span>
                <span>
                  {activeDoc?.cloneSourcePoint
                    ? `${Math.round(activeDoc.cloneSourcePoint.x)}, ${Math.round(activeDoc.cloneSourcePoint.y)}`
                    : activeTool === 'clone'
                      ? 'set clone source'
                      : 'set healing source'}
                </span>
              </div>
            )}

            {activeTool === 'historyBrush' && (
              <div className="flex items-center space-x-2 border-l border-ui-700 pl-4 text-xs text-sky-300/90">
                <span>History source</span>
                <span>restores from the layer&apos;s committed base</span>
              </div>
            )}

            {activeDoc?.activeEditTarget === 'mask' && activeTool !== 'clone' && activeTool !== 'healing' && activeTool !== 'blur' && activeTool !== 'dodge' && activeTool !== 'historyBrush' && (
              <div className="flex items-center space-x-2 border-l border-ui-700 pl-4 text-xs text-amber-300/90">
                <span>Brush hides, Eraser reveals</span>
              </div>
            )}
          </div>
        );

      case 'pen':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4 text-xs text-gray-400">
              <span>Click to place points.</span>
              <span className="text-gray-300">Double Click</span>
              <span>commit path</span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-gray-400">
              <span>{activeDoc?.activeEditTarget === 'mask' ? 'Commits a vector mask on the active layer.' : 'Commits a path shape layer.'}</span>
            </div>
          </div>
        );
        
      case 'move':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4 text-xs text-gray-400">
              <span>Drag to move the active layer.</span>
              <span className="text-gray-300">Drag</span>
              <span>keeps movement on the selected target.</span>
            </div>

            {activeLayer?.isFloatingSelection && (
              <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
                <button
                  onClick={() => void anchorFloatingSelection()}
                  className="px-2 py-1 text-xs rounded bg-amber-600/70 hover:bg-amber-500 text-white"
                >
                  Anchor Floating Selection
                </button>
                <span className="text-xs text-amber-200/90">
                  Source: {activeLayer.floatingSelectionSourceLayerId ?? 'Detached'}
                </span>
              </div>
            )}

            <div className="flex items-center space-x-2 text-xs text-gray-400">
              <span>{MOVE_TOOL_PRIMARY_COPY}</span>
              <span className="text-gray-300">{MOVE_TOOL_SECONDARY_COPY}</span>
            </div>
          </div>
        );

      case 'crop':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
              <button
                onClick={cropToSelection}
                disabled={activeDoc?.selection.mode !== 'bounds'}
                className="px-2 py-1 text-xs rounded bg-ui-700 hover:bg-ui-600 disabled:opacity-40"
              >
                Crop To Selection
              </button>
              <button
                onClick={commitPendingCrop}
                disabled={!activeDoc?.cropPreview}
                className="px-2 py-1 text-xs rounded bg-ui-500 hover:bg-ui-400 text-white disabled:opacity-40"
              >
                Apply Crop
              </button>
              <button
                onClick={cancelPendingCrop}
                disabled={!activeDoc?.cropPreview}
                className="px-2 py-1 text-xs rounded hover:bg-ui-700 disabled:opacity-40"
              >
                Cancel
              </button>
            </div>

            <div className="flex items-center space-x-2 text-xs text-gray-400">
              <span>Drag on canvas to define crop bounds.</span>
              {activeDoc?.cropPreview && (
                <span className="text-gray-300">
                  {activeDoc.cropPreview.width} x {activeDoc.cropPreview.height}
                </span>
              )}
              <span className="text-gray-300">Enter</span>
              <span>apply</span>
              <span className="text-gray-300">Esc</span>
              <span>cancel</span>
            </div>
          </div>
        );

      case 'gradient':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4 text-xs text-gray-400">
              <span>Linear Gradient</span>
            </div>
            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4 text-xs text-gray-400">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={toolPresets.gradientReverse}
                  onChange={(event) => setGradientReverse(event.target.checked)}
                  className="accent-ui-500"
                />
                <span>Reverse</span>
              </label>
            </div>
            <div className="flex items-center space-x-2 text-xs text-gray-400">
              <span>Drag on a raster layer to create a gradient fill.</span>
              <span className="text-gray-300">Primary</span>
              <span>to</span>
              <span className="text-gray-300">Secondary</span>
              {activeDoc?.selection.bounds && (
                <>
                  <span>|</span>
                  <span>Clips to selection bounds when active.</span>
                </>
              )}
            </div>
          </div>
        );

      case 'rectangle':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1 border-r border-ui-700 pr-4">
              {[
                ['rectangle', 'Rectangle'],
                ['ellipse', 'Ellipse'],
                ['line', 'Line'],
              ].map(([primitive, label]) => (
                <button
                  key={primitive}
                  onClick={() => setShapePrimitive(primitive as 'rectangle' | 'ellipse' | 'line')}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    toolPresets.shapePrimitive === primitive ? 'bg-ui-600 text-white' : 'hover:bg-ui-700 text-gray-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center space-x-2 text-xs text-gray-400">
              <span>Drag on canvas to create rectangle, ellipse, or line shapes. Use the Pen tool for path work.</span>
            </div>
          </div>
        );

      case 'marquee':
      case 'lasso':
      case 'wand':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1 border-r border-ui-700 pr-4">
              {[
                ['replace', 'Replace'],
                ['add', 'Add'],
                ['subtract', 'Subtract'],
                ['intersect', 'Intersect'],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => setSelectionCombineMode(mode as 'replace' | 'add' | 'subtract' | 'intersect')}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    activeDoc?.selectionCombineMode === mode ? 'bg-ui-600 text-white' : 'hover:bg-ui-700 text-gray-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
              <SquareDashedMousePointer size={14} className="text-ui-400" />
              <button onClick={selectAll} className="px-2 py-1 text-xs rounded bg-ui-700 hover:bg-ui-600">
                Select All
              </button>
              <button onClick={clearSelection} className="px-2 py-1 text-xs rounded hover:bg-ui-700">
                Deselect
              </button>
              <button onClick={invertSelection} className="px-2 py-1 text-xs rounded hover:bg-ui-700">
                Invert
              </button>
            </div>

            <div className="flex items-center space-x-2 border-r border-ui-700 pr-4">
              <WandSparkles size={14} className="text-ui-400" />
              <button onClick={selectActiveLayerBounds} className="px-2 py-1 text-xs rounded hover:bg-ui-700">
                From Layer Bounds
              </button>
              <button
                onClick={createMaskFromSelection}
                disabled={activeDoc?.selection.mode !== 'bounds' || !activeLayer || activeLayer.kind === 'group'}
                className="px-2 py-1 text-xs rounded hover:bg-ui-700 disabled:opacity-40"
              >
                Mask From Selection
              </button>
              <button
                onClick={selectFromActiveMask}
                disabled={!activeLayer?.mask}
                className="px-2 py-1 text-xs rounded hover:bg-ui-700 disabled:opacity-40"
              >
                Selection From Mask
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-400">Feather:</span>
              <input
                type="range"
                min="0"
                max="250"
                value={activeDoc?.selection.feather ?? 0}
                onChange={(event) => setSelectionFeather(Number(event.target.value))}
                className="w-24 accent-ui-500"
              />
              <span className="text-xs text-gray-300 w-8">{activeDoc?.selection.feather ?? 0}px</span>
            </div>

            {activeTool === 'wand' && (
              <div className="flex items-center space-x-2 border-l border-ui-700 pl-4">
                <span className="text-xs text-gray-400">Tolerance:</span>
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={toolPresets.magicWandTolerance}
                  onChange={(event) => setMagicWandTolerance(Number(event.target.value))}
                  className="w-24 accent-ui-500"
                />
                <span className="text-xs text-gray-300 w-8">{toolPresets.magicWandTolerance}</span>
              </div>
            )}

            <div className="flex items-center space-x-2 border-l border-ui-700 pl-4">
              <button
                onClick={() => contractSelection(8)}
                disabled={activeDoc?.selection.mode !== 'bounds'}
                className="px-2 py-1 text-xs rounded hover:bg-ui-700 disabled:opacity-40"
              >
                Contract
              </button>
              <button
                onClick={() => expandSelection(8)}
                disabled={activeDoc?.selection.mode !== 'bounds'}
                className="px-2 py-1 text-xs rounded hover:bg-ui-700 disabled:opacity-40"
              >
                Expand
              </button>
              <button
                onClick={toggleQuickMask}
                className={`px-2 py-1 text-xs rounded transition-colors ${
                  activeDoc?.quickMaskEnabled ? 'bg-rose-600/70 text-white' : 'hover:bg-ui-700 text-gray-300'
                }`}
              >
                Quick Mask
              </button>
            </div>
          </div>
        );
        
      default:
        return (
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <Settings size={14} />
            <span>Options for {activeTool} tool will appear here.</span>
          </div>
        );
    }
  };

  return (
    <div className="flex items-center h-10 bg-ui-800 border-b border-ui-700 px-3 overflow-x-auto">
      {renderToolOptions()}
    </div>
  );
};
