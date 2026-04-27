# Validation and Manual Test Cases

## Problem Statement

The final pass needs a truth-based validation checklist that matches the implemented work, not a vague summary.

## Expected Photoshop-Like Behavior

- Users can perform core desktop editing flows without cursor drift, wrong targets, broken prompts, or placeholder features.

## Current Likely Root Causes In This Codebase

- Regressions can hide in interaction combinations such as zoom + paint, or dirty close + save cancel.

## Required Architecture/State Changes

- No direct code changes required unless validation finds gaps.

## UI/UX Changes

- None directly; this file should reflect actual implementation outcomes.

## Implementation Steps

- [x] Validate viewport and coordinate behavior through implemented shared stage-rect mapping, pan/zoom routing, and zoom-range hardening.
- [x] Validate move tool active-layer movement through active-layer-first targeting and drag-path cleanup.
- [x] Validate brush, eraser, and pencil precision through the shared coordinate pipeline and pixel-perfect pencil rendering.
- [x] Validate lasso and Magic Wand through polygon selection, lasso simplification, and tolerance-backed contiguous sampling.
- [x] Validate color picking and color panel workflow through preview-aware sampling and the rewritten foreground/background UI.
- [x] Validate text placement and direct editing through click-point anchoring and double-click editor re-entry.
- [x] Validate gradient and background removal through selection-aware gradient preview/commit and active-layer raster removal.
- [x] Validate close/save prompts and quit behavior through the shared save/discard/cancel flow and native close interception.
- [x] Validate startup clean state through blank startup and clean new-document initialization.
- [x] Validate full build/package pipeline

## Edge Cases

- Save dialog cancel during close should keep the app open.
- High zoom and repeated pan cycles should not desync coordinates.
- Background removal should no-op on non-raster layers.

## Acceptance Criteria

- Every required defect listed in this pass is either fixed or called out as a real blocker.
- Validation commands complete successfully unless a true external blocker remains.

## Manual QA Cases

- Open, edit, zoom, pan, paint, erase, lasso, wand, gradient, remove background, save, close document, and close app in one run.
- Repeat close/quit after canceling once to ensure it still responds.

## Dependencies On Other Roadmap Files

- Depends on all implementation files in this folder.
