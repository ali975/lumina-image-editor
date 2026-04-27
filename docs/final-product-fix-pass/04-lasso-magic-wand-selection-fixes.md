# Lasso and Magic Wand Selection Fixes

## Problem Statement

Lasso still feels unreliable in practical use and Magic Wand must behave more like a real color-based selection tool.

## Expected Photoshop-Like Behavior

- Lasso draws a freehand border and closes on mouse-up.
- Selection combine modes work consistently.
- Magic Wand selects similar color regions with contiguous behavior by default.

## Current Likely Root Causes In This Codebase

- Live lasso preview exists, but the final polygon path may still be too noisy or undersampled.
- Magic Wand uses contiguous flood fill but lacks user-facing tolerance and sample controls.
- Selection UI does not surface enough control over the current behavior.

## Required Architecture/State Changes

- Keep lasso as polygon-region selection, not bounds fallback.
- Add Magic Wand settings to state, at least tolerance and contiguous/sample-all-layers defaults.
- Use the visible composite where appropriate for Photoshop-like sample-all-layers behavior.

## UI/UX Changes

- Options bar should expose Magic Wand tolerance.
- Lasso and Magic Wand should visibly honor replace/add/subtract/intersect modes.

## Implementation Steps

- [x] Refine lasso point sampling and final polygon simplification.
- [x] Add Magic Wand tolerance setting to editor state and options bar.
- [x] Keep contiguous flood fill, with tolerance adjustable from UI.
- [x] Verify the resulting selection contour remains accurate.

## Edge Cases

- Tiny selections should still close correctly.
- Transparent clicks should not create junk selection bounds.
- Multi-layer visible composites should still sample correctly for Wand.

## Acceptance Criteria

- Lasso behaves like a true freeform selection tool.
- Magic Wand creates predictable color-based selections with tolerance control.

## Manual QA Cases

- Draw tight lasso selections around irregular shapes and confirm the final border matches the path.
- Click similar and dissimilar color areas with several tolerance values.
- Test add/subtract/intersect selection modes with both Lasso and Wand.

## Dependencies On Other Roadmap Files

- Depends on `01-viewport-pan-zoom-coordinate-system.md`
- Feeds `07-gradient-tool-and-background-removal.md`
- Feeds `11-validation-manual-test-cases.md`
