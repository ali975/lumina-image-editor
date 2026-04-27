# Brush and Eraser Pixel Engine Rebuild

> Status: Primary implementation pass completed on 2026-03-28.

## Problem Statement

Brush and Eraser behavior is currently a lightweight stroke-record system that is too expensive during live preview and too weak for Photoshop-like control. Manual testing shows broken or unstable painting, missing brush variants, and severe FPS drops.

## Expected Photoshop-Like Behavior

- Brush and Eraser should feel immediate and stable even during long strokes.
- Brush options should include sane Photoshop-like controls:
  - preset
  - size
  - hardness
  - opacity
  - flow
  - spacing
  - smoothing
  - blend mode
- Eraser should behave like a brush-based destructive pixel tool on raster layers.
- Sampling and target behavior should be clear when painting on layer pixels versus masks.

## Current Likely Root Causes In This Codebase

- `src/core/types.ts` only defines a minimal `BrushSettings`.
- `src/core/engine.ts` stores brush/eraser work as stroke records instead of a stable tile-backed raster mutation pipeline.
- `src/core/compositor.ts` recomposites full canvas output for live updates and uses expensive canvas work repeatedly.
- `src/store/editorStore.ts` triggers destructive bake work after retouch interactions.
- `src/components/layout/OptionsBar.tsx` exposes brush settings but does not model Photoshop-like brush families or presets.

## Architecture Changes Needed

- Introduce a tile-backed raster mutation pipeline for active paint targets.
- Separate live stroke preview from committed tile updates.
- Add brush dab generation and interpolation independent of DOM refresh rate.
- Add a brush preset system and per-tool option profiles.
- Support painting to:
  - layer pixels
  - layer masks
  - quick mask or selection channel

## State/Data Model Changes

- Expand brush settings to include:
  - flow
  - smoothing
  - mode
  - sampled spacing
  - brush tip/preset id
- Add raster tile invalidation data so only changed regions re-render.
- Add paint target metadata:
  - current layer pixels
  - current layer mask
  - sample all layers
  - preserve transparency

## UI/UX Changes

- Replace generic brush controls with a structured Brush Options Bar.
- Expose current brush preset and brush tip preview.
- Make erase mode visually distinct while sharing the same underlying stroke engine.
- Show whether painting targets pixels, mask, or selection channel.

## Implementation Steps

1. Design a `RasterSurface` abstraction for tile-backed layer content.
2. Replace stroke-record-only live preview with buffered stroke application over invalidated tiles.
3. Implement brush dab interpolation with configurable spacing and smoothing.
4. Implement Eraser as a mode of the same engine with destructive transparency behavior.
5. Add brush presets and option persistence.
6. Wire mask painting through the same engine with grayscale mask output rules.
7. Remove or isolate expensive full-document recomposition during active paint interaction.

## Edge Cases

- very fast strokes with skipped DOM frames
- painting on tiny layers or near document edges
- painting on masked, clipped, or partially locked layers
- switching foreground/background color mid-session
- brush strokes on large documents at high zoom

## Acceptance Criteria

- Brush and Eraser no longer tank FPS during normal usage.
- Strokes appear continuously and land where the cursor indicates.
- Eraser behaves like a real destructive pixel tool.
- Brush settings are rich enough to match basic Photoshop expectations.

## Manual QA Scenarios

- Draw a 10-second continuous stroke and confirm no 1-FPS behavior.
- Paint on a layer mask and confirm grayscale mask output affects visibility.
- Switch between brush presets and confirm spacing/hardness/flow changes are visible.
- Erase on a raster layer with and without preserve-transparency.

## Dependencies On Other Roadmap Files

- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `06-color-system-eyedropper-swatches.md`.
- Depends on `12-performance-stability-render-pipeline.md`.
- Feeds `08-blur-retouch-tools-rebuild.md`.
- Covered by `13-validation-manual-test-cases.md`.
