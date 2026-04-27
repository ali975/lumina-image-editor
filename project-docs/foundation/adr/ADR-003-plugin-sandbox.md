---
status: accepted
priority: P1
depends_on: []
last_updated: 2026-04-17
adr_id: ADR-003
---

# ADR-003: Plugin isolation and capability model

## Context

Third-party plugins can compromise user files, privacy, runtime stability, and
deterministic editing. The current app has no plugin runtime, so the safe default
must be explicit before any P1/P2 extension work begins.

## Decision

- **Decision:** No third-party plugin execution is supported in the alpha
  runtime. Future plugin work must be capability-manifest based, default-deny,
  isolated from project file access unless explicitly granted, and covered by
  security tests before enablement.
- **Owner:** Lumina Security
- **Date:** 2026-04-16

## Alternatives

- Same-process scripting
- Built-in filters only forever
- Unrestricted local filesystem plugin API

## Consequences

- Positive: P0 privacy and local-first guarantees are not weakened by extension code.
- Positive: security work has a concrete gate before plugin enablement.
- Negative: plugin ecosystem work is delayed until the P1 security plan.

## Implementation Notes

- Keep synchronized with `security/02-plugin-isolation-and-capabilities.md`.
- `src/core/pluginSecurityPolicy.ts` now enforces the alpha decision:
  third-party plugin execution is disabled, capabilities are default-deny and
  unsigned/untrusted plugins cannot run.
- This ADR accepts the security direction; it still does not claim an enabled
  third-party plugin runtime.

<!-- stable-id: adr-003-plugin-sandbox -->
