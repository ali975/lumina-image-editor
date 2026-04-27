# Project Analysis Overview

## What This Project Is

Lumina is a desktop-oriented image editor built with React 19, Zustand, Vite, and a thin Tauri shell. The UX aims at Photoshop-style workflows, but the real implementation is a custom document engine, a Canvas 2D compositor, JSON-based project persistence, and a growing set of raster, vector, text, selection, and adjustment features.

This analysis is based on the current code in `src/`, `src-tauri/`, and `scripts/`, plus a verification pass with `npm run build` and `npm run lint`. Both passed on March 29, 2026.

## Current Shape Of The Codebase

The project is small in file count but dense in responsibility:

- `src/core/engine.ts` is the command engine and the largest hotspot.
- `src/core/viewModel.ts` derives the UI-facing document model and interaction previews.
- `src/core/compositor.ts` performs the actual Canvas 2D compositing and many effect operations.
- `src/store/editorStore.ts` owns a singleton `EditorEngine` and exposes UI actions.
- `src/components/workspace/Canvas.tsx` is the main input router and preview surface.
- `src/native/desktopBridge.ts` and `src-tauri/` provide minimal native capabilities.

There are 46 TypeScript/TSX files in `src/`, but almost 490 KB of source. The largest files are:

- `src/core/engine.ts`
- `src/components/workspace/Canvas.tsx`
- `src/core/compositor.ts`
- `src/components/panels/PropertiesPanel.tsx`
- `src/core/viewModel.ts`
- `src/store/editorStore.ts`

That file-size distribution is a reliable signal that the project has grown faster than its internal boundaries.

## High-Level Runtime Model

The runtime is easiest to understand as four layers:

1. React components dispatch commands through Zustand.
2. Zustand forwards mutations to a long-lived `EditorEngine`.
3. The engine mutates either session state or revision-bearing document snapshots.
4. A view-model layer rebuilds UI-facing documents, including render scenes and interaction previews.

Important consequence: the app has both canonical state and multiple derived mirrors.

- Canonical editor state lives in `EditorCoreState`.
- Each document stores full revision snapshots.
- The UI receives remapped `Document` objects from `src/types/editor.ts`.
- The renderer receives another remapped scene representation.

That layering helped rapid feature growth, but it now causes duplication, render overhead, and correctness drift.

## What Is Already Good

- The app has a coherent editor shell: tabs, tools, panels, canvas, options bar, status bar, and keyboard shortcuts.
- The engine already supports a broad surface area: selection combine modes, quick mask toggle, vector masks, text layers, shape layers, adjustment layers, grouping, floating selections, crop previews, and batch export.
- History is explicit and deterministic at the engine level.
- Browser and native runtimes are handled through one `desktopBridge` contract.
- The rendering stack is custom but readable, which means it is refactorable.

## What Is Not Yet Real

Several features look more complete in the UI than they are in the data model:

- PSD and TIFF import are metadata shell imports, not real pixel or layer import.
- `.psdlite` is a Lumina JSON snapshot, not Photoshop-compatible PSD data.
- The advertised tiled buffer model is descriptive metadata only; there is no real tile-backed raster engine.
- Quick Mask is an overlay generated from selection state, not a true editable temporary channel.
- Layer masks are not full grayscale raster masks; the current model is mostly bounds plus recorded strokes.
- Clipping masks use the clipped layer's rectangle, not the clipped layer's actual alpha silhouette.

## Behavior References Used

Official Adobe Photoshop help is useful as a behavior target where Lumina is intentionally Photoshop-like:

- [Selections, Quick Mask, and alpha channels](https://helpx.adobe.com/photoshop/using/saving-selections-alpha-channel-masks.html/saving-selections-alpha-channel-masks.html)
- [Layer and vector masks](https://helpx.adobe.com/se/photoshop/using/masking-layers.html)
- [Photoshop reference PDF](https://helpx.adobe.com/pdf/photoshop_reference.pdf)

These references matter most for selections, masks, type workflows, crop semantics, and clipping expectations.

## Main Strengths

- Single engine entry point for mutations.
- Explicit document revision model.
- Clear separation between shell/runtime plumbing and editor logic.
- Derivable scene model that could be reused by a better renderer later.
- Enough instrumentation already exists to expose frame timing and pseudo-memory information in the UI.

## Main Weaknesses

- One giant engine file mixes too many domains.
- View state is rebuilt by cloning and remapping large object graphs.
- Rendering, hit testing, selection rasterization, and interaction previews all happen on the main thread.
- The app uses Photoshop-like words for features that are only partial implementations.
- Native file handling is still save-as/open-only and does not preserve a working-file session.

## Reading Guide

- Read `01-architecture.md` first for state ownership and command flow.
- Read `03-rendering-and-performance.md` before large feature work.
- Read `04-layer-selection-and-input-system.md` before touching canvas interactions.
- Read `05-file-format-and-native-shell.md` before attempting PSD, TIFF, or save/open work.
- Read `06-known-bugs-and-product-gaps.md` before prioritizing implementation.

## Recommended Immediate Direction

Do not add more major tool behavior on top of the current foundations until the team first stabilizes:

- document state ownership,
- history representation,
- crop/mask/selection correctness,
- and rendering cost.

Without those repairs, new features will mostly deepen the mismatch between UI promise and engine reality.
