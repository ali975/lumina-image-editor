import React, { useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { FilePlus, FolderOpen, ImageUp } from 'lucide-react';
import {
  FORMAT_METADATA_POLICY_SUMMARY,
  FORMAT_SUPPORT_SUMMARY,
  GENERIC_RASTER_IMPORT_ACCEPT,
  OPEN_PROJECT_LABEL,
  START_SCREEN_SUBTITLE,
} from '../../ui/trustCopy';

const presets = [
  { name: 'Photo HD', width: 1920, height: 1080 },
  { name: 'Square Post', width: 1080, height: 1080 },
  { name: 'Story Vertical', width: 1080, height: 1920 },
  { name: 'Print A4', width: 2480, height: 3508 },
];

export const StartScreen: React.FC = () => {
  const createDocument = useEditorStore((state) => state.createDocument);
  const importImageAsDocument = useEditorStore((state) => state.importImageAsDocument);
  const openProjectFile = useEditorStore((state) => state.openProjectFile);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  const handleCreateNew = () => {
    createDocument('Untitled-1', 1920, 1080);
  };

  const handleOpenImage = () => {
    fileInputRef.current?.click();
  };

  const handleOpenProject = () => {
    projectInputRef.current?.click();
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-ui-900 h-full">
      <input
        ref={fileInputRef}
        type="file"
        accept={GENERIC_RASTER_IMPORT_ACCEPT}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void importImageAsDocument(file);
          }

          event.currentTarget.value = '';
        }}
      />
      <input
        ref={projectInputRef}
        type="file"
        accept=".lumina,application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void openProjectFile(file);
          }

          event.currentTarget.value = '';
        }}
      />

      <div className="text-center max-w-4xl px-6">
        <h1 className="text-3xl font-light text-white mb-2 tracking-wide">LUMINA</h1>
        <p className="text-gray-400 mb-8 text-sm">{START_SCREEN_SUBTITLE}</p>
        
        <div className="grid grid-cols-3 gap-4">
          <button 
            onClick={handleCreateNew}
            className="flex flex-col items-center justify-center p-6 bg-ui-800 hover:bg-ui-700 border border-ui-700 rounded-lg transition-colors group"
          >
            <div className="w-12 h-12 rounded-full bg-ui-700 group-hover:bg-ui-600 flex items-center justify-center mb-4 transition-colors text-ui-500">
              <FilePlus size={24} />
            </div>
            <span className="text-sm font-medium text-gray-200">New Document</span>
            <span className="text-xs text-gray-500 mt-1">Create a blank canvas</span>
          </button>
          
          <button 
            onClick={handleOpenImage}
            className="flex flex-col items-center justify-center p-6 bg-ui-800 hover:bg-ui-700 border border-ui-700 rounded-lg transition-colors group"
          >
            <div className="w-12 h-12 rounded-full bg-ui-700 group-hover:bg-ui-600 flex items-center justify-center mb-4 transition-colors text-ui-500">
              <ImageUp size={24} />
            </div>
            <span className="text-sm font-medium text-gray-200">Open Raster Image</span>
            <span className="text-xs text-gray-500 mt-1">PNG/JPEG/WebP full, GIF/BMP/SVG/AVIF limited</span>
          </button>

          <button
            onClick={handleOpenProject}
            className="flex flex-col items-center justify-center p-6 bg-ui-800 hover:bg-ui-700 border border-ui-700 rounded-lg transition-colors group"
          >
            <div className="w-12 h-12 rounded-full bg-ui-700 group-hover:bg-ui-600 flex items-center justify-center mb-4 transition-colors text-ui-500">
              <FolderOpen size={24} />
            </div>
            <span className="text-sm font-medium text-gray-200">{OPEN_PROJECT_LABEL}</span>
            <span className="text-xs text-gray-500 mt-1">Load a .lumina session snapshot</span>
          </button>
        </div>

        <p className="mt-5 text-[11px] leading-5 text-gray-500">{FORMAT_SUPPORT_SUMMARY}</p>
        <p className="mt-2 text-[11px] leading-5 text-gray-500">{FORMAT_METADATA_POLICY_SUMMARY}</p>

        <div className="mt-10 text-left">
          <h2 className="text-xs uppercase tracking-[0.24em] text-gray-500 mb-3">Document Presets</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {presets.map((preset) => (
              <button
                key={preset.name}
                onClick={() => createDocument(preset.name, preset.width, preset.height)}
                className="rounded-lg border border-ui-700 bg-ui-800 hover:bg-ui-700 p-4 transition-colors text-left"
              >
                <div className="text-sm text-gray-200">{preset.name}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {preset.width} x {preset.height}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
