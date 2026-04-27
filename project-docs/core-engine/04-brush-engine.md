---
status: completed
priority: P0
depends_on: [core-engine/03-layer-system-and-compositing.md, performance/02-cpu-gpu-hybrid-strategy.md]
last_updated: 2026-04-17
---

# Brush Engine

## Goal

Low-latency, pressure-aware painting that scales to large canvases without blocking the document composite path.

## Completed Runtime Scope

- [x] Dab-based stroke synthesis with spacing, smoothing and pressure.
- [x] Shared 2D stamp-cache renderer for committed raster strokes and mask strokes.
- [x] Dedicated live brush preview overlay separate from document composite.
- [x] GPU brush-preview path with CPU fallback when capability or parity checks fail.
- [x] Deterministic CPU/GPU alpha parity fixtures.
- [x] Repeatable brush benchmark with executable latency/throughput budget checks.

## Runtime / Validation Contract

- `src/core/brushEngine.ts` owns stroke smoothing, spacing and pressure normalization for committed brush data.
- `src/core/brushRenderer2d.ts` renders committed raster and mask strokes through the same dab/stamp path.
- `src/core/brushPreviewRenderer.ts` keeps live preview separate from document compositing and falls back to CPU when GPU preview parity is not within tolerance.
- `src/core/brushBenchmark.ts` reports synthesis time, dab throughput and failures against `BRUSH_BENCHMARK_BUDGETS`.
- `npm run benchmark:brush` exits non-zero when brush latency/throughput budgets fail.
- `npm run fixtures:brush-parity` regenerates deterministic alpha/parity fixtures.

## Acceptance Status

- [x] Runtime brush thickness remains consistent across zoom because stroke dabs are document-space and preview is separated from viewport overlay.
- [x] Repository benchmark has a target budget gate.
- [x] CPU fallback is available when GPU preview is unavailable or out of tolerance.

## Remaining Risks

- Real tablet hardware and Windows Ink/browser pointer-pressure matrices are not collected in this repository.
- GPU preview remains preview-only; document composite commits stay CPU until broader golden image coverage exists.

<!-- stable-id: core-engine-04-brush-engine -->
