---
status: accepted
priority: P0
depends_on: []
last_updated: 2026-04-16
adr_id: ADR-002
---

# ADR-002: Color space and processing pipeline

## Context

Preview, import, export, and future filter math need an explicit color contract.
The current implementation must not imply ICC or CMYK support that does not
exist.

## Decision

- **Decision:** The alpha pipeline targets bounded sRGB RGBA8 preview/export
  data. ICC profile transforms, CMYK, soft proofing, and high-bit-depth editing
  remain out of runtime claims until the color-management phase has dedicated
  tests and UI copy.
- **Owner:** Lumina Core
- **Date:** 2026-04-16

## Alternatives

- Full ICC-aware working-space pipeline immediately
- CMYK-first print production pipeline
- Unspecified browser/canvas color behavior

## Consequences

- Positive: current exports and previews have a bounded, testable claim.
- Positive: trust copy can disclose unsupported color workflows.
- Negative: professional color parity remains blocked until the P1/P2 color plan.

## Implementation Notes

- Keep synchronized with `core-engine/07-color-management.md`.
- Runtime evidence: file-format metadata paths are metadata-only for PSD/TIFF and
  README trust copy avoids full color-management claims.

<!-- stable-id: adr-002-color-pipeline -->
