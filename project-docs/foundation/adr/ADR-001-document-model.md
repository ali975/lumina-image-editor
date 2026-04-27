---
status: accepted
priority: P0
depends_on: []
last_updated: 2026-04-16
adr_id: ADR-001
---

# ADR-001: Document and layer data model

## Context

Large layered projects have competing requirements for memory use, undo
consistency, recovery, and import/export compatibility. The runtime model must be
stricter than external file metadata so corrupted or partial imports cannot
replace editor state.

## Decision

- **Decision:** Use `CoreDocument` as the editable source of truth with an
  explicit revision, bounded dimensions, and a validated tree-shaped layer graph.
  Session snapshots must validate schema version, document id, layer ids, layer
  bounds, group membership, and duplicate references before replacing runtime
  state.
- **Owner:** Lumina Core
- **Date:** 2026-04-16

## Alternatives

- Flat layer list with implicit groups
- External sidecar layer metadata
- Import metadata as editor state without a normalized project model

## Consequences

- Positive: predictable serialization, recovery, and undo/revision behavior.
- Positive: parser hardening can reject malformed projects before UI mutation.
- Negative: future advanced layer features require explicit migration support.

## Implementation Notes

- Keep synchronized with `core-engine/01-doc-model-and-properties.md`.
- Runtime evidence: `src/core/project.ts`, `src/core/engine.ts`, and
  `tests/project-validation.test.ts`.

<!-- stable-id: adr-001-document-model -->
