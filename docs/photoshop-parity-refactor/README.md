# Photoshop Parity Refactor Roadmap

This folder contains implementation-ready specs for a root-cause-based Photoshop-parity refactor of the desktop editor.

## Files

- `00-master-plan.md`
- `01-selection-hit-testing-state.md`
- `02-tool-architecture-input-routing.md`
- `03-brush-eraser-pixel-engine.md`
- `04-move-transform-layer-targeting.md`
- `05-lasso-marquee-selection-parity.md`
- `06-color-system-eyedropper-swatches.md`
- `07-pen-path-vector-mask-redesign.md`
- `08-blur-retouch-tools-rebuild.md`
- `09-zoom-pan-canvas-navigation.md`
- `10-layer-panel-active-layer-ux.md`
- `11-menu-bar-command-system.md`
- `12-performance-stability-render-pipeline.md`
- `13-validation-manual-test-cases.md`

## Usage

- Start with `00-master-plan.md`.
- Implement `01`, `02`, and `12` before attempting Photoshop-parity fixes for individual tools.
- Use `13-validation-manual-test-cases.md` as the execution-pass validation gate.
