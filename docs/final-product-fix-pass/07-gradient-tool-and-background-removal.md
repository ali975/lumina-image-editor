# Gradient Tool and Background Removal

## Problem Statement

Gradient behavior is still shallow, and the app lacks a practical Photoshop-like background-removal workflow.

## Expected Photoshop-Like Behavior

- Gradient creation is spatially correct and predictable from drag start to drag end.
- Gradient behavior applies cleanly to the active raster layer or selection.
- Background removal targets the active image layer and yields a transparent result or editable mask-like outcome.

## Current Likely Root Causes In This Codebase

- Gradient currently commits a simple primary->secondary linear fill with limited options.
- There is no usable background-removal feature.
- The raster stack already supports image data plus strokes, so background removal likely needs direct raster pixel processing.

## Required Architecture/State Changes

- Add gradient presets/settings to editor state if needed for minimum viable usability.
- Add a background-removal action that processes the active raster layer data directly.
- Keep the result editable by normal eraser/brush or later mask workflows.

## UI/UX Changes

- Gradient options should expose at least reverse behavior or type if safely achievable.
- Background removal should be accessible from a real menu command and/or properties/options flow.

## Implementation Steps

- [x] Improve gradient interaction preview/commit behavior and basic options.
- [x] Add a background-removal command for the active raster layer.
- [x] Implement a practical algorithm appropriate for the repo, such as edge-connected background flood removal on the isolated active layer with tolerance.
- [x] Route the result into transparent pixels on the active layer without fake placeholders.

## Edge Cases

- Background removal should no-op safely on locked or non-raster layers.
- Images with low contrast may need a conservative tolerance default.
- Gradient should still behave correctly with an active selection.

## Acceptance Criteria

- Gradient drag feels spatially correct and usable.
- Background removal produces a meaningful transparent-background result on suitable images.

## Manual QA Cases

- Drag short and long gradients in multiple directions on a raster layer.
- Run background removal on a high-contrast subject image and refine with brush/eraser afterward.

## Dependencies On Other Roadmap Files

- Depends on `01-viewport-pan-zoom-coordinate-system.md`
- Depends on `04-lasso-magic-wand-selection-fixes.md`
- Feeds `10-performance-stability-and-build-hardening.md`
