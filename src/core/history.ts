import type { CoreDocument, DocumentRevision, DocumentSnapshot } from './types';

export const cloneSnapshot = <T>(value: T): T => structuredClone(value);

export const createRevisionFromSnapshot = (
  name: string,
  snapshot: DocumentSnapshot,
  revisionId: string,
  timestamp = Date.now(),
): DocumentRevision => ({
  id: revisionId,
  name,
  timestamp,
  snapshot,
});

export const createRevision = (
  name: string,
  snapshot: DocumentSnapshot,
  revisionId: string,
  timestamp = Date.now(),
): DocumentRevision => createRevisionFromSnapshot(name, cloneSnapshot(snapshot), revisionId, timestamp);

export const getActiveSnapshot = (document: CoreDocument): DocumentSnapshot =>
  document.revisions[document.activeRevisionIndex].snapshot;
