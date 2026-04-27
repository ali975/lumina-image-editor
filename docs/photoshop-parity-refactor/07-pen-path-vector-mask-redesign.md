# Pen, Path, and Vector Mask Redesign

> Status: Primary implementation pass completed on 2026-03-28.

## Problem Statement

The editor currently has duplicate Pen/Path concepts and a path system that is not coherent enough for Photoshop-like path creation, editing, and vector mask workflows. The current design creates confusion and blocks precision workflows.

## Expected Photoshop-Like Behavior

- One coherent Pen/Path system should handle path creation and editing.
- Anchor points, direction handles, segment types, and closed/open paths should behave predictably.
- Paths should be usable for:
  - shape creation
  - path editing
  - vector mask creation
  - path-based selections
- The active path and active anchor/handle should be obvious.

## Current Likely Root Causes In This Codebase

- `src/core/types.ts` and related UI define both `pen` and `path` tool ids for one conceptual tool family.
- `src/core/engine.ts` lets both tools mutate `pendingPath`, duplicating logic.
- `src/components/layout/Toolbar.tsx` exposes duplicate Pen-like buttons.
- `src/components/workspace/Canvas.tsx` mixes path point editing and canvas-level routing.

## Architecture Changes Needed

- Replace duplicate Pen/Path tools with one `pen` tool family plus explicit mode options:
  - create path
  - edit path
  - convert point
  - create vector mask
- Add a persistent path model with subpaths, anchor points, handles, and closure state.
- Introduce a vector geometry service for hit-testing anchors, handles, and segments.
- Keep path editing separate from generic canvas pointer routing.

## State/Data Model Changes

- Remove duplicate `path` tool id.
- Add path model fields:
  - subpaths
  - anchors
  - incoming/outgoing handles
  - segment type
  - closed flag
- Add active path selection state:
  - active path id
  - selected anchor ids
  - selected handle ids
- Add vector mask attachment state on supported layers.

## UI/UX Changes

- One toolbar entry for Pen/Path.
- Options Bar modes for path, shape, or vector mask output.
- Clear visual distinction for active path, selected anchors, and handles.
- Remove duplicate icon confusion and harmonize path-related cursor feedback.

## Implementation Steps

1. Delete duplicate `path` tool identity and migrate all references to one coherent path tool family.
2. Move path editing logic out of `Canvas.tsx` into a dedicated controller.
3. Implement anchor/handle hit-testing and drag editing.
4. Support creating open and closed paths with predictable commit behavior.
5. Support converting paths into vector masks and path selections.
6. Add options for path output mode and point conversion behavior.

## Edge Cases

- selecting overlapping anchors at high zoom
- editing handles on very short segments
- open path versus closed shape behavior
- path editing while another layer is active but not targetable
- vector mask on layers that also have raster masks

## Acceptance Criteria

- Duplicate Pen tool confusion is removed.
- Path editing is precise, stable, and visually understandable.
- Vector masks can be created and edited through the same coherent system.
- Path operations no longer depend on ad hoc canvas logic.

## Manual QA Scenarios

- Create a path with multiple curved segments and drag anchor handles.
- Convert a corner point to a smooth point and back.
- Apply a path as a vector mask to a layer and edit it afterward.
- Use the same path system to create a shape and then a path-based selection.

## Dependencies On Other Roadmap Files

- Depends on `01-selection-hit-testing-state.md`.
- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `10-layer-panel-active-layer-ux.md`.
- Depends on `12-performance-stability-render-pipeline.md`.
- Covered by `13-validation-manual-test-cases.md`.
