export const TELEMETRY_STORAGE_KEY = 'lumina.telemetry.preferences.v1';

export const TELEMETRY_POLICY = {
  defaultMode: 'off',
  transport: 'none-until-user-opt-in',
  storage: 'local-only-preference',
  maxLocalEvents: 200,
  allowedEvents: [
    'app.startup',
    'document.created',
    'document.imported',
    'document.exported',
    'workspace.preset-changed',
    'shortcut.layout-changed',
    'privacy.sensitive-mode-toggled',
    'recovery.snapshot-written',
  ] as const,
  blockedPayloadKeys: ['documentName', 'layerName', 'filePath', 'prompt', 'url', 'text'] as const,
} as const;

export type TelemetryEventName = (typeof TELEMETRY_POLICY.allowedEvents)[number];

export type PersistedTelemetryState = {
  optedIn: boolean;
  provider: 'none' | 'self-hosted-pending' | 'third-party-pending';
};

export type TelemetryStorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;

export type TelemetryEvent = {
  name: TelemetryEventName;
  payload: Record<string, unknown>;
};

export type TelemetryLedgerEntry = {
  id: string;
  name: TelemetryEventName;
  payload: Record<string, boolean | number | string>;
  recordedAt: string;
};

export type TelemetrySummary = {
  totalEvents: number;
  lastRecordedAt: string | null;
  eventCounts: Partial<Record<TelemetryEventName, number>>;
};

export type TelemetryFixture = {
  id: string;
  event: TelemetryEvent;
};

export type PersistedTelemetryReadResult = {
  state: PersistedTelemetryState;
  persisted: boolean;
  error: string | null;
};

export const DEFAULT_TELEMETRY_STATE: PersistedTelemetryState = {
  optedIn: false,
  provider: 'none',
};

export const sanitizeTelemetryPayload = (payload: Record<string, unknown>) => {
  const sanitizedEntries: Array<[string, boolean | number | string]> = [];
  for (const [key, value] of Object.entries(payload)) {
    if (TELEMETRY_POLICY.blockedPayloadKeys.includes(key as (typeof TELEMETRY_POLICY.blockedPayloadKeys)[number])) {
      continue;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      sanitizedEntries.push([key, value]);
      continue;
    }
    if (typeof value === 'string' && /^[a-z0-9._-]{1,48}$/i.test(value)) {
      sanitizedEntries.push([key, value]);
    }
  }

  return Object.fromEntries(sanitizedEntries);
};

export const materializeTelemetryFixture = (fixture: TelemetryFixture) => ({
  id: fixture.id,
  name: fixture.event.name,
  payload: sanitizeTelemetryPayload(fixture.event.payload),
});

export const recordTelemetryEvent = (
  state: PersistedTelemetryState,
  existingEvents: TelemetryLedgerEntry[],
  event: TelemetryEvent,
  options: { now?: () => string; idFactory?: () => string } = {},
) => {
  if (!state.optedIn) {
    return {
      recorded: false,
      events: existingEvents,
      skippedReason: 'telemetry-disabled',
    } as const;
  }

  const entry: TelemetryLedgerEntry = {
    id: options.idFactory?.() ?? `telemetry-${Date.now().toString(36)}`,
    name: event.name,
    payload: sanitizeTelemetryPayload(event.payload),
    recordedAt: options.now?.() ?? new Date().toISOString(),
  };

  return {
    recorded: true,
    events: [...existingEvents, entry].slice(-TELEMETRY_POLICY.maxLocalEvents),
    skippedReason: null,
  } as const;
};

export const summarizeTelemetryLedger = (events: TelemetryLedgerEntry[]): TelemetrySummary => ({
  totalEvents: events.length,
  lastRecordedAt: events.at(-1)?.recordedAt ?? null,
  eventCounts: events.reduce<Partial<Record<TelemetryEventName, number>>>((counts, event) => {
    counts[event.name] = (counts[event.name] ?? 0) + 1;
    return counts;
  }, {}),
});

export const createTelemetrySummaryExport = (events: TelemetryLedgerEntry[]) => ({
  format: 'lumina-local-telemetry-summary-v1',
  generatedAt: new Date().toISOString(),
  summary: summarizeTelemetryLedger(events),
});

export const readPersistedTelemetryState = (storage: TelemetryStorageLike): PersistedTelemetryReadResult => {
  if (!storage) {
    return {
      state: DEFAULT_TELEMETRY_STATE,
      persisted: false,
      error: null as string | null,
    };
  }

  try {
    const raw = storage.getItem(TELEMETRY_STORAGE_KEY);
    if (!raw) {
      return {
        state: DEFAULT_TELEMETRY_STATE,
        persisted: false,
        error: null as string | null,
      };
    }

    const parsed = JSON.parse(raw) as Partial<PersistedTelemetryState>;
    return {
      state: {
        optedIn: Boolean(parsed.optedIn),
        provider:
          parsed.provider === 'self-hosted-pending' || parsed.provider === 'third-party-pending'
            ? parsed.provider
            : 'none',
      },
      persisted: true,
      error: null as string | null,
    };
  } catch {
    return {
      state: DEFAULT_TELEMETRY_STATE,
      persisted: false,
      error: 'Telemetry preferences could not be read; defaults were restored.',
    };
  }
};

export const writePersistedTelemetryState = (
  storage: TelemetryStorageLike,
  state: PersistedTelemetryState,
) => {
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(TELEMETRY_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
};

export const describeTelemetryPolicy =
  () => 'Telemetry: off by default, local-only summary export, and no document/path text payloads.';
