import { useEditorStore } from '../store/editorStore';

export type AppCommandId =
  | 'edit.undo'
  | 'edit.redo'
  | 'file.saveProject'
  | 'select.selectAll'
  | 'select.clearSelection'
  | 'select.invertSelection'
  | 'view.zoomIn'
  | 'view.zoomOut'
  | 'view.actualPixels'
  | 'help.showShortcuts'
  | 'window.requestCloseDocument'
  | 'window.requestAppClose';

type CommandPayload = {
  documentId?: string;
};

export const executeAppCommand = async (commandId: AppCommandId, payload: CommandPayload = {}) => {
  const state = useEditorStore.getState();
  const activeDocument = state.documents.find((document) => document.id === state.activeDocumentId);

  switch (commandId) {
    case 'edit.undo':
      state.undo();
      return;
    case 'edit.redo':
      state.redo();
      return;
    case 'file.saveProject':
      await state.saveProject();
      return;
    case 'select.selectAll':
      state.selectAll();
      return;
    case 'select.clearSelection':
      state.clearSelection();
      return;
    case 'select.invertSelection':
      state.invertSelection();
      return;
    case 'view.zoomIn':
      window.dispatchEvent(new CustomEvent('lumina:zoom-request', { detail: { factor: 1.25 } }));
      return;
    case 'view.zoomOut':
      window.dispatchEvent(new CustomEvent('lumina:zoom-request', { detail: { factor: 1 / 1.25 } }));
      return;
    case 'view.actualPixels':
      if (activeDocument) {
        state.setViewport(activeDocument.id, { zoom: 100, panX: 0, panY: 0 });
      }
      return;
    case 'help.showShortcuts':
      window.dispatchEvent(new CustomEvent('lumina:show-shortcuts'));
      return;
    case 'window.requestCloseDocument':
      if (payload.documentId) {
        window.dispatchEvent(new CustomEvent('lumina:request-close-document', { detail: { documentId: payload.documentId } }));
      }
      return;
    case 'window.requestAppClose':
      window.dispatchEvent(new Event('lumina:request-app-close'));
      return;
    default:
      return;
  }
};
