---
status: completed
priority: P0
depends_on: [core-engine/01-doc-model-and-properties.md]
last_updated: 2026-04-16
---

# Layer System And Compositing

## Goal

Keep blend modes, opacity, groups, clipping, masks and layer effects composed in
a documented order that matches the current runtime.

## Completed Scope

- [x] P0 blend mode matrix is executable policy for normal, multiply, screen,
  overlay and soft-light.
- [x] The compositor resolves canvas blend operations from the shared policy
  instead of a private switch.
- [x] Layer effect order is documented as policy: base pixels/vector, layer mask,
  vector mask, drop shadow, source layer, stroke, opacity/blend.
- [x] Tile-based integration is represented through renderer scene buffer
  metadata and a shared tile policy.
- [x] Visual diff tolerance for P0 reference images is defined for future image
  fixtures.

## Acceptance Criteria

- [x] P0 critical modes have a declared visual diff threshold.
- [x] Known alpha limitation is documented: browser canvas/sRGB semantics are the
  current P0 reference, not a full linear-light Photoshop match.
- [x] Runtime tests verify that compositor and renderer stay wired to the policy
  surfaces.
- [x] Performance evidence remains connected through renderer buffer metadata and
  frame-budget tests.

## Runtime Evidence

- `src/core/compositingPolicy.ts`
- `src/core/compositor.ts`
- `src/core/renderer.ts`
- `src/core/buffer.ts`
- `tests/trust-foundation.test.ts`

## Risks

- Linear-light Photoshop parity can differ from browser canvas blend semantics.
  This is a documented P0 limitation until color-management work upgrades the
  reference pipeline.

## AI Implementation Notes

- New blend modes must update `BLEND_MODE_MATRIX` and
  `parity/04-compositing-and-blend-modes-parity.md` together.

<!-- stable-id: core-engine-03-layer-compositing -->
