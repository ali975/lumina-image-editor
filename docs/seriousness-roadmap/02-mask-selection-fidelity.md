# Mask And Selection Fidelity Must Stop Collapsing To Bounds

## Why this issue made the top 5

Mask/selection fidelity is central to professional editing. If selections and masks cannot round-trip without losing important shape detail, the editor remains prototype-grade.

## Current state in this project

- Layer masks are partly modeled as selection bounds plus strokes
- Selection-from-mask currently collapses back to bounds rather than using rasterized mask coverage
- Quick Mask exists visually, but not as a real editable temporary mask channel

## Mature editor benchmark

- Photoshop documents layer masks as grayscale masks with editable black/white/gray behavior
- GIMP documents Quick Mask and selection masks as temporary or saved editable mask channels

## Why this matters

- Better fidelity for selection recovery
- Better mask-aware targeting and future Quick Mask foundation
- Less mismatch between visible mask result and resulting selection

## Root problem category

Selection and masking correctness

## Recommended implementation direction

- Introduce a shared mask rasterization helper
- Use real rasterized mask coverage when converting mask to selection
- Reuse the same mask rendering logic in the compositor instead of duplicating approximations

## Likely affected systems/files

- `src/core/mask.ts`
- `src/core/selection.ts`
- `src/core/engine.ts`
- `src/core/compositor.ts`

## Risks and dependencies

- Full Quick Mask parity is larger than one pass
- Rasterizing masks can become expensive if done carelessly

## Success criteria

- Selection-from-mask uses rasterized mask coverage
- Mask rendering logic is centralized instead of hand-reimplemented
- Current visible mask result and recovered selection align more closely

