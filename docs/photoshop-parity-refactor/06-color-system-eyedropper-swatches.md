# Color System, Eyedropper, and Swatches Refactor

> Status: Primary implementation pass completed on 2026-03-28.
> Status update: Visible composite sampling and active color workflow were reinforced in the follow-up parity pass on 2026-03-28.

## Problem Statement

Foreground/background color state, color palette UI, and Eyedropper behavior are broken because the current system uses placeholder UI and fake layer-style sampling instead of real composited color sampling.

## Expected Photoshop-Like Behavior

- Foreground and background colors are first-class editor state.
- Eyedropper samples the actual visible composited color under the cursor.
- Sampling options can distinguish current layer versus all visible layers.
- Modifier behavior can set foreground or background as appropriate.
- Color panel, sliders, hex input, and swatches all update the same authoritative color state.

## Current Likely Root Causes In This Codebase

- `src/components/panels/ColorPanel.tsx` is mostly mock UI with nonfunctional inputs.
- `src/components/workspace/Canvas.tsx` eyedropper logic samples layer style fields like `fill`, `stroke`, or `textColor`, not composited pixel color.
- `src/components/layout/Toolbar.tsx` color controls are partly cosmetic.
- `src/core/types.ts` does not clearly distinguish color workflow options from paint tool options.

## Architecture Changes Needed

- Create a color subsystem with one authoritative foreground/background state model.
- Add a composited pixel sampling API in core code.
- Add color conversion utilities for RGB, HSL, hex, and alpha where needed.
- Keep color panel, swatches, toolbar chips, eyedropper, and paint tools in sync through the same store contract.

## State/Data Model Changes

- Add `foregroundColor`, `backgroundColor`, `recentColors`, and `swatches`.
- Add eyedropper option state:
  - sample size
  - sample source
  - target slot foreground/background
- Add color picker UI state separate from stored color values.

## UI/UX Changes

- Make color chips in the toolbar fully interactive.
- Replace fake Color panel controls with real hue/saturation/value or equivalent controls plus numeric fields.
- Show sampled color preview during eyedropper hover if practical.
- Support swap/reset foreground/background behavior.

## Implementation Steps

1. Build a core color module with conversion and normalization helpers.
2. Replace the current fake Color panel with store-backed controls.
3. Add compositor sampling for actual visible pixel color.
4. Implement eyedropper options for sample source and target slot.
5. Connect swatches, toolbar chips, and brush/eraser/mask painting to the same state.
6. Add command handlers for swap colors and reset to default.

## Edge Cases

- sampling transparent pixels
- sampling through masked or clipped content
- sampling over adjustment layers
- sampling on documents with no raster content
- typing invalid hex or out-of-range numeric values

## Acceptance Criteria

- Eyedropper sets the correct foreground/background color based on actual composited pixels.
- Color panel inputs update live and stay synchronized with toolbar chips.
- Brush and Eraser use the selected foreground/background state correctly.
- Broken palette behavior is removed.

## Manual QA Scenarios

- Sample color from a blended stack of visible layers and compare to export output.
- Hold the modifier for background sampling and confirm the background chip updates.
- Enter a hex color manually and confirm the brush paints with that color.
- Swap foreground/background and use both in paint workflows.

## Dependencies On Other Roadmap Files

- Depends on `01-selection-hit-testing-state.md`.
- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `12-performance-stability-render-pipeline.md`.
- Feeds `03-brush-eraser-pixel-engine.md`.
- Feeds `08-blur-retouch-tools-rebuild.md`.
- Covered by `13-validation-manual-test-cases.md`.
