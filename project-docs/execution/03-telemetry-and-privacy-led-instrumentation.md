---
status: completed
priority: P1
depends_on: [security/04-privacy-sensitive-content.md, execution/02-measurability-and-ci.md]
last_updated: 2026-04-17
---

# Telemetry And Privacy-Led Instrumentation

## Goal

Keep product instrumentation opt-in, PII-scrubbed and honest about having no outbound telemetry pipeline yet.

## Completed In This Slice

- [x] Added executable telemetry policy in `src/core/telemetryPolicy.ts`.
  - opt-in stays off by default
  - payload sanitization strips document names, paths, prompts, URLs and free-form text
  - persisted preference stays local-only via localStorage
- [x] Added visible opt-in / opt-out UX in runtime:
  - Help menu toggle
  - StatusBar mode indicator with local event count
  - local telemetry summary export action
- [x] Added local-only event ledger and summary export:
  - bounded to 200 events
  - records only allowlisted technical events
  - export contains aggregate counts, not raw document/path/user text
- [x] Added deterministic telemetry fixtures and regression coverage:
  - `tests/fixtures/telemetry-fixtures.json`
  - `npm run fixtures:telemetry`

## Runtime / Privacy Contract

- Telemetry is off by default.
- Enabling telemetry stores preference and local event summaries on the device only.
- No outbound telemetry transport exists.
- Provider is `self-hosted-pending` only as an explicit placeholder, not an active backend.

## Remaining Risks

- Current event ledger is memory-only after app startup; only the preference is persisted.
- Backend ownership remains intentionally unselected until a privacy-reviewed transport exists.
- Event schema should still be re-reviewed before adding any richer payload surface.

<!-- stable-id: execution-03-telemetry -->
