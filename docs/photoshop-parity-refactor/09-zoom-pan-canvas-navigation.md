# Zoom, Pan, and Canvas Navigation Stability

> Status: Primary implementation pass completed on 2026-03-28.
> Status update: Interaction-time preview budgeting and more stable large-canvas navigation behavior were pushed further on 2026-03-28.
> Status update: Preview render queue overlap was reduced further on 2026-03-28 by serializing compositor work during dense interaction.

## Problem Statement

Zoom and pan behavior is currently unstable and hard to predict. The current canvas navigation is tied to DOM transforms and limited wheel behavior, which causes mismatch between pointer coordinates, hit-testing, and user expectations.

## Expected Photoshop-Like Behavior

- Zoom should feel stable and predictable.
- Zoom should anchor around the cursor or chosen focal point.
- Pan should work reliably via Hand tool and temporary modifiers.
- The canvas should preserve coordinate correctness while zooming and panning.
- Standard desktop expectations such as repeated zoom in/out, fit-to-screen, and 100% view should be supported.

## Current Likely Root Causes In This Codebase

- `src/components/workspace/Canvas.tsx` uses CSS transforms for stage rendering and custom coordinate conversion that is easy to desynchronize.
- Wheel zoom currently depends on `ctrlKey || metaKey` and adjusts only the scalar value, not a stable viewport anchor.
- `src/core/engine.ts` treats zoom as a simple scalar and pan as a raw offset, without a formal viewport model.
- Hit-testing and overlays depend on view-model coordinates that may not perfectly match stage transforms.

## Architecture Changes Needed

- Introduce a dedicated viewport model:
  - zoom
  - pan
  - viewport bounds
  - focal point
- Normalize document-to-screen and screen-to-document transforms in one place.
- Let navigation tools update viewport state through commands, not direct component math.
- Support fit-screen, fill-screen, actual pixels, and zoom-step commands.

## State/Data Model Changes

- Add a `ViewportState` model with authoritative transform utilities.
- Add navigation commands:
  - zoom in
  - zoom out
  - zoom to 100%
  - fit on screen
  - pan by delta
  - zoom to point
- Add temporary hand-pan override state.

## UI/UX Changes

- Make zoom level display and controls reliable.
- Add fit and 100% commands to menus and shortcuts.
- Keep Hand tool and temporary spacebar pan consistent.
- Use cursor feedback that matches navigation mode.

## Implementation Steps

1. Move all coordinate transform math into a shared viewport utility/service.
2. Rebuild wheel zoom around cursor-anchored viewport changes.
3. Replace ad hoc CSS transform assumptions with authoritative viewport transforms.
4. Add standard zoom commands and menu bindings.
5. Validate hit-testing after navigation changes.
6. Add regression tests for navigation coordinate correctness.

## Edge Cases

- zooming while a stroke is active
- panning near document edges
- zooming extremely far in or out
- touchpad/high-frequency wheel events
- multiple open documents with different viewport state

## Acceptance Criteria

- Zoom in and zoom out are stable and predictable.
- Panning does not break hit-testing or selection behavior.
- Viewport math is centralized and reusable.
- Navigation commands work through menu, shortcuts, and tools.

## Manual QA Scenarios

- Zoom in around a small feature and confirm the feature stays under the cursor.
- Pan with Hand tool and with temporary spacebar override.
- Alternate between fit-screen and 100% and confirm pointer hits remain correct.
- Paint at 1600% zoom and confirm brush landing position is correct.

## Dependencies On Other Roadmap Files

- Depends on `01-selection-hit-testing-state.md`.
- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `12-performance-stability-render-pipeline.md`.
- Feeds `04-move-transform-layer-targeting.md`.
- Feeds `13-validation-manual-test-cases.md`.

## Status Update

- Updated: hand-tool panning now uses screen-space delta rather than document-space remapping, eliminating the drag-time pull effect caused by moving viewport coordinates.
- Updated: menu and shortcut zoom commands now dispatch through the same cursor-anchored viewport math as wheel/tool zoom, so zoom in and zoom out stay spatially tied to the pointer.
