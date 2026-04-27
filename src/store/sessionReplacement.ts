export type UnsavedChangesAction = 'save' | 'discard' | 'cancel';

export interface DirtyDocumentDescriptor {
  id: string;
  name: string;
}

export interface DirtyDocumentLike {
  id: string;
  name: string;
  dirty: boolean;
}

export interface SessionReplacementRequest {
  dirtyDocuments: DirtyDocumentDescriptor[];
  targetLabel: string;
}

export const getDirtyDocuments = (documents: DirtyDocumentLike[]): DirtyDocumentDescriptor[] =>
  documents.filter((document) => document.dirty).map(({ id, name }) => ({ id, name }));

export const guardSessionReplacement = async ({
  documents,
  targetLabel,
  onPrompt,
  onSave,
}: {
  documents: DirtyDocumentLike[];
  targetLabel: string;
  onPrompt: (request: SessionReplacementRequest) => Promise<UnsavedChangesAction>;
  onSave: (documentIds: string[]) => Promise<boolean>;
}): Promise<boolean> => {
  const dirtyDocuments = getDirtyDocuments(documents);
  if (dirtyDocuments.length === 0) {
    return true;
  }

  const action = await onPrompt({ dirtyDocuments, targetLabel });
  if (action === 'cancel') {
    return false;
  }

  if (action === 'discard') {
    return true;
  }

  return onSave(dirtyDocuments.map((document) => document.id));
};
