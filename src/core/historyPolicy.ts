import type { CoreDocument, DocumentRevision } from './types';

export const HISTORY_MAX_REVISIONS = 80;
export const HISTORY_MAX_ESTIMATED_BYTES = 24 * 1024 * 1024;

export const MERGED_HISTORY_COMMANDS = new Set([
  'Brush Stroke',
  'Erase Stroke',
  'Retouch clone',
  'Retouch healing',
  'Retouch blur',
  'Retouch dodge',
  'Retouch historyBrush',
]);

export const NON_DESTRUCTIVE_LAYER_KINDS = new Set(['adjustment', 'smartObject']);

export const estimateRevisionBytes = (revision: DocumentRevision) =>
  new TextEncoder().encode(JSON.stringify(revision.snapshot)).byteLength;

export const estimateDocumentHistoryBytes = (document: CoreDocument) =>
  document.revisions.reduce((total, revision) => total + estimateRevisionBytes(revision), 0);

export const isMergedHistoryCommand = (historyName: string) => MERGED_HISTORY_COMMANDS.has(historyName);

export const applyHistoryBudget = (
  document: CoreDocument,
  options: {
    maxRevisions?: number;
    maxEstimatedBytes?: number;
  } = {},
) => {
  const maxRevisions = options.maxRevisions ?? HISTORY_MAX_REVISIONS;
  const maxEstimatedBytes = options.maxEstimatedBytes ?? HISTORY_MAX_ESTIMATED_BYTES;
  const prunedRevisionIds: string[] = [];

  while (document.revisions.length > 1) {
    const estimatedBytes = estimateDocumentHistoryBytes(document);
    if (document.revisions.length <= maxRevisions && estimatedBytes <= maxEstimatedBytes) {
      break;
    }

    const [removed] = document.revisions.splice(0, 1);
    if (removed) {
      prunedRevisionIds.push(removed.id);
    }
    document.activeRevisionIndex = Math.max(0, document.activeRevisionIndex - 1);
  }

  if (document.savedRevisionId && prunedRevisionIds.includes(document.savedRevisionId)) {
    document.savedRevisionId = null;
  }

  return {
    prunedRevisionIds,
    estimatedBytes: estimateDocumentHistoryBytes(document),
    revisionCount: document.revisions.length,
  };
};
