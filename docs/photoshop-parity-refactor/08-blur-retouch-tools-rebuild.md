# Blur and Retouch Tools Rebuild

> Status: Primary implementation pass completed on 2026-03-28.

## Problem Statement

Blur and other retouch-family tools are currently broken or unstable because they are routed through a generic retouch interaction and expensive CPU-heavy compositor work. This creates poor results, FPS collapse, and unpredictable behavior.

## Expected Photoshop-Like Behavior

- Blur behaves like a brush-based localized pixel effect with controllable strength.
- Retouch-family tools have stable brush-based interaction and clear per-tool options.
- Clone, Healing, Blur, Dodge, and History Brush share a common stroke engine where appropriate but keep distinct effect logic.
- These tools should be usable on real raster targets without frequent freezing or crashes.

## Current Likely Root Causes In This Codebase

- `src/core/engine.ts` maps multiple retouch tools into one generic `retouch` interaction mode.
- `src/core/compositor.ts` applies some retouch work using expensive `getImageData` and full-canvas operations.
- `src/store/editorStore.ts` performs destructive bake work after retouch interactions, increasing memory pressure and latency.
- Tool-specific options are not modeled deeply enough in `src/components/layout/OptionsBar.tsx`.

## Architecture Changes Needed

- Build a shared retouch stroke engine on top of the new pixel/raster pipeline.
- Implement per-tool processors:
  - blur
  - sharpen or future variant
  - dodge/burn
  - clone
  - healing
  - history brush
- Limit recomputation to invalidated tiles or affected regions.
- Decouple live stroke feedback from full document export/composition.

## State/Data Model Changes

- Add tool-specific settings:
  - blur strength
  - clone source state
  - healing sample mode
  - dodge range/exposure
  - history brush source state
- Add per-stroke affected-region tracking for invalidation.
- Store clone and history source references explicitly, not as ad hoc runtime flags.

## UI/UX Changes

- Give Blur and retouch tools real option rows in the Options Bar.
- Show clone source feedback when source is set.
- Differentiate retouch cursors from paint cursors when needed.
- Expose sample-all-layers or current-layer-only options where appropriate.

## Implementation Steps

1. Refactor generic `retouch` into a retouch controller family.
2. Move tool-specific pixel processing into dedicated modules.
3. Implement region-limited destructive application over tile-backed raster surfaces.
4. Remove post-interaction bake steps that rebuild isolated layer images unnecessarily.
5. Add real options for Blur, Clone, Healing, Dodge, and History Brush.
6. Validate these tools on large and small documents without freezing.

## Edge Cases

- clone source outside current layer bounds
- blur on transparent edge pixels
- healing over masked content
- using history brush before history source is set
- locked layers or unsupported layer types

## Acceptance Criteria

- Blur is functional and visibly applies a localized brush-based effect.
- Retouch operations no longer freeze or crash the app during normal usage.
- Clone and other retouch tools have understandable state and UI.
- Post-stroke latency is dramatically lower than the current behavior.

## Manual QA Scenarios

- Use Blur on a detailed raster layer with different strength settings.
- Set a clone source and paint a cloned region across the canvas.
- Use History Brush after a paint edit and confirm it restores from the correct source.
- Run rapid short retouch strokes and confirm stability.

## Dependencies On Other Roadmap Files

- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `03-brush-eraser-pixel-engine.md`.
- Depends on `06-color-system-eyedropper-swatches.md`.
- Depends on `12-performance-stability-render-pipeline.md`.
- Covered by `13-validation-manual-test-cases.md`.
