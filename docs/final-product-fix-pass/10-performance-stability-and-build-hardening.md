# Performance, Stability, and Build Hardening

## Problem Statement

Even when tool behavior is corrected, the app must remain responsive and ship with a passing desktop build pipeline.

## Expected Photoshop-Like Behavior

- Paint, erase, select, zoom, and pan remain responsive enough for manual testing.
- Validation and packaging succeed without disabling core mechanics.

## Current Likely Root Causes In This Codebase

- Interaction updates can still trigger expensive view updates or composite work.
- New feature work can easily introduce lint or build regressions.

## Required Architecture/State Changes

- Keep compositor work off the hottest live-interaction paths whenever possible.
- Keep view updates narrow and tool-specific where safe.
- Keep Tauri wrapper and close-flow bridge stable.

## UI/UX Changes

- None required beyond preserving responsive interaction.

## Implementation Steps

- [x] Re-profile hot paths conceptually after viewport, move, selection, gradient, and background-removal changes.
- [x] Remove avoidable per-pointer-move allocations or full-state remaps.
- [x] Run `npm install`, `npm run build`, `npm run lint`, `npm run tauri:check`, `npm exec tauri info`, and `npm run tauri:build`.
- [x] Fix any regression with the smallest safe change that preserves behavior.

## Edge Cases

- Tauri build may surface native-window integration issues after close-flow work.
- Packaging should still succeed even after menu and desktop bridge changes.

## Acceptance Criteria

- Full validation pipeline passes.
- Desktop installer is produced if the environment allows it.

## Manual QA Cases

- Draw, pan, zoom, select, and close documents in a single session and watch for lag or stuck states.

## Dependencies On Other Roadmap Files

- Depends on all implementation files in this folder.
