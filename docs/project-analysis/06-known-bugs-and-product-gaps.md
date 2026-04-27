# Known Bugs And Product Gaps

## How To Read This List

These are the highest-signal defects and capability gaps visible in the current codebase. Some are correctness bugs, some are product gaps, and some are architectural lies where the UI suggests a capability that the engine does not really have.

## Critical Issues

### 1. Crop is mostly a transform operation, not a real pixel crop

`applyCropToSnapshot()` updates canvas dimensions and layer transforms, but it does not crop raster payloads, embedded image data, masks, or procedural content into the new document bounds.

Why this matters:

- off-canvas content can still exist logically,
- crop is not behaviorally trustworthy,
- future save/export correctness becomes ambiguous.

### 2. Move tool targets the active layer before the clicked layer

`beginCanvasInteraction()` for `move` prefers the current active layer if it is movable, even when the pointer hits another visible layer.

Why this matters:

- object targeting feels wrong,
- multi-layer workflows become surprising,
- hit testing appears broken even when it is not.

### 3. Layer masks are not true grayscale masks

The current layer mask model is mainly:

- seeded rectangular bounds,
- density/feather,
- recorded paint/erase strokes.

Why this matters:

- mask fidelity is limited,
- selecting from a mask collapses rich mask content back into coarse bounds,
- Photoshop-style mask editing expectations are not met.

Adobe explicitly describes layer masks as editable grayscale bitmap masks and vector masks as path-based masks:

- [Adobe layer and vector masks help](https://helpx.adobe.com/se/photoshop/using/masking-layers.html)

### 4. Quick Mask is a display overlay, not a real editable temporary mask channel

The app toggles a quick-mask overlay, but the underlying model remains normal selection state.

Why this matters:

- painting does not enter a true temporary mask-editing workflow,
- users familiar with Photoshop will assume more capability than exists,
- future channel-based selection features have no real foundation yet.

Adobe's documented behavior is stronger:

- [Adobe Quick Mask / alpha channel help](https://helpx.adobe.com/photoshop/using/saving-selections-alpha-channel-masks.html/saving-selections-alpha-channel-masks.html)

### 5. Clipping masks use rectangular bounds rather than true base-layer coverage

`applyClippingMask()` clips using the clip target transform rectangle, not the target layer's rendered alpha, mask, or vector mask result.

Why this matters:

- clipped artwork leaks into transparent areas conceptually,
- Photoshop-style clipping stack expectations are broken,
- future compositing correctness is compromised.

## Major Product Gaps

### PSD and TIFF are header inspectors, not real imports

Import commands create metadata shell documents titled `Imported PSD Shell` and `Imported TIFF Shell`.

Impact:

- no real content import,
- no layer import,
- no format round-trip story.

### `.psdlite` is internal JSON, not a Photoshop-adjacent format

The naming suggests compatibility that does not exist.

Impact:

- contributor confusion,
- user confusion,
- roadmap ambiguity.

### Action recording is not replayable automation

The action recorder only stores command reason strings. There is no command payload capture or replay engine.

Impact:

- the UI implies automation depth that is not there,
- future batching/macros would need a new architecture.

### Batch export is serial and minimal

`runBatchDocuments()` is just a loop over open documents.

Impact:

- no saved batch jobs,
- no destination management,
- no transform/export recipes,
- no non-interactive batch processing.

### SVG export is flattened raster output

The SVG exporter embeds a rasterized composite image inside SVG markup rather than exporting editable vectors.

Impact:

- vector shapes and text are lost as editable structures,
- the label "Export SVG" can overstate fidelity.

## Fidelity Gaps Relative To Photoshop-Style Expectations

### Magic Wand is heavily simplified

Current implementation:

- works on flattened composite,
- uses tolerance,
- flood-fills connected region,
- can trace polygon outline.

Missing or simplified:

- contiguous control,
- sample-all-layers control,
- anti-alias,
- transparent-target workflow,
- channel-aware sampling.

### Text editing is simplified

Current text workflow is serviceable but not professional:

- textarea overlay editing,
- small font list,
- no advanced typography,
- no text on path,
- no paragraph-box drag workflow.

### Retouch tools are procedural approximations

Clone/healing/blur/dodge/history brush are stored as stroke recipes and replayed in the compositor.

Impact:

- fidelity is limited,
- render cost grows with history,
- tool feel is not equivalent to raster-native implementations.

### Buffer metrics imply an engine that does not exist

The UI shows tile counts, dirty tile counts, and large document mode, but there is no actual tile-backed raster engine.

Impact:

- diagnostics are useful internally,
- but they can mislead future contributors about current architecture maturity.

## Architectural Defects Driving These Bugs

- `engine.ts` is too large and mixes too many concerns.
- core state and UI state are duplicated.
- rendering and hit testing are tightly coupled.
- document correctness depends on data URLs and canvas re-renders more often than on canonical raster data.

## Best Candidates For First Fixes

1. Real crop correctness.
2. Move-tool targeting and selection behavior.
3. Real bitmap mask model plus proper Quick Mask.
4. True clipping mask coverage using rendered alpha.
5. Honest file-format positioning and document save lifecycle.
