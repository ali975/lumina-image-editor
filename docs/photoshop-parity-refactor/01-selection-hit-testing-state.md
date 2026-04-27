# Selection, Hit-Testing, and Target State Refactor

> Status: Primary implementation pass completed on 2026-03-28.
> Status update: Shape-aware selection regions, alpha-aware raster hit testing, and non-rectangular selection combine logic were pushed further on 2026-03-28.
> Status update: Marching-ants style contour extraction for arbitrary selection regions was added on 2026-03-28.
> Status update: Contour extraction stability was pushed further on 2026-03-28 by merging adjacent edge segments for a less fragmented selection border.

## Problem Statement

Selection is unreliable because the editor currently treats most targeting as axis-aligned layer rectangles. This makes layers difficult to select, causes unexpected misses, and breaks tool context decisions for Move, Eyedropper, Pen, and selection tools.

## Expected Photoshop-Like Behavior

- Clicking visible content should target the expected layer or object based on current tool options.
- Selection boundaries and layer selection should be distinct but coordinated concepts.
- Hidden, locked, masked, clipped, and transparent regions should affect hit-testing appropriately.
- Hit-testing should be stable across zoom levels and while the canvas is panned or transformed.

## Current Likely Root Causes In This Codebase

- `src/components/workspace/Canvas.tsx` uses `getHitLayer` with rectangle-only bounds checks against `layer.transform`.
- Hit-testing ignores alpha, masks, clipping, vector geometry, adjustment-only layers, and group compositing.
- `src/core/types.ts` limits `SelectionState` to `mode: 'none' | 'bounds'`.
- `src/core/engine.ts` resolves canvas targets before a proper document-space targeting pass.
- `src/core/viewModel.ts` maps preview layers from rebuilt scene data instead of a persistent target graph.

## Architecture Changes Needed

- Introduce a `HitTestService` in core code that resolves targets in document space.
- Split target resolution into:
  - layer hit-testing
  - path/vector hit-testing
  - pixel hit-testing
  - selection-boundary hit-testing
  - transform-handle hit-testing
- Add a composited pick buffer or document-space sampling path for reliable visible-content targeting.
- Separate layer selection, object selection, and pixel selection into explicit target modes.

## State/Data Model Changes

- Replace rectangle-only selection state with:
  - `selectionGeometry`: rect, ellipse, polygon, path, raster channel
  - `selectionMask`: optional rasterized mask or tile-backed mask
  - `selectionCombineMode`: replace, add, subtract, intersect
- Add `activeTargetKind`:
  - layer
  - layerContent
  - selectionBoundary
  - path
  - pathPoint
  - transformHandle
- Add tool-level targeting options:
  - auto-select layer
  - sample visible layers
  - sample current layer only

## UI/UX Changes

- Show clear active layer, selected layers, and active edit target indicators.
- Show hover affordances only when the tool supports hover targeting.
- Distinguish selected pixels/selection boundary from selected layer rows.
- Make auto-select and layer-targeting options visible in the Options Bar for the Move tool.

## Implementation Steps

1. Add core hit-test interfaces and remove rectangle hit-testing logic from `Canvas.tsx`.
2. Implement document-space coordinate normalization that is independent of DOM transform assumptions.
3. Add pixel-aware pick logic using composited preview or per-layer alpha checks.
4. Add target precedence rules:
   - transform handles
   - active path points/handles
   - selection boundary
   - visible content
   - fallback layer bounds
5. Expand selection state to support non-rectangular geometry and raster masks.
6. Update the store/view-model layer so canvas targeting comes from engine services.
7. Add unit coverage for hidden, masked, clipped, and transparent hit-testing.

## Edge Cases

- clicking empty transparent pixels inside a large layer bounds box
- clicking clipped content whose base layer is smaller than the clipped child
- groups with collapsed children
- tiny 1 px strokes or thin paths at low zoom
- masked content visible only through a small feathered region
- adjustment layers that should not be targetable as paint surfaces

## Acceptance Criteria

- Clicking visible content reliably selects the expected layer or path target.
- Transparent areas no longer count as valid hits for pixel-content tools.
- Selection state supports lasso/path/raster expansion beyond rectangles.
- Canvas tools do not need to implement their own private hit-testing rules.

## Manual QA Scenarios

- Click visible pixels on overlapping partially transparent layers at 25%, 100%, and 800% zoom.
- Click masked content inside and outside the visible mask area.
- Click clipped layers where child bounds exceed parent visible pixels.
- Toggle Move tool auto-select and confirm targeting changes predictably.

## Dependencies On Other Roadmap Files

- Depends on `02-tool-architecture-input-routing.md`.
- Feeds `04-move-transform-layer-targeting.md`.
- Feeds `05-lasso-marquee-selection-parity.md`.
- Feeds `06-color-system-eyedropper-swatches.md`.
- Feeds `07-pen-path-vector-mask-redesign.md`.
- Feeds `09-zoom-pan-canvas-navigation.md`.
- Feeds `10-layer-panel-active-layer-ux.md`.
- Feeds `12-performance-stability-render-pipeline.md`.

## Status Update

- Implemented: selection state now carries region geometry and tool logic no longer relies on bounds-only selection checks.
- Implemented: contour extraction now traces longer chained segments for more stable marching-ants feedback on combined regions.
- Implemented: picking consults compositor-backed alpha before geometry fallback for more reliable visible-content targeting.
