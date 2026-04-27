# Tool Architecture and Input Routing Refactor

> Status: Primary implementation pass completed on 2026-03-28.

## Problem Statement

The editor currently routes too much tool behavior directly inside `Canvas.tsx` and mixes UI events, engine mutations, preview logic, and ad hoc tool rules. This makes tools inconsistent, hard to debug, and hard to extend to Photoshop-like behavior.

## Expected Photoshop-Like Behavior

- Each tool has a clear contract for pointer down, drag, pointer up, modifiers, double-click, and keyboard overrides.
- Temporary modifiers behave consistently across tools.
- Tools can share common behavior such as hit-testing, snapping, selection targeting, and preview rendering without duplicating logic.
- Spacebar hand-pan and standard selection/move modifiers work predictably.

## Current Likely Root Causes In This Codebase

- `src/components/workspace/Canvas.tsx` contains tool-specific branching for text creation, eyedropper, pen/path editing, resize handles, path editing, and pointer interaction.
- `src/core/engine.ts` has `beginCanvasInteraction`, `updateCanvasInteraction`, and `endCanvasInteraction` with too many tool-specific branches.
- `src/components/layout/OptionsBar.tsx` exposes options that are not actually bound to tool contracts.
- Duplicate `pen` and `path` tool ids create divergent flows for one conceptual system.

## Architecture Changes Needed

- Introduce a tool controller registry, for example:
  - `ToolController`
  - `ToolSession`
  - `ToolOptionModel`
- Route DOM events into a normalized input layer:
  - pointer events
  - key events
  - wheel events
  - modifier state
- Keep `Canvas.tsx` responsible for viewport event forwarding and visual overlays only.
- Let engine/tool controllers decide:
  - what target is being edited
  - what preview state should be shown
  - what command is committed

## State/Data Model Changes

- Replace generic `interaction.mode` strings with typed session models per tool family.
- Add tool option models for:
  - move/transform
  - marquee/lasso/wand
  - brush/eraser
  - retouch
  - pen/path
  - navigation
  - eyedropper/color sampling
- Remove duplicate `pen` and `path` tool ids and replace them with one coherent path tool family plus mode options.

## UI/UX Changes

- Options Bar should read and write to real tool option models.
- Toolbar should map one visible tool button to one conceptual system.
- Tool-specific cursor, hover hint, and overlay behavior should come from the active tool controller.
- Temporary tool switches such as spacebar pan should be visible and reversible without corrupting state.

## Implementation Steps

1. Create a core `ToolRegistry` and move current tool branching out of `Canvas.tsx`.
2. Normalize pointer and keyboard events into document-space input packets.
3. Split current interactions into dedicated controller modules.
4. Migrate Options Bar state from UI-only toggles to controller-backed option models.
5. Remove duplicate Pen/Path tool ids and migrate references.
6. Add temporary modifier logic:
   - spacebar pan
   - alt/option sampling or clone source behavior
   - shift constrained movement or angle snapping
7. Update tests so tools can be exercised without rendering a React canvas.

## Edge Cases

- tool switching during an active drag
- modifier keys changing mid-stroke
- losing pointer capture or window focus during painting
- multiple open documents with different active tool state
- text editing sessions that temporarily suspend normal tool routing

## Acceptance Criteria

- `Canvas.tsx` no longer owns tool-specific business logic.
- Tool options in the UI correspond to actual engine behavior.
- Duplicate Pen/Path confusion is removed.
- Core tool sessions can be tested without DOM-specific assumptions.

## Manual QA Scenarios

- Start a move drag, press spacebar, confirm temporary pan, and release back to move.
- Hold shift while moving or drawing a path and confirm constrained behavior.
- Switch from Brush to Eyedropper and back without stale options leaking.
- Begin text edit mode and confirm canvas-level tools are suspended until edit ends.

## Dependencies On Other Roadmap Files

- Depends on `01-selection-hit-testing-state.md`.
- Feeds every other roadmap file.
- Most directly required by `03-brush-eraser-pixel-engine.md`, `04-move-transform-layer-targeting.md`, `05-lasso-marquee-selection-parity.md`, `07-pen-path-vector-mask-redesign.md`, and `09-zoom-pan-canvas-navigation.md`.
