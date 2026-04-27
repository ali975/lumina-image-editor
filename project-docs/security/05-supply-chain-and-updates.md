---
status: completed
priority: P1
depends_on: [security/03-network-and-links-security.md]
last_updated: 2026-04-17
---

# Supply Chain And Updates

## Goal

Keep dependency risk measurable and keep update delivery honest until a signed channel really exists.

## Completed In This Slice

- [x] Added executable supply-chain policy in `src/core/supplyChainPolicy.ts`.
  - high / critical dependency findings block release
  - manual rollback steps are explicit
  - signed update channel stays disabled until real signing exists
- [x] Added deterministic supply-chain fixtures and regression coverage:
  - `tests/fixtures/supply-chain-fixtures.json`
  - `npm run fixtures:supply-chain`
- [x] Added repeatable audit and inventory commands:
  - `npm run audit:deps`
  - `npm run audit:supply-chain`
  - `npm run sbom:generate`
- [x] Added generated artifacts:
  - `artifacts/supply-chain/audit-report.json`
  - `artifacts/sbom/lumina-sbom.json`
- [x] Cleared the current npm audit blocker by updating Vite to `8.0.8`.
- [x] Surfaced current supply-chain and manual-update posture in Help diagnostics.

## Runtime / Release Contract

- Known high or critical dependency findings remain release blockers.
- The combined audit path reports npm findings directly and reports Cargo advisory scanning honestly as unavailable until `cargo audit` is installed.
- Update delivery is still manual-only; Lumina does not claim a signed auto-update channel.
- Rollback is an explicit runbook action, not an invisible updater capability.

## Remaining Risks

- `cargo audit` is not installed in this workspace yet, so Rust advisory scanning is reported as unavailable rather than silently skipped.
- SBOM output is workspace inventory JSON, not a CycloneDX/SPDX export.
- Automatic signed updates and rollback automation still do not exist by design.

## Notes

- This slice is complete for the current runtime scope because it makes the release gate, audit posture and missing signed-update channel executable and visible.
- Future updater work must replace the current manual-only gate rather than layering claims on top of it.

<!-- stable-id: security-05-supply-chain -->
