# Rendering And Performance

## Rendering Pipeline

The rendering flow is:

1. `src/core/viewModel.ts` builds a render scene from the active revision snapshot.
2. The view-model applies live interaction previews to that scene.
3. `src/components/workspace/Canvas.tsx` requests a composite from `renderDocumentComposite()`.
4. `src/core/compositor.ts` renders layers into HTML canvases and composites them.
5. The result is drawn into the preview canvas in `Canvas.tsx`.

This is a fully CPU-side, main-thread Canvas 2D pipeline.

## Scene Construction

`src/core/renderer.ts` translates revision snapshot layers into `RendererSceneLayer` objects. This includes:

- transform
- visibility
- blend mode
- masks
- vector masks
- effects
- raster strokes / gradients / retouches
- text fields
- adjustment settings
- buffer descriptors

The renderer also computes accumulated composite-effect metadata, but actual adjustment processing still happens in the compositor against full canvas pixel data.

## Compositor Behavior

`src/core/compositor.ts` handles:

- raster fills and `imageDataUrl` drawing
- procedural stroke replay
- retouch replay
- text drawing
- shape drawing
- vector path drawing
- layer masks
- vector masks
- drop shadows
- strokes
- clipping masks
- adjustment layers
- full document compositing

Caching exists at two levels:

- layer canvas cache
- document canvas cache

Both are signature-based and store cloned canvases.

## What The "Tile" System Actually Is

Lumina exposes buffer diagnostics in the status bar and properties panel, which makes the project look tile-based. It is not.

`src/core/buffer.ts` only computes descriptive metadata:

- tile size
- tile counts
- dirty tile estimates
- large document mode flag

No code in the project actually:

- stores layer pixels in tiles,
- rerenders individual tiles,
- invalidates partial tiles,
- or composites tile-by-tile.

For future AI work, this distinction is critical: the current tile model is UI scaffolding, not engine infrastructure.

## Interaction Preview Strategy

One of the better design choices is that preview state is synthesized instead of committed immediately:

- move previews transform scene layers in `viewModel.ts`
- resize previews adjust transforms before commit
- gradient preview injects a temporary gradient
- draw-shape preview injects a temporary shape layer
- lasso, paint, and retouch previews are drawn as SVG overlays
- crop preview is UI-only until commit

This keeps undo history cleaner and makes interaction feel responsive. The downside is that correctness is split between preview logic and commit logic, so the two can drift.

## Main Performance Bottlenecks

### 1. Full-snapshot history

Every committed document change clones the whole active snapshot and appends a full revision. This is simple and deterministic, but memory-heavy and increasingly slow as documents grow.

### 2. Full document rerender

`renderDocumentComposite()` composites the whole document canvas even when only a tiny subset changed. Cache hits help, but the fallback path is still full-frame.

### 3. Procedural raster replay

Raster layers are not represented as stable pixel buffers. They are reconstructed by replaying:

- fill,
- image source,
- gradients,
- brush strokes,
- retouch strokes.

Render cost therefore grows with layer edit history, not just current pixels.

### 4. Expensive canvas cloning

The compositor frequently clones canvases for caching and return values. That prevents mutation bugs, but it also increases memory churn.

### 5. Main-thread selection rasterization and contour extraction

`src/core/selection.ts` creates temporary canvases, reads image data, scans pixels for bounds, and can trace contours. Useful, but expensive, especially alongside active interactions.

### 6. Hit testing through rendered alpha

`src/core/hitTest.ts` can consult cached rendered layer alpha and fall back to geometric checks. That improves targeting precision, but couples interactivity to rendering work.

### 7. Large-object remapping after mutations

After most mutations, the store regenerates UI-facing document state through `mapCoreStateToView()`, rebuilding per-document data structures and scenes.

## Existing Mitigations

The project already has a few practical mitigations:

- render request coalescing with `requestAnimationFrame`
- a pending-render queue
- lower preview resolution during paint/retouch and some move/pan interactions
- layer/document caches
- UI-visible frame time and pseudo-memory metrics

These are good tactical fixes, but they do not change the fundamental cost model.

## Current Rendering Correctness Gaps

- clipping masks use the clip target bounds rectangle rather than the clip target's actual alpha/mask output,
- crop mutates document bounds and transforms without cropping raster payloads,
- adjustment layers are applied in a simplified whole-canvas way,
- text rendering depends on browser canvas font availability,
- mask behavior is simplified to selection bounds plus strokes rather than real grayscale channel data.

Those are not just visual bugs. They directly affect how expensive it will be to make rendering correct later.

## Strengths

- The current pipeline is understandable and hackable.
- Renderer scene creation is explicit and could be adapted to a future worker or GPU path.
- Preview downscaling is already a pragmatic performance knob.

## Weaknesses

- Everything important runs on the main thread.
- Render cost grows with both document size and edit history length.
- The pipeline pretends to be tiled without being incremental.

## Risks

- Larger imported images or long painting sessions will expose memory pressure quickly.
- Fixing behavior bugs later may increase cost further unless the raster model changes first.
- Adding more advanced filters or blend modes now would compound latency.

## Recommended Next Steps

1. Replace full-snapshot raster replay for raster layers with real mutable pixel storage.
2. Split committed raster data from procedural preview overlays.
3. Move heavy composite work off the main thread where practical.
4. Make cache invalidation explicit before adding more effects.
5. Remove or relabel tile diagnostics until a real tile engine exists.
