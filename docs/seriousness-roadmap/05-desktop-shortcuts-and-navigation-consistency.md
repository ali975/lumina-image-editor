# Desktop Shortcuts And Temporary Navigation Must Match The Advertised UX

## Why this issue made the top 5

The app already labels many Photoshop-style shortcuts in the toolbar and overlays. If the actual keyboard behavior does not match the advertised surface, the app feels less serious immediately.

## Current state in this project

- Only a small subset of tool shortcuts are actually wired globally
- Toolbar labels overstate real keyboard coverage
- Temporary hand navigation behavior is weaker than in mature desktop editors

## Mature editor benchmark

- Photoshop, GIMP, and Krita all depend heavily on reliable tool shortcuts
- Temporary navigation overrides such as spacebar-based hand navigation are standard desktop editor behavior

## Why this matters

- Speeds up expert workflows
- Makes the UI feel more honest
- Improves day-to-day desktop usability without requiring large architectural change

## Root problem category

Workflow and command consistency

## Recommended implementation direction

- Wire the advertised tool shortcuts for the current tool surface
- Add temporary spacebar hand-tool override when not typing into a text field
- Keep shortcut handling centralized in the shell layer

## Likely affected systems/files

- `src/components/layout/AppShell.tsx`
- `src/components/layout/Toolbar.tsx`

## Risks and dependencies

- Must not break text editing or normal form input
- Should restore the previous tool cleanly after temporary navigation

## Success criteria

- Most advertised tool shortcuts actually work
- Spacebar temporarily switches to hand navigation and restores the previous tool on release
- Existing crop/path/text shortcut flows remain intact
