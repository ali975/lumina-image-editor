# Priority Roadmap

## Roadmap Principle

The next implementation phase should not prioritize adding more Photoshop-named features. It should prioritize making the existing ones trustworthy.

The most effective order is:

1. repair foundations,
2. repair correctness,
3. then deepen capability.

## Phase 1: Stabilize State Ownership

### Goals

- make canonical document state easier to reason about,
- reduce duplication between core types and UI types,
- shrink the blast radius of future changes.

### Work

- split `src/core/engine.ts` into domain modules,
- define one canonical layer/document model,
- formalize transient interaction state separately from committed revision state,
- reduce store orchestration logic that belongs in dedicated services.

### Exit Criteria

- no single file owns most of the editor,
- move/selection/mask logic can be changed without editing half the app,
- future AI work has clear domain entry points.

## Phase 2: Fix Document Correctness

### Goals

- make crop, masks, selection round-trips, and clipping behavior correct enough to trust.

### Work

- replace transform-only crop with true content crop behavior,
- implement bitmap-backed layer masks,
- implement real Quick Mask temp-mask state,
- preserve mask fidelity when creating selection from mask,
- clip layers by actual rendered base coverage rather than rectangular bounds.

### Exit Criteria

- crop removes or preserves content in a deliberate and testable way,
- mask edits survive selection conversions,
- clipping behaves like users expect from a layered editor.

## Phase 3: Rebuild Raster Storage

### Goals

- stop replaying the entire edit history as the primary raster representation.

### Work

- introduce true raster layer pixel storage,
- decide between full-layer bitmap backing and actual tile-backed storage,
- keep procedural overlays only for live interaction where helpful,
- define invalidation boundaries.

### Exit Criteria

- painting and retouch no longer require full procedural replay for normal rendering,
- "buffer" diagnostics correspond to real engine data,
- history storage can evolve away from full-document snapshots.

## Phase 4: Rework Rendering And Performance

### Goals

- make the compositor scale to larger files and longer sessions.

### Work

- move expensive composite work off the main thread where practical,
- add partial invalidation,
- re-evaluate cache strategy,
- remove repeated clone-heavy canvas flows,
- profile hit testing and selection rasterization.

### Exit Criteria

- frame time under active editing is stable,
- memory growth is predictable,
- large-document behavior is based on real engine constraints instead of heuristics.

## Phase 5: Repair Core Tool Parity

### Goals

- make existing tools believable before introducing new ones.

### Work

- fix move-tool targeting,
- improve marquee/lasso/magic-wand option handling,
- improve text creation and editing model,
- strengthen pen/path editing,
- revisit retouch tools after raster storage changes.

### Exit Criteria

- move, selection, crop, text, pen, and mask workflows are coherent,
- options bar settings correspond to real behavior,
- Photoshop-inspired terminology no longer overstates capability.

## Phase 6: Upgrade File And Native Workflows

### Goals

- make desktop document lifecycle feel native and predictable.

### Work

- add current-path tracking,
- support Save vs Save As,
- recent files and reopen flows,
- autosave/recovery,
- clarify or rename internal interchange formats,
- decide whether PSD/TIFF support is inspection-only or a compatibility roadmap.

### Exit Criteria

- the app can truly own and persist a working document,
- file prompts are tied to known file sessions,
- format claims match reality.

## Phase 7: Build Serious Automation And Extension Points

### Goals

- convert scaffolding into real extensibility.

### Work

- redesign action recording as structured command capture,
- add replay and parameterized batch workflows,
- define plugin lifecycle beyond a placeholder API,
- connect AI hooks to real provider abstractions if desired.

### Exit Criteria

- automation is useful beyond UI demos,
- plugin and AI APIs are honest, testable surfaces.

## Recommended Immediate Order

For the next concrete implementation cycle:

1. architecture split and canonical model cleanup,
2. crop/mask/clipping correctness,
3. raster storage redesign,
4. renderer invalidation and performance,
5. move/selection/text/pen workflow fixes,
6. native save/open lifecycle,
7. automation and format-compatibility expansion.

## What Should Wait

These should wait until the foundations are healthier:

- deeper Photoshop format compatibility,
- more adjustment types,
- more retouch tools,
- plugin ecosystem work,
- AI generation features.

Those are all likely to be expensive rework if built on the current raster and mask foundations.
