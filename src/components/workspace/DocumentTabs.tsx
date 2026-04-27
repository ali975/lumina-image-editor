import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { cn } from '../../utils/cn';
import { X } from 'lucide-react';

export const DocumentTabs: React.FC = () => {
  const { documents, activeDocumentId, setActiveDocument } = useEditorStore();

  return (
    <div className="flex h-8 bg-ui-800 border-b border-ui-700 overflow-x-auto scrollbar-hide">
      {documents.map((doc) => (
        <div
          key={doc.id}
          onClick={() => setActiveDocument(doc.id)}
          className={cn(
            "flex items-center min-w-[120px] max-w-[200px] h-full px-3 border-r border-ui-700 cursor-pointer group select-none",
            activeDocumentId === doc.id
              ? "bg-ui-900 text-gray-200 border-t-2 border-t-ui-500"
              : "bg-ui-800 text-gray-500 hover:bg-ui-700 hover:text-gray-300 border-t-2 border-t-transparent"
          )}
        >
          <span className="truncate flex-1 text-xs">{doc.name} @ {doc.zoom}%</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              window.dispatchEvent(new CustomEvent('lumina:request-close-document', { detail: { documentId: doc.id } }));
            }}
            className={cn(
              "ml-2 p-0.5 rounded-full hover:bg-ui-600 transition-colors",
              activeDocumentId === doc.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            )}
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
};
