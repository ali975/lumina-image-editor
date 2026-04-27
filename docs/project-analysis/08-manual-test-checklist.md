# Manual Test Checklist

## Purpose

This checklist is for the current codebase, not an imagined future version. It focuses on the real risk areas:

- state correctness,
- rendering stability,
- selection and mask behavior,
- file lifecycle,
- and tool fidelity.

## Test Environment

Run these in both:

- browser runtime
- Tauri runtime

Use at least these asset types:

- small PNG with transparency
- large JPEG photo
- SVG
- sample TIFF
- sample PSD

Also use:

- one document above 4000 x 4000,
- one document with many brush strokes on a raster layer.

## Startup And Document Lifecycle

1. Launch the app with no open documents.
2. Confirm the start screen appears and preset buttons work.
3. Create a blank document and verify:
   - locked white Background layer exists,
   - transparent editable raster layer exists,
   - zoom starts at 100,
   - no dirty indicator is shown immediately.
4. Create multiple documents and switch tabs repeatedly.
5. Close clean documents and confirm the active document changes predictably.
6. Make one document dirty, request close, and verify save/discard/cancel prompt behavior.
7. In Tauri, request app close with dirty documents and verify interception works.

## Save/Open

1. Save a `.lumina` document.
2. Reopen it and verify:
   - layers,
   - selection state,
   - masks,
   - history stack,
   - zoom/pan,
   - active document,
   are restored as expected.
3. Save `.psdlite` and verify it reopens in Lumina.
4. Confirm PNG, JPEG, WebP, AVIF, and SVG export all write successfully.
5. Confirm SVG output is visually correct even though it is raster-backed.
6. Import PSD and TIFF and verify the app clearly shows shell metadata rather than pretending the file was fully opened.

## Layer Panel

1. Add raster, text, shape, and adjustment layers.
2. Duplicate a layer.
3. Toggle visibility and lock on both single and multi-selection.
4. Group and ungroup layers.
5. Drag layers to reorder root positions.
6. Drag layers into and out of groups.
7. Verify clipping-mask toggles and visual result.
8. Verify modifier and range selection in the panel.

## Move And Transform

1. Place two overlapping visible layers.
2. Click the top visible object with a different layer active.
3. Drag with Move tool and confirm which layer actually moves.
4. Multi-select layers and drag.
5. Resize a single layer from every handle.
6. Resize a multi-selection from every handle.
7. Verify snap guides appear and disappear correctly.
8. Move selected pixels if a selection exists and verify floating-selection behavior.
9. Anchor the floating selection and verify the source layer is restored correctly.

## Selection Workflows

1. Make a rectangular marquee selection.
2. Add to selection.
3. Subtract from selection.
4. Intersect selection.
5. Make a lasso selection with a complex shape.
6. Run Select All, Deselect, Invert, Expand, Contract.
7. Toggle Quick Mask and verify the overlay aligns to the selection.
8. Toggle Quick Mask off and confirm selection remains intact.
9. Use Magic Wand on:
   - opaque object edge,
   - flat background,
   - transparent region,
   - noisy image area.
10. Verify the selection contour visually matches expected bounds.

## Mask Workflows

1. Create a selection and convert it to a mask.
2. Paint on the mask with Brush and Eraser while mask target is active.
3. Adjust density and feather in Properties.
4. Convert the mask back to a selection.
5. Compare the recovered selection to the visible mask result.
6. Add a vector mask with Pen tool in mask mode.
7. Move layer and mask when linked.
8. Verify behavior when the mask is unlinked, if visible.

## Paint And Retouch

1. Paint multiple brush strokes of different sizes and hardness values.
2. Paint with Pencil and confirm 1 px behavior.
3. Erase in layer mode.
4. Paint and erase in mask mode.
5. Use Clone with Alt-set source.
6. Use Healing, Blur, Dodge, and History Brush on a photo.
7. Undo and redo long paint sessions.
8. Watch frame time and memory stats during sustained painting.

## Text And Shape

1. Create point text.
2. Create box-text mode text.
3. Edit existing text by click and by double-click.
4. Change font family, size, alignment, color, tracking, leading.
5. Confirm textarea overlay placement matches the rendered layer closely enough.
6. Create rectangle, ellipse, line, and path shapes.
7. Edit path points and handles on both shape path and vector mask.
8. Verify shape boolean-mode changes are reflected visually.

## Crop

1. Drag a crop box manually and commit.
2. Cancel a crop preview.
3. Use Crop To Selection.
4. After crop, verify:
   - canvas size changed,
   - visible content matches expectations,
   - off-canvas content does not leak into later exports,
   - masks and text remain aligned.

This is one of the most important regression areas because the current implementation is likely incorrect for real content cropping.

## Performance And Stability

1. Open a large image and pan/zoom repeatedly.
2. Paint many strokes on one raster layer.
3. Stack multiple effects and masks.
4. Add several adjustment layers.
5. Watch status bar stats for frame time, tiles, and estimated memory.
6. Verify the UI remains responsive while rendering catches up.
7. Confirm build output remains successful after changes.
8. Confirm lint remains clean after changes.

## Regression Smoke Test

Before merging any major change, always rerun:

1. create document,
2. paint,
3. select,
4. quick mask,
5. make mask,
6. move layer,
7. crop,
8. save/open `.lumina`,
9. export PNG,
10. close dirty document.

If any of those fail, the change likely broke one of the editor's core contracts.
