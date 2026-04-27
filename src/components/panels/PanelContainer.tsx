import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { cn } from '../../utils/cn';
import { ChevronDown, ChevronRight, MoreHorizontal } from 'lucide-react';

interface PanelContainerProps {
  panelId: string;
  children: React.ReactNode;
  height?: string;
}

export const PanelContainer: React.FC<PanelContainerProps> = ({ panelId, children, height }) => {
  const panel = useEditorStore((state) => state.panels[panelId]);
  const togglePanel = useEditorStore((state) => state.togglePanel);

  if (!panel) return null;

  return (
    <div className="border-b border-ui-700 flex flex-col">
      <div 
        className="flex items-center justify-between px-2 py-1.5 bg-ui-800 hover:bg-ui-700 cursor-pointer select-none"
        onClick={() => togglePanel(panelId)}
      >
        <div className="flex items-center text-gray-300">
          {panel.isOpen ? <ChevronDown size={14} className="mr-1" /> : <ChevronRight size={14} className="mr-1" />}
          <span className="text-xs font-semibold uppercase tracking-wider">{panel.title}</span>
        </div>
        <button className="text-gray-500 hover:text-gray-300 p-0.5" onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal size={14} />
        </button>
      </div>
      
      {panel.isOpen && (
        <div 
          className={cn("bg-ui-900 overflow-y-auto relative", height || "flex-1")}
          style={{ minHeight: '100px', maxHeight: '50vh' }}
        >
          {children}
        </div>
      )}
    </div>
  );
};
