import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { PanelContainer } from './PanelContainer';
import { cn } from '../../utils/cn';
import { History as HistoryIcon, Camera, GitCompareArrows } from 'lucide-react';
import { PanelNotice } from './PanelNotice';
import { usePanelThrottledValue } from './usePanelThrottledValue';

export const HistoryPanel: React.FC = () => {
  const { documents, activeDocumentId, setHistoryIndex, refreshVisualDiff, visualDiff, lastError, clearError } = useEditorStore();
  const activeDoc = usePanelThrottledValue(documents.find(d => d.id === activeDocumentId));

  if (!activeDoc) {
    return (
      <PanelContainer panelId="history" height="h-48">
        <div className="p-4 text-center text-xs text-gray-500">No active document</div>
      </PanelContainer>
    );
  }

  return (
    <PanelContainer panelId="history" height="h-48">
      <div className="flex flex-col h-full">
        <PanelNotice message={lastError} onDismiss={clearError} />
        <div className="border-b border-ui-700 bg-ui-900 px-2 py-2 text-[11px] text-gray-300">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 font-semibold text-gray-200">
              <GitCompareArrows size={13} className="shrink-0 text-sky-300" />
              <span className="truncate">Revision Diff</span>
            </div>
            <button
              type="button"
              onClick={refreshVisualDiff}
              className="rounded border border-ui-600 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-ui-200 hover:bg-ui-700"
            >
              Compare
            </button>
          </div>
          {visualDiff.activeReport ? (
            <div className="space-y-1 text-gray-400">
              <div className={visualDiff.activeReport.status === 'changed' ? 'text-amber-200' : 'text-emerald-200'}>
                {visualDiff.activeReport.summary}
              </div>
              <div className="truncate">
                {visualDiff.activeReport.fromRevisionName ?? 'No previous revision'} -&gt; {visualDiff.activeReport.toRevisionName ?? 'current'}
              </div>
              {visualDiff.activeReport.changedLayers[0] && (
                <div className="truncate">
                  First layer change: {visualDiff.activeReport.changedLayers[0].name} ({visualDiff.activeReport.changedLayers[0].fields.slice(0, 3).join(', ')})
                </div>
              )}
            </div>
          ) : (
            <div className="text-gray-500">Compare the active revision with the previous revision.</div>
          )}
        </div>
        {/* Snapshot / Initial State */}
        <div className="px-2 py-2 flex items-center border-b border-ui-700 bg-ui-800 cursor-pointer hover:bg-ui-700">
          <div className="w-8 h-8 bg-white border border-ui-600 rounded-sm mr-2 flex items-center justify-center shrink-0">
             <Camera size={14} className="text-gray-400" />
          </div>
          <span className="text-xs text-gray-300">{activeDoc.name}</span>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto py-1">
          {activeDoc.history.map((item, index) => {
            const isActive = index === activeDoc.activeHistoryIndex;
            const isUndone = index > activeDoc.activeHistoryIndex;
            
            return (
              <div 
                key={item.id}
                onClick={() => setHistoryIndex(activeDoc.id, index)}
                className={cn(
                  "flex items-center px-3 py-1.5 cursor-pointer text-xs",
                  isActive ? "bg-ui-600 text-white" : "hover:bg-ui-800",
                  isUndone ? "text-gray-500 opacity-50" : "text-gray-300"
                )}
              >
                <div className="w-4 flex justify-center mr-2">
                  {isActive && <HistoryIcon size={12} />}
                </div>
                <span className="truncate">{item.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </PanelContainer>
  );
};
