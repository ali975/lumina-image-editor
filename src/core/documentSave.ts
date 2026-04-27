export interface SaveTrackedDocument {
  revisions: Array<{ id: string }>;
  activeRevisionIndex: number;
  savedRevisionId: string | null;
  isDirty: boolean;
}

export const markDocumentsSavedInState = <TState extends { documentsById: Record<string, SaveTrackedDocument> }>(
  state: TState,
  documentIds: string[],
) => {
  const uniqueDocumentIds = [...new Set(documentIds)];
  uniqueDocumentIds.forEach((documentId) => {
    const document = state.documentsById[documentId];
    if (!document) {
      return;
    }

    document.savedRevisionId = document.revisions[document.activeRevisionIndex]?.id ?? null;
    document.isDirty = false;
  });
};
