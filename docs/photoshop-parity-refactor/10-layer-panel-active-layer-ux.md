# Layer Panel and Active Layer UX Parity

> Status: Primary implementation pass completed on 2026-03-28.

## Problem Statement

The UI does not make the active layer and active edit target clear enough, and canvas targeting is not reliably mirrored by layer panel state. This causes confusion about what will move, paint, erase, mask, or transform.

## Expected Photoshop-Like Behavior

- The active layer is always visually obvious in the Layers panel.
- Multi-selected layers remain clearly distinguished from the active layer.
- The active edit target is visible:
  - layer pixels
  - layer mask
  - vector mask
  - text/path object where relevant
- Clicking in canvas and clicking in the layer panel should stay synchronized.
- The active layer should remain visible in the panel even after reordering or auto-selection changes.

## Current Likely Root Causes In This Codebase

- `src/components/panels/LayersPanel.tsx` has active row highlighting, but active layer visibility and target clarity are still weak.
- `src/core/engine.ts` collapses selection state on some `setActiveLayer` flows.
- Canvas targeting and layer panel targeting are not driven by one authoritative target model.
- Layer thumbnails and cues do not communicate enough about active content versus masks or vectors.

## Architecture Changes Needed

- Use one authoritative active-target state shared by canvas and panel.
- Add target descriptors for:
  - active layer
  - selected layers
  - active edit target
  - active path/vector mask
- Add reliable panel scrolling/focus behavior when the active layer changes.
- Ensure layer panel interactions dispatch the same command system as canvas targeting.

## State/Data Model Changes

- Add explicit `activeEditSurface` and `activeTargetDescriptor`.
- Preserve multi-selection independently from active layer.
- Add layer-panel UI state for scroll-follow-active and disclosure state persistence.
- Add thumbnail metadata so active layer preview states can be drawn consistently.

## UI/UX Changes

- Stronger active layer highlight and clear edit-target badges.
- Clear distinction between active, selected, locked, hidden, clipped, and masked states.
- Auto-scroll active layer into view when selection changes from canvas or command execution.
- Improve thumbnails and target icons so the user always knows whether they will paint on layer pixels or a mask.

## Implementation Steps

1. Refactor active-target state so layer panel and canvas use the same source of truth.
2. Change layer clicks so they do not accidentally destroy multi-selection context.
3. Add auto-scroll-to-active behavior.
4. Add explicit edit-target badges for pixels, mask, and vector mask.
5. Improve row highlight semantics for active versus selected versus hovered.
6. Update layer thumbnails and target indicators to reflect real document state.

## Edge Cases

- active layer inside collapsed group
- auto-select changing active layer while user is scrolled elsewhere in panel
- selected layers spanning multiple groups
- active mask target on a hidden or locked layer
- layer deletion while active layer is scrolled into view

## Acceptance Criteria

- The active layer is always obvious and remains visible in the panel.
- The active edit target is unambiguous.
- Canvas targeting and layer panel targeting stay synchronized.
- Multi-selection is preserved and understandable.

## Manual QA Scenarios

- Auto-select a layer from canvas and confirm the panel scrolls to reveal it.
- Select multiple layers, then activate one mask target and confirm the UI distinction remains clear.
- Reorder layers and confirm the active layer stays visible and highlighted.
- Toggle between layer pixels and mask editing and confirm the panel updates immediately.

## Dependencies On Other Roadmap Files

- Depends on `01-selection-hit-testing-state.md`.
- Depends on `04-move-transform-layer-targeting.md`.
- Depends on `07-pen-path-vector-mask-redesign.md`.
- Feeds `11-menu-bar-command-system.md`.
- Covered by `13-validation-manual-test-cases.md`.
