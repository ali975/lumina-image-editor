import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { TOOL_BASELINE_CATALOG, isToolRuntimeSupported } from '../../core/toolBaselineCatalog';
import { getToolShortcutBinding } from '../../core/shortcutPolicy';
import { cn } from '../../utils/cn';
import type { ToolType } from '../../types/editor';
import { 
  Move, SquareDashed, Lasso, Wand2, Crop, Pipette, 
  Bandage, Paintbrush, Pencil, Copy, Eraser, Baseline, 
  PenTool, RectangleHorizontal, Hand, ZoomIn 
} from 'lucide-react';

const toolIcons = {
  move: Move,
  marquee: SquareDashed,
  lasso: Lasso,
  wand: Wand2,
  crop: Crop,
  eyedropper: Pipette,
  healing: Bandage,
  brush: Paintbrush,
  pencil: Pencil,
  clone: Copy,
  historyBrush: Paintbrush,
  eraser: Eraser,
  gradient: SquareDashed,
  blur: Wand2,
  dodge: Pipette,
  pen: PenTool,
  text: Baseline,
  rectangle: RectangleHorizontal,
  hand: Hand,
  zoom: ZoomIn,
} satisfies Record<ToolType, React.ComponentType<{ size?: number; strokeWidth?: number }>>;

const tools = TOOL_BASELINE_CATALOG.map((entry) => ({
  ...entry,
  icon: toolIcons[entry.id],
}));

export const Toolbar: React.FC = () => {
  const {
    activeTool,
    setActiveTool,
    primaryColor,
    secondaryColor,
    setPrimaryColor,
    setSecondaryColor,
    panels,
    togglePanel,
    shortcutSettings,
  } = useEditorStore();

  return (
    <div className="w-10 bg-ui-800 border-r border-ui-700 flex flex-col items-center py-2 shrink-0 z-10">
      <div className="flex flex-col space-y-1 w-full px-1">
        {tools.map((tool) => {
          const runtimeSupported = isToolRuntimeSupported(tool.id);
          const shortcut = getToolShortcutBinding(shortcutSettings.toolShortcuts, tool.id);
          const shortcutLabel = shortcut ? ` (${shortcut.display})` : '';
          const title = runtimeSupported
            ? `${tool.label}${shortcutLabel} - ${tool.runtimeBehavior}`
            : `${tool.label}: ${tool.unsupportedMessage}`;

          return (
            <button
              key={tool.id}
              type="button"
              title={title}
              aria-label={title}
              disabled={!runtimeSupported}
              onClick={() => {
                if (runtimeSupported) {
                  setActiveTool(tool.id);
                }
              }}
              className={cn(
                "p-1.5 rounded flex items-center justify-center transition-colors relative group",
                activeTool === tool.id
                  ? "bg-ui-600 text-white shadow-inner"
                  : runtimeSupported
                    ? "text-gray-400 hover:text-gray-100 hover:bg-ui-700"
                    : "text-gray-600 cursor-not-allowed opacity-60"
              )}
            >
              <tool.icon size={16} strokeWidth={activeTool === tool.id ? 2.5 : 2} />
            </button>
          );
        })}
      </div>
      
      <div className="mt-auto mb-2 flex flex-col items-center space-y-2">
        <div className="w-6 h-6 relative" title="Color Picker">
          {/* Secondary Color */}
          <div 
            className="absolute bottom-0 right-0 w-4 h-4 rounded-sm border border-ui-700 shadow-sm cursor-pointer"
            style={{ backgroundColor: secondaryColor }}
            onClick={() => {
              if (!panels.color.isOpen) {
                togglePanel('color');
              }
            }}
          ></div>
          {/* Primary Color */}
          <div 
            className="absolute top-0 left-0 w-4 h-4 rounded-sm border border-ui-700 shadow-sm cursor-pointer z-10"
            style={{ backgroundColor: primaryColor }}
            onClick={() => {
              if (!panels.color.isOpen) {
                togglePanel('color');
              }
            }}
          ></div>
        </div>
        
        <button 
          className="text-gray-500 hover:text-gray-300 transition-colors"
          title="Swap Colors (X)"
          onClick={() => {
            setPrimaryColor(secondaryColor);
            setSecondaryColor(primaryColor);
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 16V4M7 4L3 8M7 4L11 8M17 8V20M17 20L21 16M17 20L13 16"/>
          </svg>
        </button>
      </div>
    </div>
  );
};
