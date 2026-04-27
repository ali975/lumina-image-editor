# Move Tool Active-Layer Behavior

## Problem Statement

Move still feels overcomplicated and can target the wrong content instead of simply moving the active layer the user selected.

## Expected Photoshop-Like Behavior

- Moving a selected or active layer should move that layer predictably.
- If auto-select is not explicitly modeled, the active layer should remain the primary target.
- Floating selections may still move, but they must not break normal layer movement.

## Current Likely Root Causes In This Codebase

- Canvas pointer-down logic still mixes hit-layer targeting with active-layer targeting.
- Engine interaction startup still has leftover selection-context logic from earlier experiments.
- UI copy and move options still describe more behaviors than the current product can safely support.

## Required Architecture/State Changes

- Make active layer the default move target.
- Only fall back to hit-layer selection when there is no usable active layer.
- Keep floating selection support as layer movement rather than a separate hidden mode.

## UI/UX Changes

- Options bar text should describe active-layer movement clearly.
- Any misleading selection-pixel move messaging should be removed or reframed.

## Implementation Steps

- [x] Remove remaining move-tool auto-target behavior that reselects layers on drag.
- [x] Ensure begin-move interaction always uses the active layer first.
- [x] Keep resize handles on the active target only.
- [x] Verify layer transforms commit through normal history flow.

## Edge Cases

- Locked layers should not move.
- Background layer behavior should remain safe.
- Floating selections should still be movable and anchorable.

## Acceptance Criteria

- Dragging with the Move tool moves the active layer reliably.
- Move no longer randomly targets another layer under the pointer.

## Manual QA Cases

- Select a layer in the Layers panel, drag on canvas, and confirm only that layer moves.
- Select a different overlapping layer in the Layers panel and repeat.
- Test a floating selection and verify it still moves and can be anchored.

## Dependencies On Other Roadmap Files

- Depends on `01-viewport-pan-zoom-coordinate-system.md`
- Feeds `08-menu-bar-and-close-save-prompts.md`
- Feeds `10-performance-stability-and-build-hardening.md`
