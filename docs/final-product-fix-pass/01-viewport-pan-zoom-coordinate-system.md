# Viewport, Pan, Zoom, and Coordinate System

## Problem Statement

The app still shows viewport drift, unstable zoom at higher levels, and duplicate math paths between stage layout, pointer mapping, and viewport updates.

## Expected Photoshop-Like Behavior

- Hand tool drags the view freely with no snap, drift, or hidden correction.
- Zoom in and zoom out use the pointer position as the reference point.
- The point under the cursor remains visually stable while zooming.
- Horizontal wheel gestures feel like viewport movement, not tool mutation.
- The same coordinate conversion drives rendering, hit-testing, and tool commits.

## Current Likely Root Causes In This Codebase

- Multiple viewport math paths exist in `Canvas.tsx` and `viewport.ts`.
- Pan interaction mixed document-space and screen-space deltas.
- Zoom commands from wheel, menu, and shortcuts are not guaranteed to share one code path.
- CSS transforms and pan updates can visually desync from pointer math.

## Required Architecture/State Changes

- Keep `screenToCanvasPointFromStageRect` as the single pointer mapping entry point.
- Keep pan interaction state in screen-space deltas only.
- Route all zoom requests through one cursor-anchored viewport utility.
- Make wheel handling explicitly branch between zoom, vertical pan, and horizontal pan.

## UI/UX Changes

- `Alt + mouse wheel` should pan horizontally.
- `Ctrl/Cmd + wheel` and Zoom tool should share the same anchor behavior.
- Any pan/zoom animation or easing that causes drag lag should be removed.

## Implementation Steps

- [x] Audit `Canvas.tsx` wheel, drag, and zoom request paths for duplicate math.
- [x] Normalize pan interaction to screen-space origin/current points only.
- [x] Normalize all zoom entry points to one helper that uses the current pointer position.
- [x] Add `Alt + wheel` horizontal pan behavior.
- [x] Expand zoom range only if required by stability fixes and validation.

## Edge Cases

- Zooming with no recent pointer position should anchor to viewport center.
- Pan and zoom should continue to work when no selection exists.
- Pointer mapping should remain correct on scaled displays and after repeated pan/zoom cycles.

## Acceptance Criteria

- No magnetic pull while hand-panning.
- Zoom remains stable through repeated zoom-in and zoom-out cycles.
- `Alt + wheel` pans horizontally without breaking existing zoom behavior.

## Manual QA Cases

- Zoom to at least 1600%-3200% and paint on a small feature; the cursor target should stay correct.
- Pan for several seconds with the Hand tool in all directions; no drift should appear.
- Use `Ctrl/Cmd + wheel`, the Zoom tool, and menu zoom commands on the same spot and confirm the same anchor behavior.
- Use `Alt + wheel` and confirm horizontal pan.

## Dependencies On Other Roadmap Files

- Feeds `02-move-tool-active-layer-behavior.md`
- Feeds `03-brush-eraser-1px-pen-precision.md`
- Feeds `04-lasso-magic-wand-selection-fixes.md`
- Feeds `06-text-placement-and-direct-editing.md`
- Feeds `10-performance-stability-and-build-hardening.md`
