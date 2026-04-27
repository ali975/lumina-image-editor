---
status: completed
priority: P0
depends_on: [foundation/adr/ADR-005-performance-budgets.md, reliability/04-testing-strategy.md]
last_updated: 2026-04-17
---

# Measurability And CI

## Goal

Automate the minimum trust gate, nightly benchmark collection, benchmark publication, and release-readiness reporting with reproducible artifacts.

## Completed In This Slice

- [x] Added minimum CI runner script: `npm run ci:minimum`
  - typecheck
  - lint
  - tests
  - supply-chain audit
  - `cargo check`
  - writes `artifacts/ci/minimum-ci-report.json`
- [x] Added nightly benchmark aggregation script: `npm run benchmark:nightly`
  - brush
  - selection
  - file I/O
  - transform sampling
  - panel performance
  - writes `artifacts/benchmarks/nightly-performance-report.json`
- [x] Added benchmark publication script: `npm run benchmark:publish`
  - writes `artifacts/benchmarks/nightly-performance-baseline.json`
  - writes `artifacts/benchmarks/nightly-performance-trend.json`
  - writes `artifacts/benchmarks/nightly-performance-summary.md`
- [x] Added release-readiness gate: `npm run release:gate`
  - validates signed release manifest structure if packaged artifacts exist
  - keeps release blocked when signatures or manifest are missing
  - writes `artifacts/release/release-gate-report.json`
- [x] Added GitHub Actions workflows:
  - `.github/workflows/ci.yml`
  - `.github/workflows/nightly-performance.yml`
- [x] Added artifact upload wiring for CI report, supply-chain report, SBOM, release gate report and nightly benchmark publication artifacts.

## Runtime / Delivery Contract

- Minimum CI is executable as one repeatable command.
- Nightly benchmarks are executable as one repeatable command.
- Benchmark publication produces a baseline, delta report and markdown summary instead of leaving raw JSON only.
- Signed release artifacts are still required before any release can be called ready; Lumina does not claim automatic signing.

## Remaining Risks

- GitHub Actions workflow files are present, but this workspace still depends on the eventual host repository enabling them.
- Release artifact gating validates signatures only when a real `artifacts/release/release-manifest.json` exists; packaging/signing automation is still future work.
- Benchmark publication currently trends command duration, not a richer per-metric dashboard.

<!-- stable-id: execution-02-measurability-ci -->
