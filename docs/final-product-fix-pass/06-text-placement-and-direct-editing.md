# Text Placement and Direct Editing

## Problem Statement

Text placement must remain exact, and direct on-canvas editing must continue to behave like a reliable desktop editor flow.

## Expected Photoshop-Like Behavior

- Clicking with the Type tool places text at the clicked location.
- Double-clicking existing text starts direct on-canvas editing.
- Text placement remains correct after pan and zoom.

## Current Likely Root Causes In This Codebase

- Text was previously offset by render and editor padding.
- Text placement depends heavily on the same coordinate pipeline as other tools.

## Required Architecture/State Changes

- Keep text placement and editor overlay on the same document coordinates used by the canvas.
- Keep text-edit commit/cancel behavior consistent with desktop tool expectations.

## UI/UX Changes

- Preserve direct double-click editing.
- Preserve Enter/Escape behavior while editing.

## Implementation Steps

- [x] Re-verify text placement after all viewport changes land.
- [x] Re-verify text editing overlay alignment after zoom and pan.
- [x] Keep text insertion anchored to the click point and within document bounds.

## Edge Cases

- Double-clicking existing text should edit, not create a new text layer.
- Empty-text commit and cancel paths should remain safe.

## Acceptance Criteria

- Text appears exactly where clicked.
- Double-click editing remains intact.

## Manual QA Cases

- Place text at several zoom levels and compare click point to final insertion point.
- Double-click an existing text layer and edit it directly on canvas.

## Dependencies On Other Roadmap Files

- Depends on `01-viewport-pan-zoom-coordinate-system.md`
- Feeds `11-validation-manual-test-cases.md`
