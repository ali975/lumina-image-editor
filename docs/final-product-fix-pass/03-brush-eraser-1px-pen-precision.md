# Brush, Eraser, and 1px Pencil Precision

## Problem Statement

Brush and eraser still need exact cursor alignment under zoom, and the editor lacks a true hard 1-pixel paint workflow.

## Expected Photoshop-Like Behavior

- Brush and eraser strokes land under the cursor.
- A hard pencil-like mode can place exact pixels without blur or softness.
- Painting stays responsive during long strokes.

## Current Likely Root Causes In This Codebase

- Paint tools still rely on generic stroke rendering for all brush types.
- A true pixel-perfect stroke mode does not exist.
- Live preview and commit paths are close, but not fully specialized for 1px hard painting.

## Required Architecture/State Changes

- Add a dedicated `pencil` tool id and a pixel-perfect stroke flag or mode.
- Keep the shared pointer pipeline from `01`.
- Render pixel-perfect strokes through integer pixel writes or Bresenham-style line stamping.

## UI/UX Changes

- Add a Pencil tool entry in the toolbar.
- Show pencil-specific options in the options bar.
- Keep the cursor preview synchronized with 1px behavior.

## Implementation Steps

- [x] Add a new `pencil` tool to type definitions, toolbar, and options bar.
- [x] Start paint interaction for Pencil with hard 1px settings and a pixel-perfect render mode.
- [x] Update compositing so 1px strokes are rendered without antialias blur.
- [x] Recheck brush/eraser offset under deep zoom with the shared coordinate pipeline.

## Edge Cases

- Single clicks must place exactly one pixel.
- Diagonal strokes should remain contiguous.
- Pixel-perfect mode should not break normal Brush behavior.

## Acceptance Criteria

- A 1px stroke visibly paints one-pixel hard marks under the cursor.
- Brush and Eraser remain spatially correct at high zoom.
- Painting stays responsive enough for manual testing.

## Manual QA Cases

- Draw one-pixel horizontal, vertical, and diagonal lines at 1600%+ zoom.
- Compare Brush vs Pencil behavior on the same raster layer.
- Erase individual pixels with Pencil-sized settings and verify exact removal.

## Dependencies On Other Roadmap Files

- Depends on `01-viewport-pan-zoom-coordinate-system.md`
- Feeds `10-performance-stability-and-build-hardening.md`
- Feeds `11-validation-manual-test-cases.md`
