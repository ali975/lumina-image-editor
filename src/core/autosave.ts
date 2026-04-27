import type { EditorCoreState } from './types.ts';
import { formatBytes } from './fileGuards.ts';
import { readProjectPayload, serializeProject } from './project.ts';
import { canPersistSensitiveContent, redactSensitiveLabel } from './privacy.ts';

export const AUTOSAVE_INTERVAL_MS = 30_000;
export const AUTOSAVE_IDLE_DELAY_MS = 4_000;
export const MAX_AUTOSAVE_BYTES = 32 * 1024 * 1024;
export const AUTOSAVE_DB_NAME = 'lumina-recovery';
export const AUTOSAVE_STORE_NAME = 'snapshots';
export const AUTOSAVE_SESSION_STORAGE_KEY = 'lumina-autosave-session-id';

export interface AutosaveRecord {
  id: string;
  schema: 2;
  sessionId: string;
  savedAt: string;
  byteLength: number;
  documentCount: number;
  activeDocumentName: string | null;
  payload: string;
}

export interface AutosaveResult {
  ok: boolean;
  savedAt: string | null;
  byteLength: number;
  skippedReason: string | null;
  sessionId: string;
}

export interface AutosaveWriteOptions {
  sensitiveContentMode?: boolean;
}

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
};

const waitForIdle = () =>
  new Promise<void>((resolve) => {
    const idleWindow = window as IdleWindow;
    if (typeof idleWindow.requestIdleCallback === 'function') {
      idleWindow.requestIdleCallback(() => resolve(), { timeout: 1500 });
      return;
    }

    window.setTimeout(resolve, 0);
  });

export const createAutosaveSessionId = () =>
  `session-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const getAutosaveSessionId = () => {
  if (typeof window === 'undefined') {
    return createAutosaveSessionId();
  }

  const existing = window.sessionStorage.getItem(AUTOSAVE_SESSION_STORAGE_KEY);
  if (existing) {
    return existing;
  }

  const next = createAutosaveSessionId();
  window.sessionStorage.setItem(AUTOSAVE_SESSION_STORAGE_KEY, next);
  return next;
};

export const getAutosaveSnapshotKey = (sessionId: string) => `latest-session:${sessionId}`;

const openAutosaveDatabase = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(AUTOSAVE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(AUTOSAVE_STORE_NAME)) {
        database.createObjectStore(AUTOSAVE_STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onerror = () => reject(request.error ?? new Error('Autosave database open failed'));
    request.onsuccess = () => resolve(request.result);
  });

export const writeAutosaveSnapshot = async (
  state: EditorCoreState,
  sessionId = getAutosaveSessionId(),
  options: AutosaveWriteOptions = {},
): Promise<AutosaveResult> => {
  if (!canPersistSensitiveContent(options.sensitiveContentMode ?? false)) {
    return {
      ok: false,
      savedAt: null,
      byteLength: 0,
      skippedReason: 'Sensitive content mode is on; recovery snapshots are not written to persistent storage.',
      sessionId,
    };
  }

  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return {
      ok: false,
      savedAt: null,
      byteLength: 0,
      skippedReason: 'Autosave storage is not available in this runtime.',
      sessionId,
    };
  }

  await waitForIdle();

  const payload = serializeProject(state);
  const byteLength = new Blob([payload]).size;
  if (byteLength > MAX_AUTOSAVE_BYTES) {
    return {
      ok: false,
      savedAt: null,
      byteLength,
      skippedReason: `Autosave skipped because the session snapshot is ${formatBytes(byteLength)} (limit ${formatBytes(MAX_AUTOSAVE_BYTES)}).`,
      sessionId,
    };
  }

  const database = await openAutosaveDatabase();
  try {
    const savedAt = new Date().toISOString();
    const activeDocument = state.activeDocumentId ? state.documentsById[state.activeDocumentId] : null;
    const record: AutosaveRecord = {
      id: getAutosaveSnapshotKey(sessionId),
      schema: 2,
      sessionId,
      savedAt,
      byteLength,
      documentCount: state.documentOrder.length,
      activeDocumentName: redactSensitiveLabel(activeDocument?.name, options.sensitiveContentMode ?? false),
      payload,
    };
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(AUTOSAVE_STORE_NAME, 'readwrite');
      transaction.objectStore(AUTOSAVE_STORE_NAME).put(record);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Autosave write failed'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Autosave write aborted'));
    });

    return {
      ok: true,
      savedAt,
      byteLength,
      skippedReason: null,
      sessionId,
    };
  } finally {
    database.close();
  }
};

const isAutosaveRecord = (value: unknown): value is AutosaveRecord => {
  const record = value as Partial<AutosaveRecord>;
  return Boolean(
    record &&
      record.schema === 2 &&
      typeof record.id === 'string' &&
      typeof record.sessionId === 'string' &&
      typeof record.savedAt === 'string' &&
      typeof record.byteLength === 'number' &&
      typeof record.payload === 'string',
  );
};

export const listAutosaveSnapshots = async (): Promise<AutosaveRecord[]> => {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return [];
  }

  const database = await openAutosaveDatabase();
  try {
    const records = await new Promise<unknown[]>((resolve, reject) => {
      const transaction = database.transaction(AUTOSAVE_STORE_NAME, 'readonly');
      const request = transaction.objectStore(AUTOSAVE_STORE_NAME).getAll();
      request.onerror = () => reject(request.error ?? new Error('Autosave list failed'));
      request.onsuccess = () => resolve(request.result);
    });

    return records
      .filter(isAutosaveRecord)
      .sort((left, right) => right.savedAt.localeCompare(left.savedAt));
  } finally {
    database.close();
  }
};

export const deleteAutosaveSnapshot = async (id: string) => {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return;
  }

  const database = await openAutosaveDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(AUTOSAVE_STORE_NAME, 'readwrite');
      transaction.objectStore(AUTOSAVE_STORE_NAME).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Autosave delete failed'));
    });
  } finally {
    database.close();
  }
};

export const purgeAutosaveSnapshots = async () => {
  const records = await listAutosaveSnapshots();
  await Promise.all(records.map((record) => deleteAutosaveSnapshot(record.id)));
};

export const readAutosaveSnapshotState = (record: AutosaveRecord): EditorCoreState =>
  readProjectPayload(record.payload, 'Autosave recovery snapshot');
