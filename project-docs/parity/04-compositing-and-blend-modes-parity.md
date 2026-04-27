---
status: complete
priority: P0
depends_on: [parity/01-parity-matrix-methodology.md, core-engine/03-layer-system-and-compositing.md]
last_updated: 2026-04-16
---

# Compositing And Blend Modes Parity

## Goal

Track blend mode ordering and alpha behavior against the current P0 runtime
reference.

## Completed P0 Scope

- [x] Mode list and priority are defined for the currently exposed blend modes:
  normal, multiply, screen, overlay and soft-light.
- [x] P0 visual diff tolerance is defined in `VISUAL_DIFF_POLICY`.
- [x] Known difference documented: current reference is bounded sRGB browser
  canvas output, not full Photoshop linear-light parity.
- [x] Group passthrough versus isolated group blend behavior now has runtime
  policy and regression coverage.
- [x] Reference diff fixtures exist for the currently exposed blend-mode and
  alpha edge cases.

## Acceptance Criteria

- [x] P0 mode threshold is documented and executable.
- [x] Known differences are documented.
- [x] Reference image test fixtures exist for group and alpha edge cases.

## Risks

- Linear versus gamma blend differences remain the largest visual parity risk.
- Current fixture corpus is sampled/pixel-fixture based; full-frame browser image
  diff coverage can still be widened later without blocking current P0 parity.

## AI Implementation Notes

- Shader/canvas work must keep premultiplied alpha behavior explicit.
- 2026-04-16: `src/core/compositingParity.ts` ile exposed blend-mode pixel
  math, fixture materialization ve group isolation policy tek yerde toplandi.
- 2026-04-16: `src/core/compositor.ts` normal/100 opacity group durumunda
  passthrough composite yapabiliyor; diger group blend/opacity kombinasyonlari
  izole group canvas yolunda kaliyor.
- 2026-04-16: `tests/fixtures/compositing-parity-fixtures.json` ve
  `scripts/generate-compositing-parity-fixtures.ts` normal/multiply/screen/
  overlay/soft-light alpha edge-case fixture setini repo icinde tekrar
  uretilebilir hale getirdi.

<!-- stable-id: parity-04-compositing-blend -->
