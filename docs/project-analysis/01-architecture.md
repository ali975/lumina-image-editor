# Architecture

## Core Pattern

Lumina uses an imperative editor core wrapped by React.

The main path is:

`React component -> Zustand action -> EditorEngine method -> core state mutation -> view-model remap -> React rerender -> compositor render`

This is not a reducer-first React app. The real editor lives inside `EditorEngine`, and the store is a facade around a singleton engine instance created at module load time in `src/store/editorStore.ts`.

## Module Map

### UI shell

- `src/components/layout/AppShell.tsx`
- `src/components/layout/MenuBar.tsx`
- `src/components/layout/OptionsBar.tsx`
- `src/components/layout/Toolbar.tsx`
- `src/components/layout/StatusBar.tsx`
- `src/components/layout/Workspace.tsx`

These are not purely presentational. `AppShell` handles close interception, dirty-document prompts, keyboard shortcuts, and global events. `MenuBar` acts like a command system expressed as menus. `OptionsBar` and `PropertiesPanel` encode a large amount of product logic.

### Store layer

- `src/store/editorStore.ts`

The store constructs the singleton engine, mirrors view state into Zustand, wraps engine commands, and also owns async behaviors like import, export, background removal, magic wand selection, and floating-selection pixel baking.

The result is convenient, but the store is now both:

- a UI state container,
- and a domain orchestration layer.

### Editor core

- `src/core/engine.ts`
- `src/core/history.ts`
- `src/core/mockDocuments.ts`
- `src/core/types.ts`

`engine.ts` is the actual editor. It contains:

- document creation,
- history commit logic,
- session-state mutation,
- crop,
- selections,
- masks,
- grouping,
- transforms,
- text and path creation,
- and import shell document creation.

It is the single biggest architectural hotspot in the codebase.

### View-model and scene mapping

- `src/core/viewModel.ts`
- `src/core/renderer.ts`
- `src/types/editor.ts`

The UI does not render raw core state. Instead:

- `viewModel.ts` converts `EditorCoreState` into UI-facing `EditorState` and `Document` objects.
- `renderer.ts` converts revision snapshots into `RendererSceneLayer[]` and buffer descriptors.
- `src/types/editor.ts` defines a second type system that overlaps heavily with `src/core/types.ts`.

That duplication is now one of the project's main liabilities.

### Rendering and geometry

- `src/core/compositor.ts`
- `src/core/hitTest.ts`
- `src/core/selection.ts`
- `src/core/snapping.ts`
- `src/core/viewport.ts`
- `src/core/buffer.ts`

These modules handle:

- compositing,
- masks,
- effects,
- hit testing,
- selection rasterization,
- snapping,
- viewport math,
- and pseudo-buffer diagnostics.

### File and shell boundary

- `src/native/desktopBridge.ts`
- `src/core/project.ts`
- `src/core/import.ts`
- `src/core/export.ts`
- `src/core/psd.ts`
- `src/core/tiff.ts`
- `src-tauri/src/main.rs`

The shell is intentionally thin. It is a runtime convenience layer, not a business-logic layer.

## State Ownership

### Canonical core state

`EditorCoreState` in `src/core/types.ts` is the true source of state for:

- active tool,
- colors,
- brush/tool presets,
- panel open state,
- document order,
- and per-document core state.

Each core document contains:

- `view`: transient state like zoom, pan, pending crop, pending path, active edit target, interaction mode, selection combine mode.
- `revisions`: full immutable snapshots.
- `activeRevisionIndex`
- `savedRevisionId`
- `isDirty`

### Revision-bearing document state

Each `DocumentSnapshot` stores:

- canvas size,
- resolution,
- layer tree,
- selection state.

Every committed change creates a new full snapshot via `cloneSnapshot()` and `createRevision()`.

### UI-facing mapped state

`mapCoreStateToView()` and `mapDocumentToView()` rebuild UI-facing documents. This mapping also applies interaction previews:

- move previews,
- resize previews,
- gradient preview,
- shape preview,
- lasso preview,
- crop preview,
- pan preview,
- guides,
- and the render scene.

The UI therefore often displays a synthetic state that has not yet been committed to history.

## Mutation Model

The engine has two mutation paths:

- `mutateState(reason, mutator)`: clone the whole editor state first, then mutate it.
- `mutateSessionState(reason, mutator)`: mutate current state in place for transient session changes.

Committed document changes use `commitDocumentChange()`, which:

1. clones the active document snapshot,
2. applies a mutator,
3. creates a new revision if something changed,
4. updates dirty state,
5. preserves an active-layer invariant.

This design is easy to reason about, but expensive for larger documents because history is snapshot-based rather than operation-based or tile-delta-based.

## Interaction Architecture

Input is split across three layers:

- `Canvas.tsx` owns pointer routing, text overlays, zoom/wheel behavior, brush cursor, path-handle dragging, and render scheduling.
- `EditorEngine` owns semantic interactions such as `beginCanvasInteraction`, `updateCanvasInteraction`, and `endCanvasInteraction`.
- `viewModel.ts` synthesizes live preview geometry and scene changes while an interaction is active.

Example: Move tool behavior touches all of these:

- hit testing in `src/core/hitTest.ts`
- pointer routing in `src/components/workspace/Canvas.tsx`
- preview transforms in `src/core/viewModel.ts`
- final commit logic in `src/core/engine.ts`

That split works, but it makes tools harder to change safely.

## Rendering Architecture

Rendering is not incremental. The current system:

1. builds a render scene from the active revision snapshot,
2. applies preview deltas in `viewModel.ts`,
3. asks `renderDocumentComposite()` in `compositor.ts` for a full composited canvas,
4. draws the result into the preview canvas in `Canvas.tsx`.

There are layer and document caches, but they cache fully rendered canvases by signature, not tile fragments or GPU resources.

## Strengths

- The engine is explicit and traceable.
- Most major editor behaviors have a discoverable implementation.
- The view-model layer makes live previews possible without polluting history.
- The shell boundary is clean.

## Weaknesses

- `engine.ts` is too large to evolve safely.
- Core and view types overlap heavily and drift risk is high.
- Product behavior is spread across UI, store, engine, and view-model code.
- Large file sizes already signal missing domain boundaries.

## Technical Debt

- duplicate type hierarchies in `src/core/types.ts` and `src/types/editor.ts`,
- multiple representations of layers: snapshot nodes, view layers, scene layers,
- global singleton engine created outside React lifecycle,
- derived-state reconstruction after most mutations,
- async workflows embedded in the Zustand facade instead of dedicated services.

## Risks

- Future feature work will continue duplicating logic in both core and mapped types.
- Performance work will stay difficult until state and render boundaries are clarified.
- Bugs in crop, masks, transforms, and hit testing will remain hard to isolate while tool logic is split across files.

## Recommended Refactor Order

1. Split `engine.ts` by domain: documents, layers, selections/masks, interactions, import shells.
2. Collapse duplicated type systems into one canonical document/layer model plus thin UI adapters.
3. Move async raster side effects behind explicit service modules.
4. Separate committed document data from transient preview state more formally.
5. Replace ad hoc scene rebuilding with a renderer-facing adapter that can become incremental later.
