---
status: accepted
priority: P0
depends_on: []
last_updated: 2026-04-16
adr_id: ADR-004
---

# ADR-004: File format and project storage strategy

## Context

The product needs a reliable native snapshot before claiming broad Photoshop
format parity. PSD/TIFF metadata import is useful, but it must not be confused
with editable round-trip support.

## Decision

- **Decision:** `.lumina` and `.psdlite` are the native session snapshot formats
  and include schema validation plus integrity checksums. PSD and TIFF are
  metadata-only import paths in the alpha. SVG export is a flattened raster
  wrapper. Native PSD round-trip editing is unsupported.
- **Owner:** Lumina Formats
- **Date:** 2026-04-16

## Alternatives

- Full PSD read/write parity first
- Raster export only, no native project snapshot
- Multiple native formats without a shared validation envelope

## Consequences

- Positive: saved projects can be validated before load.
- Positive: user-facing copy can be honest about partial format support.
- Negative: users needing full PSD round-trip require a later parity phase.

## Implementation Notes

- Format plans under `formats/*` must stay aligned with this ADR.
- Runtime evidence: `src/core/project.ts`, `src/core/integrity.ts`,
  `tests/project-validation.test.ts`, and `tests/trust-foundation.test.ts`.

<!-- stable-id: adr-004-file-format-strategy -->
