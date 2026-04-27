# Lasso, Marquee, and Selection Tool Parity

> Status: Primary implementation pass completed on 2026-03-28.
> Status update: Lasso combine behavior was advanced on 2026-03-28 from bounds fallback toward region-based boolean selection logic.

## Problem Statement

The Lasso tool currently behaves like a rectangular selection, and the broader selection system does not distinguish rectangular, freeform, and region-based selection logic. This breaks a core Photoshop expectation and makes precision selection unusable.

## Expected Photoshop-Like Behavior

- Marquee tools create geometric selections with dedicated rectangle or ellipse logic.
- Lasso creates a true freeform selection based on pointer path.
- Selection combine modes work consistently:
  - replace
  - add
  - subtract
  - intersect
- Selection preview should remain stable during drag and after commit.
- The selection boundary should be editable and movable independently of layer selection.

## Current Likely Root Causes In This Codebase

- `src/core/engine.ts` maps `marquee`, `lasso`, and `wand` to the same `interaction.mode = 'marquee'`.
- `src/core/types.ts` only supports `SelectionState` with bounds, feather, and inverted flags.
- `src/components/layout/OptionsBar.tsx` gives similar UI to Marquee/Lasso/Wand even though their expected geometry differs.
- `src/components/workspace/Canvas.tsx` does not collect freeform point paths for lasso selection.

## Architecture Changes Needed

- Split selection tool families into distinct controllers:
  - marquee
  - lasso
  - magic wand or future region select
- Add a geometry pipeline that supports rect, ellipse, polygon, and freeform path conversion to selection mask.
- Keep selection combination logic centralized instead of per-tool.
- Add a rasterized selection channel for feathering, inversion, mask conversion, and future refine flows.

## State/Data Model Changes

- Add `selectionShapeKind`:
  - rect
  - ellipse
  - freeformPath
  - rasterMask
- Add `selectionPathPoints` during active lasso interaction.
- Replace `bounds`-only selection storage with a geometry-plus-mask model.
- Add selection tool options:
  - anti-alias
  - feather
  - add/subtract/intersect mode

## UI/UX Changes

- Show a real freeform lasso preview while dragging.
- Differentiate Marquee and Lasso cursor/overlay behavior.
- Keep combine-mode controls visible and understandable.
- Make selection status explicit in the Status Bar and panel state.

## Implementation Steps

1. Remove the shared rectangle interaction path for Marquee/Lasso/Wand.
2. Implement a freeform lasso session that collects document-space points.
3. Convert lasso paths to selection geometry and raster selection masks.
4. Keep marquee geometry separate and support future ellipse parity.
5. Centralize selection combine and feather application.
6. Add movement and transform rules for selection boundary editing.

## Edge Cases

- self-intersecting lasso paths
- tiny lasso loops
- clicking without dragging
- add/subtract operations with no existing selection
- selections partly outside the document bounds
- selection with feather on very small regions

## Acceptance Criteria

- Lasso is a true freeform/path-based selection tool, not rectangle behavior.
- Marquee remains geometric and predictable.
- Selection combine modes behave consistently across tools.
- Selection boundary editing remains stable after commit.

## Manual QA Scenarios

- Draw an irregular lasso around a non-rectangular shape and confirm the selection matches the path.
- Add a second lasso to the first selection and verify union behavior.
- Subtract a lasso from a marquee selection.
- Invert the selection and move the selection boundary.

## Dependencies On Other Roadmap Files

- Depends on `01-selection-hit-testing-state.md`.
- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `12-performance-stability-render-pipeline.md`.
- Feeds `04-move-transform-layer-targeting.md`.
- Feeds `13-validation-manual-test-cases.md`.
