# Photoshop Parity Refactor Master Plan

> Status: Primary implementation pass completed on 2026-03-28. A release-hardening parity fix pass landed on 2026-03-29 for startup state, paint/erase responsiveness, magic wand, text placement, color UX, move targeting, and menu dropdown behavior.

## Problem Statement

The current editor behaves like a prototype with mixed interaction models instead of a production-grade Photoshop-like desktop editor. Manual testing and code audit show that the current problems are not isolated bugs. They come from a few deep architectural issues:

- selection and hit-testing are geometry-only and inconsistent with composited document state
- input routing is split between UI components and engine logic with too much tool-specific behavior inside the canvas view
- painting and retouch operations trigger expensive full-document recomposition, blob generation, and cloning
- tool contracts are underspecified, causing the Move, Lasso, Blur, Eraser, Eyedropper, and Pen systems to behave inconsistently
- the top menu uses Photoshop-like labels but is not backed by a real command registry

This roadmap defines a root-cause-based refactor aimed at Photoshop-like desktop behavior, not a superficial patch pass.

## Expected Photoshop-Like Behavior

- Tools behave consistently across layer, selection, and canvas contexts.
- The active layer and active target are always obvious.
- Selection tools use the correct geometry and update reliably.
- Move, transform, zoom, pan, paint, erase, blur, and eyedropper behave predictably and quickly.
- Menus, shortcuts, and panel state are backed by real commands.
- The render pipeline supports fast interaction previews without freezing or crashing.

## Current Likely Root Causes In This Codebase

- `src/components/workspace/Canvas.tsx` mixes presentation, pointer routing, hit-testing, preview overlays, tool logic, and text editing.
- `src/core/engine.ts` uses a weak selection model, duplicates tool concepts, and clones large state trees on interaction commits.
- `src/core/viewModel.ts` rebuilds scene/view state too aggressively.
- `src/core/compositor.ts` recomposites too much work for live interaction and uses expensive CPU canvas paths for painting/retouch.
- `src/store/editorStore.ts` couples UI refresh, engine sync, and destructive retouch baking.
- `src/components/layout/MenuBar.tsx`, `Toolbar.tsx`, `OptionsBar.tsx`, and `ColorPanel.tsx` expose Photoshop-like affordances without equivalent command/state systems behind them.

## Architecture Changes Needed

- Introduce a tool controller layer between raw pointer/keyboard input and document mutations.
- Replace rectangle-only selection with a geometry-aware and pixel-aware selection pipeline.
- Split live interaction preview from committed document mutations.
- Move hit-testing and target resolution into engine services instead of `Canvas.tsx`.
- Introduce a real command registry used by menu items, shortcuts, toolbar actions, and contextual panels.
- Replace monolithic full-scene repaint paths with invalidation-aware preview rendering.

## State/Data Model Changes

- Add explicit document targeting state: active layer, selected layers, active edit target, active path, active selection channel.
- Expand selection from `bounds` only to geometric and raster-backed forms.
- Split tool settings by tool family instead of overloading one brush settings object.
- Add command descriptors, menu descriptors, and centralized command execution metadata.
- Add interaction session types for move, transform, freeform selection, pen/path editing, paint, retouch, and navigation.

## UI/UX Changes

- Make active layer, edit target, and selection mode visually persistent.
- Align tool options with Photoshop-like expectations for each active tool.
- Replace decorative menu labels with real menu sections and command handlers.
- Remove duplicate Pen/Path confusion by using a single coherent path tool family.

## Implementation Steps

1. Rebuild selection, hit-testing, and state targeting.
2. Rebuild tool architecture and input routing.
3. Stabilize paint/retouch pixel pipeline and render invalidation.
4. Rebuild Move, Lasso, Zoom/Pan, Pen, Eyedropper, Blur, and Eraser behavior.
5. Refactor menu/command system and layer panel targeting UX.
6. Validate behavior with repeatable Photoshop-parity manual test cases.

## Edge Cases

- hidden layers, locked layers, clipped layers, masked layers, and groups
- very small layers and thin vector shapes that are difficult to click
- high zoom and fractional zoom levels
- rapid brush strokes and quick tool switching
- multi-layer selections with groups and clipping chains
- color sampling on transparent, masked, or adjustment-heavy regions

## Acceptance Criteria

- Every subsystem listed in this roadmap has an implementation-ready spec.
- Dependency order is explicit enough for a later execution pass to follow directly.
- Root causes are tied back to the current codebase, not generic editor advice.

## Manual QA Scenarios

- Walk through each file in this roadmap and confirm that a developer can implement from it without guessing behavior contracts.
- Trace each known manual-testing issue to at least one dedicated roadmap file.

## Dependencies On Other Roadmap Files

- This file coordinates all files in this folder.
- Execution priority should follow:
  - `01-selection-hit-testing-state.md`
  - `02-tool-architecture-input-routing.md`
  - `12-performance-stability-render-pipeline.md`
  - `04-move-transform-layer-targeting.md`
  - `05-lasso-marquee-selection-parity.md`
  - `03-brush-eraser-pixel-engine.md`
  - `08-blur-retouch-tools-rebuild.md`
  - `06-color-system-eyedropper-swatches.md`
  - `09-zoom-pan-canvas-navigation.md`
  - `07-pen-path-vector-mask-redesign.md`
  - `10-layer-panel-active-layer-ux.md`
  - `11-menu-bar-command-system.md`
  - `13-validation-manual-test-cases.md`

## 2026-03-29 Execution Note

- Shared pointer mapping was hardened around the real stage rect so tool hit-testing and placement use one authoritative screen-to-document conversion path.
- Live paint, retouch, and lasso previews were kept out of the expensive composite render path, and interaction-state updates were narrowed to the active document to reduce manual-testing lag.
- Hand-tool navigation was corrected to use screen-space panning without transform easing, and close flows now route through real unsaved-work confirmation rather than silent teardown.
