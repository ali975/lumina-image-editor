# Layer, Selection, And Input System

## Layer Model

The project uses a tree-based layer model in `src/core/types.ts` with these core kinds:

- raster
- text
- shape
- group
- adjustment
- smartObject

Each non-group layer has a transform, visibility, lock, opacity, blend mode, and optional masks/effects. Groups keep `childIds`, and root ordering is stored explicitly.

The view-facing `Layer` type in `src/types/editor.ts` duplicates much of this structure and adds UI-oriented fields like `type`, `depth`, `previewColor`, and panel-ready child data.

## Layer Tree Behavior

Key layer operations in `src/core/engine.ts` include:

- add layer
- duplicate layer
- reorder root layers
- move layer inside tree
- group / ungroup
- visibility / lock
- clipping flag updates

`moveLayerInTree()` already guards against nesting a group inside its own descendant, which is a solid invariant.

The architectural concern is not missing operations. It is that layer order is represented differently in different places:

- snapshot root order,
- flattened view layer list,
- render scene layer order.

That is manageable today, but it increases the chance of ordering bugs.

## Selection Model

Selections live inside the document snapshot, not as a UI-only layer.

The model supports:

- `mode: none | bounds | polygon`
- bounding box
- polygon points
- region list
- feather
- inverted flag

The strongest part of the design is the `regions` list. Selection operations are represented as additive, subtractive, or intersecting regions, then rasterized to a mask canvas to compute final bounds.

This is more capable than a naive rectangle-only selection model.

## Where Selection Logic Lives

- `src/core/selection.ts` handles selection region creation, rasterization, bounds extraction, polygon tracing, contour path extraction, and translation.
- `src/core/engine.ts` decides when tool interactions create or mutate selections.
- `src/core/viewModel.ts` creates selection previews during marquee and lasso interactions.
- `src/components/workspace/Canvas.tsx` renders contours and quick-mask overlays.

The selection system is already one of the richer parts of the app, but it is still simplified relative to Photoshop.

## Quick Mask And Mask Editing

Current implementation:

- `Q` toggles `quickMaskEnabled`,
- `Canvas.tsx` rasterizes the existing selection into an overlay image,
- paint tools can target `layer` or `mask`, but not a dedicated Quick Mask channel.

Photoshop's documented Quick Mask is stronger:

- the selection becomes a temporary editable mask,
- painting and filters operate on that mask,
- exiting Quick Mask converts it back into a selection.

Adobe reference:

- [Quick Mask and alpha channels](https://helpx.adobe.com/photoshop/using/saving-selections-alpha-channel-masks.html/saving-selections-alpha-channel-masks.html)

Lumina currently matches the shortcut and overlay idea, but not the underlying editable-channel behavior.

## Layer Mask Model

Layer masks are stored as:

- enabled/linked/density/feather,
- optional `selectionBounds`,
- recorded mask strokes.

This is not a full grayscale bitmap mask model. It behaves more like:

- a rectangular seeded mask area,
- plus brush-recorded additions or removals.

Adobe explicitly documents layer masks as grayscale bitmap masks and vector masks as path-based masks:

- [Layer and vector masks](https://helpx.adobe.com/se/photoshop/using/masking-layers.html)

Lumina only partially matches that model.

## Floating Selection Model

Floating selection is one of the more ambitious systems in the app:

- selected pixels are extracted from a raster layer using the current selection mask,
- the source layer is rewritten with the selected area removed,
- a floating raster layer is created with source linkage metadata,
- later the floating selection can be anchored back into the source.

This is implemented through:

- `src/core/rasterMove.ts`,
- async orchestration in `src/store/editorStore.ts`,
- engine methods such as `promoteMovedSelectionToFloatingLayer()` and `anchorFloatingSelection()`.

It is clever, but it also means pixel moves depend on composite rendering and data URL rewrites, not stable in-memory pixel buffers.

## Input Routing

`src/components/workspace/Canvas.tsx` is the most important UI interaction file. It owns:

- pointer down/move/up,
- wheel zoom and pan,
- text editor overlay,
- path point dragging,
- resize-handle dragging,
- hover cursor previews,
- render scheduling and preview canvas updates.

The engine owns the semantic interaction modes:

- idle
- moveLayer
- resizeLayer
- marquee
- lasso
- layerMarquee
- moveSelection
- crop
- pan
- paint
- retouch
- gradient
- drawShape

This split is workable, but every new tool currently requires coordinated changes across both files plus the view-model layer.

## Important Behavioral Mismatches

### Move targeting

The move tool prefers the active movable layer over the clicked layer. This is visible in `beginCanvasInteraction()` and is one of the largest UX mismatches in the app.

### Crop correctness

Crop preview is clean, but crop commit only changes canvas size and layer transforms. It does not truly crop raster payloads.

### Mask fidelity

Selecting from a mask collapses the mask back to rectangular bounds and feather. It does not round-trip grayscale detail.

### Clipping fidelity

Clipping masks are bounded by the clip target rectangle, not the clip target's real visible pixels.

### Magic Wand fidelity

Magic Wand operates on the flattened composite rather than a configurable layer-sampling model.

## Strengths

- Layer tree operations already exist and are explicit.
- Selection combine modes are better than a simplistic rectangle-only editor.
- Floating selection support shows real ambition.
- Resize handles and snap guides are already integrated into live preview.

## Weaknesses

- Input and selection logic are spread across too many files.
- The selection model is richer than the mask model, so selection-to-mask and mask-to-selection lose fidelity.
- `Canvas.tsx` is large enough to become a second engine.

## Risks

- Small pointer-behavior changes can break unrelated tools.
- More Photoshop-parity work on top of the current selection/mask architecture will multiply edge cases.
- Correctness bugs here directly affect trust in every editing operation.

## Recommended Next Steps

1. Make move targeting explicit and configurable.
2. Introduce a real bitmap mask representation.
3. Give Quick Mask its own temporary editable mask state.
4. Unify selection, layer mask, and floating-selection logic around one shared mask-raster abstraction.
5. Split `Canvas.tsx` interaction routing by tool family before further expansion.
