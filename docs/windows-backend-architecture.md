# Windows Editor Architecture

## Why this architecture

The current app already has a React/Vite frontend shell. For a Photoshop-class product on Windows, the safest path is:

1. Keep the UI shell in React for fast iteration.
2. Move editor logic into a dedicated domain engine.
3. Later attach that engine to a native desktop container and a real renderer.

This mirrors the strengths seen in established editors:

- GIMP's long-term direction relies on GEGL for graph-based image processing and babl for color work, which reinforces the need for a dedicated image pipeline instead of UI-driven state.
- Krita emphasizes canvas acceleration and responsiveness, which supports keeping rendering concerns separate from the panel/layout layer.
- Tauri is a strong Windows shell candidate later because it pairs web UI with a native Rust side, which fits a hybrid architecture once native tooling is available in this environment.

## What is implemented now

The repository now has a backend foundation inside `src/core/`:

- `types.ts`: editor-domain data model
- `history.ts`: revision helpers
- `mockDocuments.ts`: seeded documents and panel state
- `engine.ts`: command-oriented editor engine
- `viewModel.ts`: adapter from domain state to frontend state

This architecture deliberately separates:

- document content history
- transient document view state such as zoom and active layer
- UI state such as active tool and panel visibility

That split is important because Photoshop-style history should not be polluted by every zoom or panel action.

## Next native step

When Rust/Tauri tooling is installed, the next step should be:

1. Keep React as the shell.
2. Move the command engine contract to Rust.
3. Introduce a renderer bridge for WebGPU/Skia/WGPU-native output.
4. Add file I/O for PSD-like layered documents and export pipelines.

## Feature roadmap for backend

Phase 1:

- document model
- layer stack
- command history
- visibility/lock/reorder/add/delete
- selection state
- renderer scene contract
- renderer bridge contract
- live tool sessions for move/select/pan
- tiled buffer descriptors for future raster allocation

Phase 2:

- selection model
- masks
- adjustment layers
- transform operations
- text engine contracts

Phase 3:

- tiled raster buffers
- smart objects
- non-destructive filters
- brush engine
- scratch disk strategy

Phase 4:

- PSD/PSB import-export
- ICC color management
- plugin API
- GPU-backed renderer
