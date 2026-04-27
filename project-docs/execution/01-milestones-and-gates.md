---
status: completed
priority: P0
depends_on: [foundation/03-definition-of-done.md]
last_updated: 2026-04-17
---

# Milestones And Quality Gates

## Goal

Define MVP, Beta and GA gates as executable release policy instead of loose planning text.

## Completed In This Slice

- [x] Added `src/core/milestoneGatePolicy.ts`.
  - MVP allows no P0 issues and up to five P1 issues.
  - Beta allows no P0 issues and up to two P1 issues.
  - GA allows no P0/P1 issues.
- [x] Bound milestones to executable evidence:
  - `npm run ci:minimum`
  - `npm run benchmark:nightly`
  - `npm run benchmark:publish`
  - `npm run release:gate`
- [x] Added scope-freeze rules per milestone.
- [x] Added deterministic milestone fixtures:
  - `tests/fixtures/milestone-gate-fixtures.json`
  - `npm run fixtures:milestone-gates`

## Runtime / Release Contract

- `evaluateMilestoneGate(...)` returns blockers and required commands for MVP/Beta/GA.
- Beta and GA require signed release gate readiness.
- Scope-freeze exceptions are explicit when blocker work remains.

## Remaining Risks

- Milestone dates are still not committed; this policy defines gates, not a calendar.
- Gate inputs must be supplied by the release process until a release dashboard reads CI artifacts directly.

<!-- stable-id: execution-01-milestones-gates -->
