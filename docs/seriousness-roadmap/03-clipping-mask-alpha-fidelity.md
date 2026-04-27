# Clipping Masks Must Use Visible Alpha, Not Rectangles

## Why this issue made the top 5

Rectangular clipping is one of the clearest signs that the app is not yet behaving like a real layered image editor.

## Current state in this project

Clipping masks currently use the clipped base layer's transform rectangle instead of its actual visible alpha result.

## Mature editor benchmark

- Photoshop clipping uses the visible non-transparent coverage of the base layer
- Mature editors do not treat clipping as a plain rectangular bound test

## Why this matters

- Makes clipping visually credible
- Aligns behavior with user expectation from Photoshop-like editors
- Reduces one of the most obvious compositing mismatches in the app

## Root problem category

Compositing correctness

## Recommended implementation direction

- Render the clip target layer output
- Use its actual alpha as the clipping source
- Stop using fill-rect approximation for clip coverage

## Likely affected systems/files

- `src/core/compositor.ts`

## Risks and dependencies

- Must avoid recursion or bad cache interactions
- Should keep performance acceptable by reusing existing layer cache where possible

## Success criteria

- Clipped layers no longer leak across transparent parts of the base layer
- Existing clipping flows still build and render correctly

