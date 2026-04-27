# Crop Must Become Content-Correct

## Why this issue made the top 5

Crop is a trust feature. If crop is wrong, export correctness, layer correctness, and user confidence all collapse.

## Current state in this project

Current crop changes canvas size and repositions layers, but does not reliably crop raster payloads into the new bounds. This was correctly identified in the existing project-analysis docs and remains the biggest editor-trust problem.

## Mature editor benchmark

- Photoshop treats crop as a real document-boundary operation tied to visible content and export correctness.
- GIMP and Krita also treat crop as a content-level document operation, not just a viewport-like transform rewrite.

## Why this matters

- Prevents off-canvas content from leaking conceptually
- Makes later export behavior trustworthy
- Reduces mismatch between preview and committed document state

## Root problem category

Core document correctness

## Recommended implementation direction

- Move crop commit away from transform-only behavior
- Prepare real raster crops for raster layers
- Translate remaining layer geometry into the new document space
- Remove layers that end up fully outside the cropped document when appropriate

## Likely affected systems/files

- `src/store/editorStore.ts`
- `src/core/engine.ts`
- `src/core/compositor.ts`
- `src/core/rasterMove.ts`

## Risks and dependencies

- Raster crop prep is asynchronous because raster layers may need canvas rendering first
- Must preserve existing crop preview UX
- Must keep history coherent

## Success criteria

- Crop commit no longer only rebases transforms
- Raster layers inside the crop are actually cropped into new image data
- Fully outside raster layers no longer survive as phantom content
- Build, lint, and packaging remain green

