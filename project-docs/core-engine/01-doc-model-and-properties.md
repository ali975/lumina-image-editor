---
status: completed
priority: P0
depends_on: [foundation/adr/ADR-001-document-model.md]
last_updated: 2026-04-16
---

# Document Model And Properties

## Goal

Keep the layer tree, metadata, dimensions, resolution and document-level
properties represented consistently in runtime state, saved snapshots and UI
property edits.

## Completed Scope

- [x] Layer kind schema for raster, text, shape, group, adjustment and smart
  object shell layers is recorded in runtime policy.
- [x] Property edits continue to use `commitDocumentChange`, producing
  undoable/redoable revisions for accepted changes.
- [x] Property numeric inputs are sanitized before they can enter history state.
- [x] Snapshot serialization now carries `modelVersion` with migration for
  legacy snapshots that did not have the field.
- [x] Broken state recovery remains backed by project validation before session
  replacement.
- [x] Basic document model memory profile exists for layer count and serialized
  JSON byte estimate.

## Acceptance Criteria

- [x] Large-document model profile path exists through
  `estimateDocumentModelMemory`.
- [x] Corrupt state recovery has a validation layer through
  `validateEditorCoreState`.
- [x] Legacy snapshots without a document model version migrate to the current
  version.
- [x] Invalid numeric property edits cannot create NaN/Infinity layer state.
- [x] Property edits are covered by undo/redo regression tests.

## Runtime Evidence

- `src/core/documentModel.ts`
- `src/core/project.ts`
- `src/core/engine.ts`
- `src/core/mockDocuments.ts`
- `tests/trust-foundation.test.ts`

## Risks

- Advanced future layer kinds must update `LAYER_KIND_SCHEMAS`, the serializer,
  renderer mapping and this plan file together.

## AI Implementation Notes

- New layer kinds must stay aligned with ADR-001 and must include schema,
  migration and validation coverage before being exposed in UI.

<!-- stable-id: core-engine-01-doc-model -->
