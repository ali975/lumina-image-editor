import { createPrivacySafeDiagnostics, isSensitiveContentModeEnabled } from './privacy.ts';

export interface CrashDiagnostic {
  id: string;
  capturedAt: string;
  source: 'error' | 'unhandledrejection' | 'manual';
  message: string;
  stack: string | null;
  documentCount: number;
  activeDocumentName: string | null;
  layerNames: string[];
}

export const CRASH_DIAGNOSTIC_POLICY = {
  maxInMemoryRecords: 20,
  persistence: 'memory-only',
  sensitiveMode: 'redact-document-and-layer-names',
} as const;

const crashDiagnostics: CrashDiagnostic[] = [];

const errorMessage = (error: unknown) => {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};

const errorStack = (error: unknown) => {
  if (error instanceof Error && error.stack) {
    return error.stack;
  }

  return null;
};

export const captureCrashDiagnostic = (
  source: CrashDiagnostic['source'],
  error: unknown,
  context: {
    documentCount: number;
    activeDocumentName?: string | null;
    layerNames?: string[];
  },
) => {
  const diagnostics = createPrivacySafeDiagnostics(
    {
      ...context,
      lastError: errorMessage(error),
    },
    isSensitiveContentModeEnabled(),
  );
  const record: CrashDiagnostic = {
    id: `crash-${Date.now().toString(36)}-${crashDiagnostics.length.toString(36)}`,
    capturedAt: new Date().toISOString(),
    source,
    message: diagnostics.lastError ?? 'Unknown runtime error',
    stack: isSensitiveContentModeEnabled() ? null : errorStack(error),
    documentCount: diagnostics.documentCount,
    activeDocumentName: diagnostics.activeDocumentName,
    layerNames: diagnostics.layerNames,
  };

  crashDiagnostics.unshift(record);
  crashDiagnostics.splice(CRASH_DIAGNOSTIC_POLICY.maxInMemoryRecords);
  return record;
};

export const listCrashDiagnostics = () => [...crashDiagnostics];

export const clearCrashDiagnostics = () => {
  crashDiagnostics.splice(0, crashDiagnostics.length);
};

export const installGlobalCrashHandlers = (
  getContext: () => {
    documentCount: number;
    activeDocumentName?: string | null;
    layerNames?: string[];
  },
) => {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handleError = (event: ErrorEvent) => {
    captureCrashDiagnostic('error', event.error ?? event.message, getContext());
  };
  const handleRejection = (event: PromiseRejectionEvent) => {
    captureCrashDiagnostic('unhandledrejection', event.reason, getContext());
  };

  window.addEventListener('error', handleError);
  window.addEventListener('unhandledrejection', handleRejection);
  return () => {
    window.removeEventListener('error', handleError);
    window.removeEventListener('unhandledrejection', handleRejection);
  };
};
