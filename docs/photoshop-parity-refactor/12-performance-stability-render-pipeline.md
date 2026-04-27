# Performance, Stability, and Render Pipeline Refactor

> Status: Primary implementation pass completed on 2026-03-28.
> Status update: Paint/move interaction preview load was reduced further on 2026-03-28 with lower-cost live preview budgets and fewer heavyweight commits.
> Status update: Compositor scheduling was tightened further on 2026-03-28 so overlapping live-preview renders collapse into a single queued pass.
> Status update: Cached compositor layer output is now reused for stronger picking decisions on 2026-03-28, reducing duplicate visibility estimation work during interaction.

## Problem Statement

Serious FPS drops and occasional crashes during painting and interaction are architecture-level problems. The current pipeline performs too much cloning, preview rebuilding, and recomposition work during active interactions.

## Expected Photoshop-Like Behavior

- Painting, erasing, blur, selection drags, move drags, and navigation should stay responsive.
- Live preview should update only the affected regions where possible.
- The app should not freeze or crash during common editing actions.
- Interaction performance should be stable on medium and large documents.

## Current Likely Root Causes In This Codebase

- `src/core/engine.ts` uses `structuredClone` during state mutation and history commits.
- `src/core/viewModel.ts` rebuilds scene data too aggressively during interactions.
- `src/core/compositor.ts` often recomposites full document output and generates blob URLs for live preview.
- `src/components/workspace/Canvas.tsx` refreshes preview image output when active document objects churn.
- `src/store/editorStore.ts` performs expensive post-retouch baking that can spike memory and CPU.
- CPU-heavy `getImageData` paths exist inside live retouch effects.

## Architecture Changes Needed

- Separate committed document model from transient preview model.
- Introduce invalidation-aware rendering at tile or region level.
- Avoid full `structuredClone` on every interaction path.
- Cache immutable layer data and recompute only affected surfaces.
- Remove blob-generation loops from high-frequency live interaction where possible.
- Add crash-resistant guards around large image operations and async task cancellation.

## State/Data Model Changes

- Add immutable document revision slices or structural sharing instead of full cloning.
- Add tile invalidation metadata and dirty-region tracking.
- Add preview cache entries keyed by layer revision and viewport state.
- Add background task or worker metadata for expensive recomposition where applicable.

## UI/UX Changes

- Surface loading/progress only when truly needed, not on every stroke.
- Avoid visible flashing or stale image swaps during paint and navigation.
- Provide meaningful fallback behavior if a large operation is still processing.

## Implementation Steps

1. Profile the current interaction loop and identify the highest-frequency recomposition paths.
2. Replace full-document blob preview refresh during active paint with region or surface-level invalidation.
3. Replace expensive full-state cloning with structural sharing or command-local mutation plans.
4. Remove synchronous destructive bake work from input-critical paths.
5. Move heavy retouch/image processing off the main interaction loop where feasible.
6. Add error boundaries and task cancellation for abandoned previews.
7. Add regression benchmarks for paint, move, selection drag, and zoom.

## Edge Cases

- large documents with many visible layers
- quick strokes combined with zoom or pan
- repeated undo/redo after heavy paint sessions
- switching documents during asynchronous preview work
- exporting while painting or retouching

## Acceptance Criteria

- Painting no longer falls to 1 FPS during ordinary use.
- Common tool interactions no longer trigger occasional crashes.
- Live preview work is invalidation-aware instead of full-document heavy by default.
- Performance-sensitive work is measurable and benchmarked.

## Manual QA Scenarios

- Paint continuously on a large document for 10 seconds and observe FPS stability.
- Use Blur and Eraser in quick alternating strokes without crashing.
- Move large layers repeatedly while zoomed in.
- Undo and redo a long paint history without freezing.

## Dependencies On Other Roadmap Files

- Depends on `02-tool-architecture-input-routing.md`.
- Feeds `01-selection-hit-testing-state.md`.
- Feeds `03-brush-eraser-pixel-engine.md`.
- Feeds `04-move-transform-layer-targeting.md`.
- Feeds `05-lasso-marquee-selection-parity.md`.
- Feeds `06-color-system-eyedropper-swatches.md`.
- Feeds `08-blur-retouch-tools-rebuild.md`.
- Feeds `09-zoom-pan-canvas-navigation.md`.
- Feeds `13-validation-manual-test-cases.md`.

## Status Update

- Implemented: canvas preview uses a serialized compositor queue so rapid interaction does not pile up overlapping renders.
- Implemented: document cache and layer cache are now separable, allowing interaction-time previews to reuse layer cache without stale full-document cache reuse.
- Implemented: compositor cache output is reused by hit-testing, cutting duplicate visibility work for procedural-content picking.
