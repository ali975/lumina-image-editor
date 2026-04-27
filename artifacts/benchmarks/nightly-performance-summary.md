# Nightly Performance Summary

- Generated at: 2026-04-17T18:01:38.988Z
- Baseline generated at: 2026-04-17T17:40:10.633Z
- Regressions: 5
- Improvements: 0

```mermaid
xychart-beta
    title "Nightly Benchmark Duration Trend"
    x-axis ["brush", "selection", "file-io", "transform-sampling", "panel"]
    y-axis "duration ms" 0 --> 564
    bar [329, 334, 367, 319, 317]
    line [385, 389, 450, 438, 470]
```

| Benchmark | Baseline (ms) | Current (ms) | Delta (ms) | Delta (%) | Status |
| --- | ---: | ---: | ---: | ---: | --- |
| brush | 329 | 385 | +56 | +17.02% | regressed |
| selection | 334 | 389 | +55 | +16.47% | regressed |
| file-io | 367 | 450 | +83 | +22.62% | regressed |
| transform-sampling | 319 | 438 | +119 | +37.3% | regressed |
| panel | 317 | 470 | +153 | +48.26% | regressed |
