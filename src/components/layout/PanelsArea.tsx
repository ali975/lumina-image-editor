import React, { useEffect, useMemo, useState } from 'react';
import { LayersPanel } from '../panels/LayersPanel';
import { HistoryPanel } from '../panels/HistoryPanel';
import { ColorPanel } from '../panels/ColorPanel';
import { PropertiesPanel } from '../panels/PropertiesPanel';
import { TrustInspectorPanel } from '../panels/TrustInspectorPanel';
import { useEditorStore } from '../../store/editorStore';
import { resolveWorkspaceLayoutForViewport } from '../../core/workspaceLayoutPolicy';
import { cn } from '../../utils/cn';

const panelComponents = {
  color: ColorPanel,
  properties: PropertiesPanel,
  layers: LayersPanel,
  history: HistoryPanel,
  trust: TrustInspectorPanel,
} as const;

const readViewport = () => ({
  width: typeof window === 'undefined' ? 1440 : window.innerWidth,
  height: typeof window === 'undefined' ? 900 : window.innerHeight,
  devicePixelRatio: typeof window === 'undefined' ? 1 : window.devicePixelRatio,
  monitorCount: 1,
});

export const PanelsArea: React.FC = () => {
  const { panels, workspaceLayout, reorderWorkspacePanel } = useEditorStore();
  const [draggingPanelId, setDraggingPanelId] = useState<string | null>(null);
  const [dropPanelId, setDropPanelId] = useState<string | null>(null);
  const [viewport, setViewport] = useState(readViewport);
  const resolvedLayout = resolveWorkspaceLayoutForViewport(workspaceLayout.layout, viewport);
  const panelOrder = useMemo(
    () =>
      Object.values(panels)
        .filter((panel) => panel.id in panelComponents)
        .sort((a, b) => a.order - b.order),
    [panels],
  );

  useEffect(() => {
    const handleResize = () => setViewport(readViewport());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div
      className="bg-ui-800 border-l border-ui-700 flex flex-col shrink-0 overflow-y-auto"
      style={{ width: `${resolvedLayout.panelColumnWidth}px` }}
    >
      <div className="flex items-center gap-1 border-b border-ui-700 bg-ui-900 px-2 py-1">
        {panelOrder.map((panel) => (
          <button
            key={panel.id}
            type="button"
            draggable
            onDragStart={() => {
              setDraggingPanelId(panel.id);
              setDropPanelId(null);
            }}
            onDragEnd={() => {
              setDraggingPanelId(null);
              setDropPanelId(null);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              if (draggingPanelId && draggingPanelId !== panel.id) {
                setDropPanelId(panel.id);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (draggingPanelId && draggingPanelId !== panel.id) {
                reorderWorkspacePanel(draggingPanelId, panel.id);
              }
              setDraggingPanelId(null);
              setDropPanelId(null);
            }}
            className={cn(
              'min-w-0 flex-1 rounded border px-2 py-1 text-[10px] uppercase tracking-[0.12em] transition-colors',
              panel.isOpen ? 'border-ui-600 bg-ui-800 text-gray-200' : 'border-ui-800 bg-ui-950 text-gray-500',
              draggingPanelId === panel.id && 'opacity-40',
              dropPanelId === panel.id && 'border-ui-400 text-ui-100',
            )}
            title={`Drag ${panel.title} to reorder panels`}
          >
            <span className="block truncate">{panel.title}</span>
          </button>
        ))}
      </div>
      {panelOrder.map((panel) => {
        const PanelComponent = panelComponents[panel.id as keyof typeof panelComponents];
        return <PanelComponent key={panel.id} />;
      })}
    </div>
  );
};
