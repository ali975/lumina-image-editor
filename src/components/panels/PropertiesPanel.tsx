import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { PanelContainer } from './PanelContainer';
import { PanelNotice } from './PanelNotice';
import { usePanelThrottledValue } from './usePanelThrottledValue';

export const PropertiesPanel: React.FC = () => {
  const {
    documents,
    activeDocumentId,
    lastError,
    clearError,
    toolPresets,
    updateAdjustmentLayer,
    updateLayerAppearance,
    updateLayerEffects,
    updateLayerMask,
    updateLayerTransform,
    updateTextLayer,
    updateShapeLayer,
    setActiveEditTarget,
    setBackgroundRemovalTolerance,
    removeBackgroundFromActiveLayer,
  } = useEditorStore();
  const activeDoc = usePanelThrottledValue(documents.find(d => d.id === activeDocumentId));
  const activeLayer = usePanelThrottledValue(activeDoc?.layers.find(l => l.id === activeDoc.activeLayerId));
  const activeSceneLayer = activeDoc?.scene.layers.find((layer) => layer.id === activeLayer?.id);
  const adjustmentSettings = activeLayer?.kind === 'adjustment' ? activeLayer.adjustmentSettings : undefined;
  const selectionCount = activeDoc?.selectedLayerIds.length ?? 0;
  const isMultiSelection = selectionCount > 1;

  if (!activeDoc || !activeLayer) {
    return (
      <PanelContainer panelId="properties" height="h-48">
        <div className="p-4 text-center text-xs text-gray-500">No properties available</div>
      </PanelContainer>
    );
  }

  return (
    <PanelContainer panelId="properties" height="h-auto">
      <div className="p-3 text-xs flex flex-col space-y-4">
        <PanelNotice message={lastError} onDismiss={clearError} />
        <div>
          <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Edit Target</h4>
          {isMultiSelection && (
            <div className="mb-2 text-[11px] text-ui-400">{selectionCount} layers selected</div>
          )}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveEditTarget('layer')}
              className={`px-3 py-1 rounded transition-colors ${
                activeDoc.activeEditTarget === 'layer' ? 'bg-ui-600 text-white' : 'bg-ui-800 hover:bg-ui-700 text-gray-300'
              }`}
            >
              Layer Pixels
            </button>
            <button
              onClick={() => setActiveEditTarget('mask')}
              disabled={activeLayer.kind === 'group'}
              className={`px-3 py-1 rounded transition-colors disabled:opacity-40 ${
                activeDoc.activeEditTarget === 'mask'
                  ? 'bg-amber-600/70 text-white'
                  : 'bg-ui-800 hover:bg-ui-700 text-gray-300'
              }`}
            >
              Layer Mask
            </button>
          </div>
        </div>

        {activeLayer.kind === 'raster' && !isMultiSelection && (
          <div>
            <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Quick Actions</h4>
            <div className="flex flex-col gap-3">
              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">BG Tol</span>
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={toolPresets.backgroundRemovalTolerance}
                  onChange={(event) => setBackgroundRemovalTolerance(Number(event.target.value))}
                  className="flex-1 accent-ui-500"
                />
                <span className="w-8 text-right text-gray-300">{toolPresets.backgroundRemovalTolerance}</span>
              </label>
              <button
                onClick={() => void removeBackgroundFromActiveLayer()}
                disabled={activeLayer.locked}
                className="px-3 py-2 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white disabled:opacity-40"
              >
                Remove Background
              </button>
              <div className="text-[11px] text-gray-500">
                Removes edge-connected background pixels from the active raster layer without changing the rest of the document.
              </div>
            </div>
          </div>
        )}

        {/* Transform */}
        {!isMultiSelection && (
          <div>
            <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Transform</h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center space-x-2">
                <span className="text-gray-500 w-3">W</span>
                <input
                  type="number"
                  value={activeLayer.transform.width}
                  onChange={(event) => updateLayerTransform(activeLayer.id, { width: Number(event.target.value) })}
                  className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
                />
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-500 w-3">H</span>
                <input
                  type="number"
                  value={activeLayer.transform.height}
                  onChange={(event) => updateLayerTransform(activeLayer.id, { height: Number(event.target.value) })}
                  className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
                />
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-500 w-3">X</span>
                <input
                  type="number"
                  value={activeLayer.transform.x}
                  onChange={(event) => updateLayerTransform(activeLayer.id, { x: Number(event.target.value) })}
                  className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
                />
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-500 w-3">Y</span>
                <input
                  type="number"
                  value={activeLayer.transform.y}
                  onChange={(event) => updateLayerTransform(activeLayer.id, { y: Number(event.target.value) })}
                  className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
                />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateLayerTransform(activeLayer.id, { flipX: !activeLayer.transform.flipX })}
                className={`px-2 py-1 rounded border text-xs ${activeLayer.transform.flipX ? 'border-sky-400/60 bg-sky-500/20 text-sky-100' : 'border-ui-700 bg-ui-800 text-gray-300 hover:bg-ui-700'}`}
              >
                Flip X
              </button>
              <button
                type="button"
                onClick={() => updateLayerTransform(activeLayer.id, { flipY: !activeLayer.transform.flipY })}
                className={`px-2 py-1 rounded border text-xs ${activeLayer.transform.flipY ? 'border-sky-400/60 bg-sky-500/20 text-sky-100' : 'border-ui-700 bg-ui-800 text-gray-300 hover:bg-ui-700'}`}
              >
                Flip Y
              </button>
            </div>
          </div>
        )}

        <div>
          <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Appearance</h4>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center space-x-2">
              <span className="text-gray-500 w-8">Op</span>
              <input
                type="number"
                value={activeLayer.opacity}
                onChange={(event) => updateLayerAppearance(activeLayer.id, { opacity: Number(event.target.value) })}
                className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-gray-500 w-8">Mode</span>
              <select
                value={activeLayer.blendMode}
                onChange={(event) => updateLayerAppearance(activeLayer.id, { blendMode: event.target.value as typeof activeLayer.blendMode })}
                className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none capitalize"
              >
                <option value="normal">Normal</option>
                <option value="multiply">Multiply</option>
                <option value="screen">Screen</option>
                <option value="overlay">Overlay</option>
                <option value="soft-light">Soft Light</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Mask</h4>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center space-x-2">
              <span className="text-gray-500 w-12">Enabled</span>
              <input
                type="checkbox"
                checked={activeLayer.mask?.enabled ?? false}
                onChange={(event) => updateLayerMask(activeLayer.id, { enabled: event.target.checked })}
                className="accent-ui-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-gray-500 w-12">Linked</span>
              <input
                type="checkbox"
                checked={activeLayer.mask?.linked ?? false}
                onChange={(event) => updateLayerMask(activeLayer.id, { linked: event.target.checked })}
                className="accent-ui-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-gray-500 w-12">Density</span>
              <input
                type="number"
                value={activeLayer.mask?.density ?? 0}
                onChange={(event) => updateLayerMask(activeLayer.id, { density: Number(event.target.value) })}
                className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-gray-500 w-12">Feather</span>
              <input
                type="number"
                value={activeLayer.mask?.feather ?? 0}
                onChange={(event) => updateLayerMask(activeLayer.id, { feather: Number(event.target.value) })}
                className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
              />
            </div>
          </div>
          <div className="mt-2 text-[11px] text-gray-500">
            {activeLayer.mask
              ? `${activeLayer.mask.strokes.length} mask strokes recorded${activeLayer.mask.selectionBounds ? ` | selection seed ${activeLayer.mask.selectionBounds.width}x${activeLayer.mask.selectionBounds.height}` : ''}`
              : 'No explicit mask yet. Painting in mask mode will create one.'}
          </div>
        </div>

        {activeLayer.kind !== 'group' && activeLayer.kind !== 'adjustment' && (
          <div>
            <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Effects</h4>
            <div className="flex flex-col space-y-2">
              <label className="flex items-center justify-between gap-2">
                <span className="text-gray-500">Drop Shadow</span>
                <input
                  type="checkbox"
                  checked={activeLayer.effects?.dropShadow?.enabled ?? false}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      dropShadow: {
                        enabled: event.target.checked,
                        color: activeLayer.effects?.dropShadow?.color ?? '#0f172a',
                        opacity: activeLayer.effects?.dropShadow?.opacity ?? 45,
                        blur: activeLayer.effects?.dropShadow?.blur ?? 18,
                        offsetX: activeLayer.effects?.dropShadow?.offsetX ?? 12,
                        offsetY: activeLayer.effects?.dropShadow?.offsetY ?? 12,
                      },
                    })
                  }
                  className="accent-ui-500"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={activeLayer.effects?.dropShadow?.color ?? '#0f172a'}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      dropShadow: {
                        enabled: activeLayer.effects?.dropShadow?.enabled ?? true,
                        color: event.target.value,
                        opacity: activeLayer.effects?.dropShadow?.opacity ?? 45,
                        blur: activeLayer.effects?.dropShadow?.blur ?? 18,
                        offsetX: activeLayer.effects?.dropShadow?.offsetX ?? 12,
                        offsetY: activeLayer.effects?.dropShadow?.offsetY ?? 12,
                      },
                    })
                  }
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none uppercase"
                />
                <input
                  type="number"
                  value={activeLayer.effects?.dropShadow?.opacity ?? 45}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      dropShadow: {
                        enabled: activeLayer.effects?.dropShadow?.enabled ?? true,
                        color: activeLayer.effects?.dropShadow?.color ?? '#0f172a',
                        opacity: Number(event.target.value),
                        blur: activeLayer.effects?.dropShadow?.blur ?? 18,
                        offsetX: activeLayer.effects?.dropShadow?.offsetX ?? 12,
                        offsetY: activeLayer.effects?.dropShadow?.offsetY ?? 12,
                      },
                    })
                  }
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={activeLayer.effects?.dropShadow?.blur ?? 18}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      dropShadow: {
                        enabled: activeLayer.effects?.dropShadow?.enabled ?? true,
                        color: activeLayer.effects?.dropShadow?.color ?? '#0f172a',
                        opacity: activeLayer.effects?.dropShadow?.opacity ?? 45,
                        blur: Number(event.target.value),
                        offsetX: activeLayer.effects?.dropShadow?.offsetX ?? 12,
                        offsetY: activeLayer.effects?.dropShadow?.offsetY ?? 12,
                      },
                    })
                  }
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                />
                <input
                  type="number"
                  value={activeLayer.effects?.dropShadow?.offsetX ?? 12}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      dropShadow: {
                        enabled: activeLayer.effects?.dropShadow?.enabled ?? true,
                        color: activeLayer.effects?.dropShadow?.color ?? '#0f172a',
                        opacity: activeLayer.effects?.dropShadow?.opacity ?? 45,
                        blur: activeLayer.effects?.dropShadow?.blur ?? 18,
                        offsetX: Number(event.target.value),
                        offsetY: activeLayer.effects?.dropShadow?.offsetY ?? 12,
                      },
                    })
                  }
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                />
                <input
                  type="number"
                  value={activeLayer.effects?.dropShadow?.offsetY ?? 12}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      dropShadow: {
                        enabled: activeLayer.effects?.dropShadow?.enabled ?? true,
                        color: activeLayer.effects?.dropShadow?.color ?? '#0f172a',
                        opacity: activeLayer.effects?.dropShadow?.opacity ?? 45,
                        blur: activeLayer.effects?.dropShadow?.blur ?? 18,
                        offsetX: activeLayer.effects?.dropShadow?.offsetX ?? 12,
                        offsetY: Number(event.target.value),
                      },
                    })
                  }
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                />
              </div>

              <label className="flex items-center justify-between gap-2 mt-2">
                <span className="text-gray-500">Stroke</span>
                <input
                  type="checkbox"
                  checked={activeLayer.effects?.stroke?.enabled ?? false}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      stroke: {
                        enabled: event.target.checked,
                        color: activeLayer.effects?.stroke?.color ?? '#ffffff',
                        size: activeLayer.effects?.stroke?.size ?? 2,
                      },
                    })
                  }
                  className="accent-ui-500"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={activeLayer.effects?.stroke?.color ?? '#ffffff'}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      stroke: {
                        enabled: activeLayer.effects?.stroke?.enabled ?? true,
                        color: event.target.value,
                        size: activeLayer.effects?.stroke?.size ?? 2,
                      },
                    })
                  }
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none uppercase"
                />
                <input
                  type="number"
                  value={activeLayer.effects?.stroke?.size ?? 2}
                  onChange={(event) =>
                    updateLayerEffects(activeLayer.id, {
                      stroke: {
                        enabled: activeLayer.effects?.stroke?.enabled ?? true,
                        color: activeLayer.effects?.stroke?.color ?? '#ffffff',
                        size: Number(event.target.value),
                      },
                    })
                  }
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {activeSceneLayer && (
          <div>
            <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Buffer</h4>
            <div className="grid grid-cols-2 gap-2 text-gray-300">
              <div>Layout: {activeSceneLayer.buffer.layout}</div>
              <div>Format: {activeSceneLayer.buffer.format}</div>
              <div>Tile: {activeSceneLayer.buffer.tileWidth} x {activeSceneLayer.buffer.tileHeight}</div>
              <div>Allocated: {activeSceneLayer.buffer.allocatedTiles}</div>
              <div>Dirty: {activeSceneLayer.buffer.dirtyTiles}</div>
              <div>{activeSceneLayer.buffer.largeDocumentMode ? 'Large Doc Mode' : 'Standard Doc Mode'}</div>
            </div>
          </div>
        )}

        {activeLayer.kind === 'adjustment' && adjustmentSettings && (
          <div>
            <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Adjustment</h4>
            <div className="flex flex-col space-y-3">
              <select
                value={activeLayer.adjustment}
                onChange={(event) => updateAdjustmentLayer(activeLayer.id, { adjustment: event.target.value as NonNullable<typeof activeLayer.adjustment> })}
                className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
              >
                <option value="levels">Levels</option>
                <option value="curves">Curves</option>
                <option value="hue-saturation">Hue/Saturation</option>
                <option value="vibrance">Vibrance</option>
              </select>

              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">Strength</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={activeLayer.adjustmentStrength ?? 0}
                  onChange={(event) => updateAdjustmentLayer(activeLayer.id, { strength: Number(event.target.value) })}
                  className="flex-1 accent-ui-500"
                />
                <span className="w-10 text-right text-gray-300">{activeLayer.adjustmentStrength ?? 0}</span>
              </label>

              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">Bright</span>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={adjustmentSettings.brightness}
                  onChange={(event) => updateAdjustmentLayer(activeLayer.id, { brightness: Number(event.target.value) })}
                  className="flex-1 accent-ui-500"
                />
                <span className="w-10 text-right text-gray-300">{adjustmentSettings.brightness}</span>
              </label>

              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">Contrast</span>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={adjustmentSettings.contrast}
                  onChange={(event) => updateAdjustmentLayer(activeLayer.id, { contrast: Number(event.target.value) })}
                  className="flex-1 accent-ui-500"
                />
                <span className="w-10 text-right text-gray-300">{adjustmentSettings.contrast}</span>
              </label>

              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">Saturation</span>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={adjustmentSettings.saturation}
                  onChange={(event) => updateAdjustmentLayer(activeLayer.id, { saturation: Number(event.target.value) })}
                  className="flex-1 accent-ui-500"
                />
                <span className="w-10 text-right text-gray-300">{adjustmentSettings.saturation}</span>
              </label>

              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">Hue</span>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={adjustmentSettings.hue}
                  onChange={(event) => updateAdjustmentLayer(activeLayer.id, { hue: Number(event.target.value) })}
                  className="flex-1 accent-ui-500"
                />
                <span className="w-10 text-right text-gray-300">{adjustmentSettings.hue}</span>
              </label>

              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">Vibrance</span>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={adjustmentSettings.vibrance}
                  onChange={(event) => updateAdjustmentLayer(activeLayer.id, { vibrance: Number(event.target.value) })}
                  className="flex-1 accent-ui-500"
                />
                <span className="w-10 text-right text-gray-300">{adjustmentSettings.vibrance}</span>
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-gray-500">Black</span>
                  <input
                    type="number"
                    min="0"
                    max="254"
                    value={adjustmentSettings.levels.inputBlack}
                    onChange={(event) =>
                      updateAdjustmentLayer(activeLayer.id, {
                        levels: {
                          ...adjustmentSettings.levels,
                          inputBlack: Number(event.target.value),
                        },
                      })
                    }
                    className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-gray-500">Gamma</span>
                  <input
                    type="number"
                    min="0.1"
                    max="9.99"
                    step="0.1"
                    value={adjustmentSettings.levels.gamma}
                    onChange={(event) =>
                      updateAdjustmentLayer(activeLayer.id, {
                        levels: {
                          ...adjustmentSettings.levels,
                          gamma: Number(event.target.value),
                        },
                      })
                    }
                    className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-gray-500">White</span>
                  <input
                    type="number"
                    min="1"
                    max="255"
                    value={adjustmentSettings.levels.inputWhite}
                    onChange={(event) =>
                      updateAdjustmentLayer(activeLayer.id, {
                        levels: {
                          ...adjustmentSettings.levels,
                          inputWhite: Number(event.target.value),
                        },
                      })
                    }
                    className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2">
                <span className="w-20 text-gray-500">LUT</span>
                <select
                  value={adjustmentSettings.lutPreset}
                  onChange={(event) =>
                    updateAdjustmentLayer(activeLayer.id, {
                      lutPreset: event.target.value as 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange',
                    })
                  }
                  className="flex-1 bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                >
                  <option value="none">None</option>
                  <option value="warm">Warm</option>
                  <option value="cool">Cool</option>
                  <option value="mono">Mono</option>
                  <option value="teal-orange">Teal / Orange</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* Appearance based on layer type */}
        {activeLayer.type === 'text' && (
          <div>
            <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Character</h4>
            <div className="flex flex-col space-y-2">
              <input
                type="text"
                value={activeLayer.fontFamily ?? ''}
                onChange={(event) => updateTextLayer(activeLayer.id, { fontFamily: event.target.value })}
                className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none w-full"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={activeLayer.textContent ?? ''}
                  onChange={(event) => updateTextLayer(activeLayer.id, { text: event.target.value })}
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                />
                <div className="flex items-center space-x-1">
                  <input
                    type="number"
                    value={activeLayer.fontSize ?? 0}
                    onChange={(event) => updateTextLayer(activeLayer.id, { fontSize: Number(event.target.value) })}
                    className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
                  />
                  <span className="text-gray-500">pt</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={activeLayer.textMode ?? 'point'}
                  onChange={(event) => updateTextLayer(activeLayer.id, { mode: event.target.value as 'point' | 'box' })}
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                >
                  <option value="point">Point Text</option>
                  <option value="box">Box Text</option>
                </select>
                <select
                  value={activeLayer.textAlign ?? 'left'}
                  onChange={(event) => updateTextLayer(activeLayer.id, { align: event.target.value as 'left' | 'center' | 'right' })}
                  className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center space-x-1">
                  <input
                    type="number"
                    value={activeLayer.tracking ?? 0}
                    onChange={(event) => updateTextLayer(activeLayer.id, { tracking: Number(event.target.value) })}
                    className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
                  />
                  <span className="text-gray-500">Track</span>
                </div>
                <div className="flex items-center space-x-1">
                  <input
                    type="number"
                    step="0.1"
                    value={activeLayer.leading ?? 1.1}
                    onChange={(event) => updateTextLayer(activeLayer.id, { leading: Number(event.target.value) })}
                    className="bg-ui-800 border border-ui-700 rounded px-1 py-1 w-full outline-none"
                  />
                  <span className="text-gray-500">Lead</span>
                </div>
              </div>
              <input
                type="text"
                value={activeLayer.textColor ?? ''}
                onChange={(event) => updateTextLayer(activeLayer.id, { color: event.target.value })}
                className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none w-full uppercase"
              />
            </div>
          </div>
        )}

        {activeLayer.type === 'shape' && (
          <div>
            <h4 className="font-semibold text-gray-400 mb-2 border-b border-ui-700 pb-1">Shape</h4>
            <div className="grid grid-cols-2 gap-2 mb-3">
              <select
                value={activeLayer.shapePrimitive ?? 'rectangle'}
                onChange={(event) =>
                  updateShapeLayer(activeLayer.id, {
                    shape: event.target.value as 'rectangle' | 'ellipse' | 'line' | 'path',
                  })
                }
                className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
              >
                <option value="rectangle">Rectangle</option>
                <option value="ellipse">Ellipse</option>
                <option value="line">Line</option>
                <option value="path">Path</option>
              </select>
              <select
                value={activeLayer.booleanOperation ?? 'add'}
                onChange={(event) =>
                  updateShapeLayer(activeLayer.id, {
                    booleanOperation: event.target.value as 'add' | 'subtract' | 'intersect' | 'exclude',
                  })
                }
                className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
              >
                <option value="add">Add</option>
                <option value="subtract">Subtract</option>
                <option value="intersect">Intersect</option>
                <option value="exclude">Exclude</option>
              </select>
              <input
                type="number"
                value={activeLayer.strokeWidth ?? 0}
                onChange={(event) => updateShapeLayer(activeLayer.id, { strokeWidth: Number(event.target.value) })}
                className="bg-ui-800 border border-ui-700 rounded px-2 py-1 outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-gray-300">
              <div>Primitive: {activeLayer.shapePrimitive ?? 'rectangle'}</div>
              <div>Boolean: {activeLayer.booleanOperation ?? 'add'}</div>
              <div>Stroke: {activeLayer.strokeWidth ?? 0}px</div>
              <div>Vector Mask: {activeLayer.vectorMask?.enabled ? 'Enabled' : 'None'}</div>
              <div>Path Points: {activeLayer.path?.points.length ?? activeLayer.vectorMask?.path.points.length ?? 0}</div>
            </div>
          </div>
        )}
      </div>
    </PanelContainer>
  );
};
