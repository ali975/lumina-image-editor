import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { DocumentTabs } from '../workspace/DocumentTabs';
import { Canvas } from '../workspace/Canvas';
import { StartScreen } from '../workspace/StartScreen';

export const Workspace: React.FC = () => {
  const { documents, activeDocumentId } = useEditorStore();
  const hasDocuments = documents.length > 0;

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-ui-900 overflow-hidden relative">
      {hasDocuments ? (
        <>
          <DocumentTabs />
          {activeDocumentId ? <Canvas /> : <StartScreen />}
        </>
      ) : (
        <StartScreen />
      )}
    </div>
  );
};
