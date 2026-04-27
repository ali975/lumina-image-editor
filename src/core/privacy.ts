export const PRIVACY_STATUS_COPY = 'Local-only: telemetry off, no background network';
export const SENSITIVE_CONTENT_STATUS_COPY = 'Sensitive mode: recovery snapshots and disk tile cache are off';

export const PRIVACY_NETWORK_POLICY = {
  telemetry: 'disabled',
  analytics: 'disabled',
  outboundNetwork: 'none-by-default',
  cloudFeatures: 'explicit-opt-in-only',
} as const;

export const SENSITIVE_CONTENT_POLICY = {
  telemetryOptIn: 'disabled-by-default',
  dataClassification: {
    documentPixels: 'sensitive-user-content',
    layerNames: 'sensitive-user-metadata',
    recoverySnapshots: 'sensitive-local-cache',
    tileCache: 'sensitive-local-cache',
    diagnostics: 'redacted-metadata-only',
  },
  persistentStorage: {
    autosaveRecovery: 'disabled-when-sensitive',
    diskTileCache: 'disabled-when-sensitive',
    recentFiles: 'not-collected',
    screenshots: 'not-captured',
  },
  debugLogging: 'content-redacted',
} as const;

export const NETWORK_API_PATTERNS = [
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bWebSocket\b/,
  /\bnavigator\.sendBeacon\b/,
] as const;

let sensitiveContentModeEnabled = false;

export const setSensitiveContentModeEnabled = (enabled: boolean) => {
  sensitiveContentModeEnabled = enabled;
};

export const isSensitiveContentModeEnabled = () => sensitiveContentModeEnabled;

export const canPersistSensitiveContent = (enabled = sensitiveContentModeEnabled) => !enabled;

export const redactSensitiveLabel = (
  value: string | null | undefined,
  enabled = sensitiveContentModeEnabled,
  fallback = 'Private content',
) => {
  if (!value) {
    return null;
  }

  return enabled ? fallback : value;
};

export const createPrivacySafeDiagnostics = (
  input: {
    documentCount: number;
    activeDocumentName?: string | null;
    layerNames?: string[];
    lastError?: string | null;
  },
  enabled = sensitiveContentModeEnabled,
) => ({
  documentCount: input.documentCount,
  activeDocumentName: redactSensitiveLabel(input.activeDocumentName, enabled, 'Private document'),
  layerNames: enabled ? input.layerNames?.map(() => 'Private layer') ?? [] : input.layerNames ?? [],
  lastError: enabled && input.lastError ? 'Redacted while sensitive mode is on' : input.lastError ?? null,
});
