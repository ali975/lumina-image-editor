# Executive Summary

## Project overview

Lumina is already beyond a UI-only demo. It has a real editor engine, revision history, a custom Canvas 2D compositor, a layered document model, a Tauri desktop shell, and enough tools to exercise real editing flows.

It is not yet a serious Photoshop-class editor.

The main reason is not lack of tool count. The main reason is that several core trust layers are still partial:

- crop correctness
- mask and selection fidelity
- clipping fidelity
- text placement workflow depth
- desktop command and navigation consistency

These documents define the top 5 issues selected for this implementation pass. They are both:

- planning docs
- and direct implementation reference for the code changes in the same execution pass

## Current maturity judgment

Current maturity: promising editor with real foundation, but still too fragile in several core workflows to be called professionally trustworthy.

The app already feels like an editor.
It does not yet behave like a mature editor often enough.

## Ranked top 5

1. Crop correctness is still too shallow for a trusted editor.
2. Mask and selection round-trips still lose too much fidelity.
3. Clipping masks still use rectangular bounds instead of visible alpha coverage.
4. Text tool still lacks a real point-text vs box-text placement workflow.
5. Desktop shortcuts and temporary navigation behavior still lag behind the advertised Photoshop-like UX.

## Why these 5 were chosen

These five were selected because they have the highest combined impact on:

- editing trust
- user workflow reliability
- professional credibility
- architectural seriousness
- comparison against Photoshop/GIMP/Krita expectations

Several other issues remain important, especially file lifecycle semantics and long-term raster/performance architecture. They were not ignored. They were deprioritized for this execution pass because the five issues here can be improved meaningfully right now without destabilizing the entire app.

## Main bottleneck classification

- Correctness bottlenecks:
  - crop
  - selection from mask
  - clipping
- Workflow bottlenecks:
  - text placement
  - shortcut/navigation consistency
- Architecture bottlenecks:
  - mask behavior spread across engine, hit-test, compositor, and canvas preview

## Benchmark references used

- Adobe Photoshop Help:
  - https://helpx.adobe.com/photoshop/desktop/create-manage-layers/transform-manipulate-layers/select-layers.html
  - https://helpx.adobe.com/se/photoshop/desktop/create-masks/layer-masks/add-layer-masks.html
  - https://helpx.adobe.com/photoshop/desktop/create-manage-layers/color-adjustment-fill-layers/use-layer-masks-to-target-adjustment-or-fill-layers.html
  - https://helpx.adobe.com/photoshop/using/viewing-images.html
  - https://helpx.adobe.com/photoshop/using/tool-techniques/hand-tool.html
- GIMP official manual:
  - https://docs.gimp.org/3.0/en/gimp-tool-move.html
  - https://docs.gimp.org/3.0/en/gimp-channel-dialog.html
  - https://docs.gimp.org/3.0/en/gimp-tool-text.html
- Krita official manual:
  - https://docs.krita.org/en/reference_manual/tools/transform.html
  - https://docs.krita.org/sl/reference_manual/tools/text.html

