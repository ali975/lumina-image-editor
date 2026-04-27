# Menu Bar and Command System Refactor

> Status: Primary implementation pass completed on 2026-03-28.
> Status update: Menu coverage was expanded on 2026-03-28 with more real Select/Layer/View/Window command hookups.
> Status update: File/Layer/Help command depth increased further on 2026-03-28 with new document, duplicate layer, extra exports, and shortcuts-overlay handlers.
> Status update: Menu coverage deepened again on 2026-03-28 with close-document, edit-surface selection commands, and floating-selection anchoring.

## Problem Statement

The top-left Photoshop-style menu labels exist, but they are mostly nonfunctional. This creates a false sense of capability and leaves toolbar buttons, shortcuts, and menu labels disconnected from a shared command model.

## Expected Photoshop-Like Behavior

- File, Edit, Image, Layer, Select, Filter, View, Window, and Help should be backed by real command handlers.
- Commands should be available through menu items, shortcuts, toolbar actions, and contextual UI where appropriate.
- Disabled states should reflect current document and target context.
- Menu organization should be predictable for users familiar with Photoshop-like desktop editors.

## Current Likely Root Causes In This Codebase

- `src/components/layout/MenuBar.tsx` renders Photoshop-like section labels as inert buttons.
- Functional commands live in ad hoc icon buttons instead of a command registry.
- `src/store/editorStore.ts` exposes actions directly, but there is no intermediate command model with enable/disable rules.
- Keyboard shortcuts are handled in view components instead of through one command system.

## Architecture Changes Needed

- Introduce a centralized command registry with:
  - command id
  - execute handler
  - canExecute predicate
  - checked/toggled state where needed
  - menu placement
  - shortcut metadata
- Add menu models that map sections and items to command ids.
- Route toolbar, panel, and shortcut actions through the same command execution path.

## State/Data Model Changes

- Add `CommandId` definitions and command metadata.
- Add menu descriptor structures for top-level sections and items.
- Add command context resolution:
  - active document
  - active layer
  - active selection
  - active tool
  - clipboard or history conditions

## UI/UX Changes

- Replace inert top-level menu labels with actual menu sections and actions.
- Show disabled or checked states where applicable.
- Keep menu labels Photoshop-like in organization, but only for commands that are actually implemented.
- Expose the same command labels in shortcut overlays and context menus.

## Implementation Steps

1. Create a command registry in core or shared app code.
2. Migrate existing button-triggered actions to command ids.
3. Build menu section descriptors for File, Edit, Image, Layer, Select, Filter, View, Window, Help.
4. Move keyboard shortcut handling to command dispatch.
5. Add disabled-state logic so menus reflect current context.
6. Remove decorative-only menu UI once real menu plumbing is in place.

## Edge Cases

- no active document
- commands that require a raster target but active target is text or adjustment
- commands that depend on a current selection or history state
- multiple windows/documents in future desktop packaging
- shortcut conflicts during text edit mode

## Acceptance Criteria

- Top menu sections are connected to real command handlers.
- Toolbar buttons and shortcuts execute the same commands as menus.
- Menu disabled states correctly reflect document context.
- Photoshop-style menu expectations are no longer mostly fake.

## Manual QA Scenarios

- Open the File menu and execute New, Open, Save, Export, and Close commands.
- Use Edit menu undo/redo and compare behavior to keyboard shortcuts.
- Open Select menu and run Select All, Deselect, and Invert commands.
- Open View menu and execute zoom commands from the menu.

## Dependencies On Other Roadmap Files

- Depends on `02-tool-architecture-input-routing.md`.
- Depends on `09-zoom-pan-canvas-navigation.md`.
- Depends on `10-layer-panel-active-layer-ux.md`.
- Feeds `13-validation-manual-test-cases.md`.

## Status Update

- Implemented: top-level Photoshop-style menu groups now dispatch real store-backed commands rather than decorative labels.
- Implemented: everyday commands such as close document, selection actions, floating-selection anchoring, panel toggles, view reset, exports, and layer creation are menu-accessible.
- Remaining gap: coverage is strong for daily flows but still short of full Photoshop desktop command breadth.
- Updated: File close and quit commands now route through unsaved-work confirmation instead of directly tearing down the document or app window.
