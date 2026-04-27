# Text Tool Needs A Real Point-Text Vs Box-Text Placement Workflow

## Why this issue made the top 5

Text is one of the fastest ways users judge whether an editor is a real tool or a partial prototype.

## Current state in this project

The project already exposes point vs box terminology, but new text creation still behaves mostly like click-to-create with a textarea overlay. Box-text creation is not a real drag-to-create workflow.

## Mature editor benchmark

- Photoshop distinguishes point type and paragraph/box type
- GIMP allows direct on-canvas editing and rectangular text frames
- Krita documents click-to-create and drag-to-create wrapped text behavior

## Why this matters

- Makes text creation feel intentional
- Removes a mismatch between options UI and actual behavior
- Improves direct-editing credibility

## Root problem category

Tool workflow maturity

## Recommended implementation direction

- Keep click-to-create for point text
- Add drag-to-create placement for box text
- Keep direct on-canvas editing after creation

## Likely affected systems/files

- `src/components/workspace/Canvas.tsx`
- `src/store/editorStore.ts`
- `src/core/engine.ts`
- `src/types/editor.ts`

## Risks and dependencies

- Must avoid conflicting with existing text-layer double-click editing
- Should preserve existing text overlay alignment behavior

## Success criteria

- Box text can be created by drag
- Point text can still be created by click
- New text enters direct edit mode after creation

