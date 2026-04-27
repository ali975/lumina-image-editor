# Move, Transform, and Layer Targeting Parity

> Status: Primary implementation pass completed on 2026-03-28.
> Status update: Move semantics were pushed further on 2026-03-28 with explicit selection move vs selected-pixels move context.
> Status update: Selected raster content can now be promoted toward a floating-selection style independent layer on 2026-03-28.
> Status update: Floating selection source tracking and anchor-back behavior were added on 2026-03-28.

## Problem Statement

The Move tool is effectively nonfunctional because the current behavior mixes layer selection, layer movement, and layer marquee behavior without Photoshop-like targeting rules. Users cannot reliably move what they think they selected.

## Expected Photoshop-Like Behavior

- Move tool should move selected layer(s), object(s), or content depending on current selection and tool options.
- Auto-select should optionally target layers or groups by clicking visible content.
- Transform controls should be optional and should target the active selection context.
- Moving should respect locked layers, linked layers, groups, and active selection boundaries.

## Current Likely Root Causes In This Codebase

- `src/core/engine.ts` starts `moveLayer` only for non-group layer hits, otherwise it falls back to `layerMarquee`.
- There is no separate concept for moving selected pixels versus moving layer transforms.
- Auto-select and transform-control options in `src/components/layout/OptionsBar.tsx` are mostly decorative.
- `src/components/workspace/Canvas.tsx` relies on rectangle-only target resolution, causing missed or wrong move targets.

## Architecture Changes Needed

- Define explicit Move tool target modes:
  - layer transform
  - group transform
  - selected pixels/content
  - path/object transform
  - selection boundary move
- Resolve target selection before drag starts using shared hit-test services.
- Introduce transform sessions with stable handles, anchor points, and modifier behavior.

## State/Data Model Changes

- Add `moveTargetKind` to interaction state.
- Add transform session state:
  - target ids
  - anchor
  - initial bounds
  - modifier flags
- Add persistent Move tool options:
  - auto-select off/layer/group
  - show transform controls
  - sample visible layers for targeting

## UI/UX Changes

- The Options Bar must expose real Move tool behavior.
- Canvas should show transform handles only when appropriate.
- Active layer or moved target should be obvious in both canvas and layer panel.
- Cursor feedback should distinguish move content, move selection, and transform handle modes.

## Implementation Steps

1. Replace current Move drag start logic with shared target resolution.
2. Implement move-target decision rules based on active selection and Move tool options.
3. Add transform sessions for layer(s), groups, and selection boundary moves.
4. Wire transform controls to real transform commands.
5. Preserve multi-select moves without collapsing selection unexpectedly.
6. Add keyboard nudging and shift-constrained movement.

## Edge Cases

- moving grouped layers with nested clipping masks
- moving a selected pixel region inside a raster layer
- auto-select disabled while clicking a non-active visible layer
- locked position or fully locked layers
- moving while transform controls are hidden

## Acceptance Criteria

- Move tool reliably moves the expected target.
- Auto-select produces predictable layer targeting.
- Multi-layer movement and transform are stable.
- Move tool no longer falls back to unrelated rectangle-selection behavior.

## Manual QA Scenarios

- Enable auto-select and click overlapping visible layers to confirm correct targeting.
- Disable auto-select and confirm dragging moves only the already selected target.
- Move multiple selected layers together.
- Move content within an active pixel selection and confirm behavior matches context.

## Dependencies On Other Roadmap Files

- Depends on `01-selection-hit-testing-state.md`.
- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `10-layer-panel-active-layer-ux.md`.
- Depends on `12-performance-stability-render-pipeline.md`.
- Covered by `13-validation-manual-test-cases.md`.

## Status Update

- Implemented: move behavior now separates whole-layer moves, selection-boundary moves, and selected-pixel moves.
- Implemented: selected raster content can promote into a floating selection with source-layer tracking.
- Implemented: floating selection can be anchored back into the source raster through a shared command path.
- Updated: move interaction was simplified again for release hardening; the active layer is now the primary move target so manual dragging is more predictable and less context-confused.
