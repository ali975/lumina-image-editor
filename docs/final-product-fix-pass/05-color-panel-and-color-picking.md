# Color Panel and Color Picking

## Problem Statement

Color selection is improved but still needs a stronger Photoshop-like workflow and more reliable picking from the visible image.

## Expected Photoshop-Like Behavior

- Foreground/background colors are easy to inspect, swap, and edit.
- Eyedropper samples the intended visible color under the cursor.
- Color controls remain consistent with toolbar swatches and painting tools.

## Current Likely Root Causes In This Codebase

- The new color panel works, but there is no larger color workflow beyond the panel.
- Eyedropper relies on preview sampling and needs continued correctness under scaling and zoom.

## Required Architecture/State Changes

- Keep one foreground/background color source of truth in store state.
- Keep composite sampling stage-aware and preview-scale-aware.

## UI/UX Changes

- Keep the right color panel as the authoritative foreground/background surface.
- Make sure toolbar swatches open or focus the color panel consistently.

## Implementation Steps

- [x] Recheck eyedropper sampling against the latest zoom/pointer fixes.
- [x] Verify foreground/background swap and target selection remain consistent.
- [x] Harden color panel interactions where weak points remain.

## Edge Cases

- Sampling from transparent areas should not crash or misreport.
- Color picking should work after zoom and pan.

## Acceptance Criteria

- Eyedropper reliably sets foreground or background color from the visible image.
- Color panel changes immediately affect painting tools.

## Manual QA Cases

- Pick colors from an imported image at several zoom levels.
- Swap foreground/background colors, then paint and confirm the correct color is used.

## Dependencies On Other Roadmap Files

- Depends on `01-viewport-pan-zoom-coordinate-system.md`
- Feeds `03-brush-eraser-1px-pen-precision.md`
