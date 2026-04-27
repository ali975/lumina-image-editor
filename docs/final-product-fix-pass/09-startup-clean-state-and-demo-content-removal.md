# Startup Clean State and Demo Content Removal

## Problem Statement

Normal startup must stay free of mock/demo contamination and should continue to open into a clean editing state.

## Expected Photoshop-Like Behavior

- App launch shows a clean workspace or start surface.
- New documents start from a real blank document, not a demo composition.

## Current Likely Root Causes In This Codebase

- This area was already refactored, but it needs regression verification after the latest product fixes.

## Required Architecture/State Changes

- Keep seed state empty on normal startup.
- Keep new-document generation deterministic and clean.

## UI/UX Changes

- Start screen should remain the default state when no document is open.

## Implementation Steps

- [x] Re-verify seed state and new-document initialization.
- [x] Re-verify no menu or startup path reintroduces demo layers or mock objects.

## Edge Cases

- Closing the last document should return to a clean start surface.

## Acceptance Criteria

- Normal startup contains no demo document.
- Creating a new document yields a blank white background plus editable raster layer.

## Manual QA Cases

- Launch the app with no saved project loaded.
- Close all documents and verify the start screen appears.
- Create a new document and inspect its initial layer stack.

## Dependencies On Other Roadmap Files

- Feeds `11-validation-manual-test-cases.md`
