---
status: accepted
priority: P0
depends_on: []
last_updated: 2026-04-16
adr_id: ADR-005
---

# ADR-005: Performance budgets and SLOs

## Context

"Fast" is subjective unless the editor records measurable runtime budgets. Jank,
oversized documents, stale viewport work, and long-running file operations must
be bounded before broader feature parity work.

## Decision

- **Decision:** P0 runtime budgets are enforced through shared file/dimension/pixel
  caps, frame-budget counters, pan/zoom priority coalescing, autosave payload
  caps, and operation progress/cancellation tokens. Later performance tiers can
  add brush/filter-specific SLOs without removing these guards.
- **Owner:** Lumina Performance
- **Date:** 2026-04-16

## Alternatives

- Manual QA only
- Platform-specific budgets before shared guardrails
- Feature-first development with deferred performance gates

## Consequences

- Positive: regressions can be surfaced in UI counters and automated tests.
- Positive: invalid oversized inputs are rejected before expensive processing.
- Negative: some legitimate large files require future tiled/streaming work.

## Implementation Notes

- Keep linked with `performance/*` and `execution/02-measurability-and-ci.md`.
- Runtime evidence: `src/core/fileGuards.ts`, `src/core/frameBudget.ts`,
  `src/core/viewportQueue.ts`, `src/core/operation.ts`, and related tests.

<!-- stable-id: adr-005-performance-budgets -->
