---
status: completed
priority: P0
depends_on: [core-engine/01-doc-model-and-properties.md]
last_updated: 2026-04-16
---

# History, Undo And Non-Destructive Editing

## Goal

Keep undo/redo deterministic through revision commits while bounding memory
growth and preserving the current non-destructive layer boundaries.

## Completed Scope

- [x] Continuous brush/erase/retouch interactions are represented as merged
  history command names in runtime policy.
- [x] Undo history is bounded by max revision count and estimated serialized
  snapshot bytes.
- [x] Pruning is applied in the central `commitDocumentChange` path, so direct
  document edits cannot bypass the history budget.
- [x] If a saved revision is pruned, the document is marked as needing a new save
  instead of pretending it is still clean.
- [x] Non-destructive alpha boundaries are explicit: adjustment layers and smart
  object shells remain the safe nondestructive kinds.

## Acceptance Criteria

- [x] Stress policy test prunes more than N revisions back to the budget.
- [x] Estimated history bytes are measured for each document history.
- [x] Brush stroke merge scope is executable policy.
- [x] Crash/recovery path remains covered by signed autosave/project snapshots
  from the reliability plan.

## Runtime Evidence

- `src/core/historyPolicy.ts`
- `src/core/engine.ts`
- `tests/trust-foundation.test.ts`
- `src/core/autosave.ts`
- `src/core/project.ts`

## Risks

- Snapshot-based history is still heavier than future command-diff history.
  The P0 budget prevents unbounded growth until a tile/diff history model exists.

## AI Implementation Notes

- New document mutations must continue to use `commitDocumentChange` unless they
  are view-only session state changes.
- Future destructive commands should add explicit policy coverage before being
  exposed through UI.

<!-- stable-id: core-engine-02-history-undo -->
