# Tools And Workflows

## How Tooling Is Organized

Tool behavior is spread across four main places:

- `src/components/layout/Toolbar.tsx` defines the tool list and activation UI.
- `src/components/layout/OptionsBar.tsx` exposes tool-specific controls.
- `src/components/workspace/Canvas.tsx` routes pointer, wheel, text, and path interactions.
- `src/core/engine.ts` commits tool results into document history or session state.

That means every non-trivial tool already has both UI and engine logic, but the implementation style is not consistent across tool families.

## Current Tool Inventory

Lumina currently exposes:

- Move
- Marquee
- Lasso
- Magic Wand
- Crop
- Eyedropper
- Healing
- Brush
- Pencil
- Clone
- History Brush
- Eraser
- Gradient
- Blur
- Dodge
- Pen
- Text
- Rectangle
- Hand
- Zoom

The UI vocabulary is close to Photoshop. The underlying behavior is mixed: some tools are functional enough to use, others are simplified approximations.

## Move Workflow

Move starts in `Canvas.tsx`, then `EditorEngine.beginCanvasInteraction()` creates a `moveLayer` interaction, and `endCanvasInteraction()` commits a `Move Layer` history entry.

Current behavior:

- the move tool prefers the current active layer if it is movable,
- only if the active layer is unusable does it fall back to the clicked target,
- multi-layer move works if the interaction layer is already inside the selected set,
- snap guides are previewed through `src/core/viewModel.ts` and resolved through `src/core/snapping.ts`.

This is one of the clearest Photoshop-parity mismatches in the app. It behaves more like "always move active layer content" than "move what I clicked," unless a future auto-select toggle is introduced.

## Selection Workflows

### Marquee and lasso

Marquee and lasso create `SelectionRegion` objects and combine them using a persistent selection combine mode:

- replace
- add
- subtract
- intersect

Selection regions are rasterized to a temporary mask in `src/core/selection.ts` so the app can compute final bounds and contours.

### Magic Wand

Magic Wand renders the current flattened composite and flood-fills from the clicked pixel in `src/core/magicWand.ts`.

What it supports:

- tolerance
- connected-region selection
- polygon conversion when contour tracing succeeds

What it does not expose yet:

- contiguous toggle
- sample-all-layers toggle
- anti-alias toggle
- transparent-target workflow

The official Photoshop reference describes a more configurable Magic Wand workflow than the current implementation. See the [Photoshop reference PDF](https://helpx.adobe.com/pdf/photoshop_reference.pdf).

### Quick Mask

Lumina supports a Quick Mask toggle and uses the same `Q` shortcut as Photoshop. The current implementation does not create a real temporary editable channel. Instead:

- selection state remains the source of truth,
- `Canvas.tsx` rasterizes the selection into an overlay image,
- painting tools do not switch into a dedicated quick-mask channel model.

Photoshop's documented Quick Mask is a temporary editable mask overlay that converts back into a selection when exited:

- [Adobe Quick Mask and alpha channel help](https://helpx.adobe.com/photoshop/using/saving-selections-alpha-channel-masks.html/saving-selections-alpha-channel-masks.html)

Lumina currently matches the shortcut and the overlay idea, but not the underlying editable-mask behavior.

## Paint And Retouch Workflows

Brush, Pencil, Eraser, Clone, Healing, Blur, Dodge, and History Brush all follow the same broad pattern:

- start an interaction stroke,
- accumulate points on pointer move,
- commit a recorded stroke object on pointer up.

Brush-family tools record procedural stroke data into the layer or mask.
Retouch-family tools record retouch strokes that are replayed during compositing.

Notable behaviors:

- `Pencil` is forced to 1 px hard-edged painting.
- paint tools can target either layer pixels or a mask,
- `Clone` and `History Brush` use Alt-click to set a source point,
- retouch strokes are not baked immediately into stable pixel buffers.

This is a useful prototype pattern, but it means render cost grows with edit history length and tool fidelity is below a true raster pipeline.

## Text Workflow

Text is relatively usable but simplified.

What exists:

- click to create a text layer,
- click or double-click an existing text layer to edit,
- point vs box mode preset,
- font family, size, align, color, tracking, leading.

How it works:

- the engine creates a text layer with an estimated transform,
- `Canvas.tsx` overlays a `<textarea>` directly over the stage while editing,
- committing writes text back into the engine.

Compared with Photoshop:

- there is no drag-to-create paragraph box,
- no text on path,
- no advanced character or paragraph controls,
- and the editing overlay is only loosely WYSIWYG.

Photoshop treats point type and paragraph type as separate first-class workflows. Lumina has the terminology, but not the full behavior.

## Shape And Pen Workflows

Rectangle tool creates shape layers by drag.
Pen tool creates pending path points one click at a time and commits on Enter or double-click.

Current pen behavior:

- handle placement is heuristic,
- committing while editing a mask creates a vector mask,
- otherwise it creates a path-based shape layer.

This is a practical path editor, but not a Photoshop-grade Pen tool:

- no separate path selection tools,
- no add/delete anchor modes,
- no convert-point workflow,
- no path panel or reusable work-path concept.

## Crop, Hand, Zoom, Eyedropper

These are among the simpler workflows:

- `Crop` creates a pending crop bounds preview and commits on Enter or the options bar.
- `Hand` pans using screen-space pointer deltas.
- `Zoom` zooms at cursor position and is also driven by wheel plus modifier handling.
- `Eyedropper` samples the already rendered preview canvas.

The main issue is not whether these tools exist. It is whether they preserve document correctness. Crop is currently one of the biggest correctness risks because commit does not truly crop raster payloads.

## Menu And Batch Workflows

`MenuBar.tsx` exposes most of the command surface:

- new/open/import
- save and export
- selection commands
- layer commands
- mask commands
- panel toggles
- action recording
- batch export

Two important realities:

- the action recorder only stores command reason strings, not replayable structured actions,
- batch export is just a serial loop over open documents in `src/core/batch.ts`.

These are useful scaffolds, not production-grade automation features.

## Strengths

- Tool surface area is broad enough to exercise real workflows.
- Options bar and properties panel make features discoverable.
- Many workflows are complete enough to validate architecture direction.

## Weaknesses

- Tool logic is spread across too many files.
- Tool labels over-promise compared with actual capability.
- Several workflows depend on flattened composites or procedural replay rather than true editable image data.

## Risks

- New tool additions will keep amplifying inconsistency unless a shared interaction model is introduced.
- Photoshop-parity expectations will generate user-visible defects faster than the current architecture can absorb.

## Recommended Next Steps

1. Define a formal tool state machine shared by `Canvas`, the engine, and the options UI.
2. Separate true raster-edit tools from vector/selection tools in the engine.
3. Rework move, crop, quick mask, and magic wand first because they affect nearly every editing session.
4. Delay adding more Photoshop-branded tool surface until core workflows are behaviorally correct.
