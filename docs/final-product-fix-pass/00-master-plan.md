# Final Product Fix Pass

## Goal

Ship a reliable desktop editing pass that removes remaining cursor, viewport, move, selection, color, text, gradient, startup, and close-flow defects while keeping build, lint, Tauri validation, and packaging green.

## External Reference Baseline

Adobe Photoshop Help was used before implementation to ground target behavior:

- Hand tool: [Use the Hand tool to view a different area of an image](https://helpx.adobe.com/photoshop/using/tool-techniques/hand-tool.html), updated Apr 29, 2024
- Zoom behavior: [View images in Photoshop](https://helpx.adobe.com/photoshop/using/viewing-images.html), [Zoom tool](https://helpx.adobe.com/mena_en/photoshop/using/tool-techniques/zoom-tool.html)
- Move tool: [Use the Move tool to move elements in a document](https://helpx.adobe.com/photoshop/using/tool-techniques/move-tool.html), [Select layers](https://helpx.adobe.com/photoshop/desktop/create-manage-layers/transform-manipulate-layers/select-layers.html)
- Lasso: [Make freehand selections with the Lasso tool](https://helpx.adobe.com/photoshop/using/tool-techniques/lasso-tool.html)
- Magic Wand: [Select areas by color with the Magic Wand tool](https://helpx.adobe.com/photoshop/desktop/make-selections/automatic-color-based-selections/select-areas-by-color-with-the-magic-wand-tool.html), updated Feb 23, 2026
- Gradient: [Create smooth color blending effects with the Gradient tool](https://helpx.adobe.com/photoshop/using/tool-techniques/gradient-tool.html)
- Background removal: [Remove background in your images](https://helpx.adobe.com/photoshop/desktop/repair-retouch/remove-objects-fill-space/remove-background-in-your-images.html), updated Feb 23, 2026

## Execution Order

1. `01-viewport-pan-zoom-coordinate-system.md`
2. `02-move-tool-active-layer-behavior.md`
3. `03-brush-eraser-1px-pen-precision.md`
4. `04-lasso-magic-wand-selection-fixes.md`
5. `05-color-panel-and-color-picking.md`
6. `06-text-placement-and-direct-editing.md`
7. `07-gradient-tool-and-background-removal.md`
8. `08-menu-bar-and-close-save-prompts.md`
9. `09-startup-clean-state-and-demo-content-removal.md`
10. `10-performance-stability-and-build-hardening.md`
11. `11-validation-manual-test-cases.md`

## Cross-Cutting Rules

- Keep one authoritative pointer -> stage -> document coordinate path.
- Prefer active-layer reliability over clever auto-targeting.
- Keep live interaction previews out of expensive recomposition when possible.
- Treat save prompts, document close, and app quit as real product flows.
- Do not remove existing working mechanics to make validation pass.

## Completion Tracking

- [x] Roadmap files created
- [x] Viewport and coordinate fixes completed
- [x] Move tool simplified and hardened
- [x] Brush, eraser, and 1px pencil precision completed
- [x] Lasso and Magic Wand fixes completed
- [x] Color workflow completed
- [x] Text placement/editing completed
- [x] Gradient and background removal completed
- [x] Menu and close/save prompts completed
- [x] Startup clean-state flow verified
- [x] Performance pass completed
- [x] Full validation and packaging completed

## Dependencies

- This file coordinates all files in this folder.
