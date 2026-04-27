# Validation and Manual Photoshop-Parity Test Cases

> Status: Validation checklist ready for the post-refactor verification pass as of 2026-03-28.

## Problem Statement

The current project has many regressions that only become obvious during live manual use. Without a structured validation matrix, future execution passes will fix one subsystem while silently breaking another.

## Expected Photoshop-Like Behavior

- Core editing workflows should be testable in repeatable scenarios.
- Manual testing should cover both correctness and feel.
- The validation suite should confirm behavior parity goals for selection, move, paint, retouch, eyedropper, navigation, menu commands, and layer targeting.

## Current Likely Root Causes In This Codebase

- Manual testing has surfaced issues that are broader than unit-level logic problems.
- Current architecture has weak subsystem boundaries, so regressions can spread across tools.
- There is no explicit Photoshop-parity validation matrix tied to the known failure modes.

## Architecture Changes Needed

- Add subsystem-level manual QA checklists tied to command and tool contracts.
- Add targeted automated tests where feasible:
  - hit-testing
  - viewport transforms
  - selection mask generation
  - command dispatch
  - tile invalidation
- Track validation by subsystem, not only by feature labels.

## State/Data Model Changes

- Add test fixtures for:
  - overlapping transparent layers
  - masked/clipped stacks
  - multi-selection group documents
  - large raster paint documents
  - path and vector-mask examples
- Add performance benchmark metadata and expected thresholds where practical.

## UI/UX Changes

- Ensure debug or developer-only overlays can visualize:
  - hit-test target
  - selection geometry
  - dirty tiles
  - active edit target
- Keep these tools developer-facing and disabled in normal use.

## Implementation Steps

1. Add canonical fixture documents for each subsystem.
2. Implement manual QA scripts for every known critical issue.
3. Add regression checks after each roadmap file is implemented.
4. Record expected outcomes for tool behavior, target state, and performance.
5. Add smoke tests for command routing and menu enable/disable logic.

## Edge Cases

- switching tools mid-interaction
- opening multiple documents with different active states
- large zoom values while using freeform tools
- grouped and clipped layers mixed with masks and vector content
- invalid or unsupported commands with no active document

## Acceptance Criteria

- Every known critical manual-testing issue maps to at least one repeatable QA scenario.
- Future execution passes can use this file as a release gate.
- Validation includes both correctness and performance/stability checks.

## Manual QA Scenarios

### Selection and Hit-Testing

- Click overlapping visible content and confirm the expected layer becomes active.
- Click transparent areas inside large layer bounds and confirm no false hit.
- Use auto-select on and off and confirm Move targeting changes correctly.

### Move and Transform

- Move a single layer, a multi-layer selection, and a selected pixel region.
- Use transform handles with and without shift constraints.
- Confirm locked layers cannot be moved.

### Marquee and Lasso

- Draw a rectangle marquee and confirm geometric behavior.
- Draw a freeform lasso around an irregular object and confirm path-based selection.
- Use add, subtract, and intersect modes across multiple selection passes.

### Brush, Eraser, and Blur

- Paint continuously for 10 seconds and confirm responsiveness.
- Erase on raster pixels and layer masks.
- Apply Blur strokes and confirm localized effect and stable FPS.

### Eyedropper and Color

- Sample composited color from overlapping layers.
- Sample to foreground and background targets.
- Change color in the panel and confirm brush uses the same color.

### Pen, Path, and Vector Mask

- Create and edit a curved path.
- Convert point types and edit handles.
- Apply the path as a vector mask and continue editing.

### Zoom and Pan

- Zoom around the cursor and confirm anchor stability.
- Pan with Hand tool and temporary spacebar override.
- Switch between fit-screen and 100% without pointer mismatch.

### Layer Panel and Active Layer UX

- Confirm the active layer always remains visible in the panel.
- Toggle between pixel and mask targets and confirm clear UI state.
- Auto-select a layer from canvas and confirm panel synchronization.

### Menu and Commands

- Execute File/Edit/Select/View commands from menus and compare with shortcuts.
- Verify disabled states when no document or no valid target exists.

### Stability and Performance

- Paint, erase, blur, zoom, and move repeatedly on a large document.
- Undo and redo after long interactions.
- Confirm no crash during repeated tool switching and document navigation.

## Dependencies On Other Roadmap Files

- Depends on every other file in this folder.
- Serves as the final validation gate after implementation.
