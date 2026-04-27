# Menu Bar and Close/Save Prompts

## Problem Statement

Menu commands need to remain usable, and document/app close flows still need desktop-grade reliability for save prompts and quit behavior.

## Expected Photoshop-Like Behavior

- Menu bar opens real dropdowns with working commands.
- Closing a dirty document prompts Save, Discard, or Cancel.
- Closing the app with unsaved work prompts before exit.
- Clean documents and clean app exits close immediately.

## Current Likely Root Causes In This Codebase

- Menu actions already exist, but close flows were previously direct teardown.
- Native window-close handling requires careful interception.
- Save success/failure/cancel must be distinguished so prompts do not close erroneously.

## Required Architecture/State Changes

- Keep dirty tracking tied to saved revision markers, not just history length.
- Route document close and app close through one confirmation flow.
- Keep native close interception in the desktop bridge layer.

## UI/UX Changes

- Keep a desktop-style Save / Discard / Cancel modal.
- Make Close Document and Quit available from File menu.

## Implementation Steps

- [x] Keep dirty-state tracking accurate after save/open/undo/redo.
- [x] Route tab close, menu close, and app window close through a shared unsaved-work flow.
- [x] Ensure canceling the native/browser save dialog aborts close.
- [x] Verify repeated close attempts do not get stuck or require multiple clicks.

## Edge Cases

- App close with multiple dirty documents should still prompt once.
- Saving from the prompt should not close if save is canceled.

## Acceptance Criteria

- Close Document and app close are both reliable.
- Dirty documents prompt correctly.
- Clean documents close without extra prompts.

## Manual QA Cases

- Modify a document, close it from the tab, and test Save/Discard/Cancel.
- Modify a document, click the app close button, and test Save/Discard/Cancel.
- Repeat app close after canceling once and confirm it still responds correctly.

## Dependencies On Other Roadmap Files

- Depends on `02-move-tool-active-layer-behavior.md`
- Feeds `10-performance-stability-and-build-hardening.md`
- Feeds `11-validation-manual-test-cases.md`
