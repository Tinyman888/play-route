# Performance evidence

Empty-editor samples use installed Chrome on Windows, headless Playwright, with one navigation per size. Each context had fresh storage except the desktop 1920 context, which had already visited the public pages. Raw TTFB and DOM-ready timings are rounded. There is no repeat series, renderer trace, sample normalization or performance claim for the reference.

| Viewport | TTFB ms | DOM ready ms | Load ms |
| --- | ---: | ---: | ---: |
| 1280 × 720 | 173 | 291 | 292 |
| 1920 × 1080 | 26 | 78 | 78 |
| 2560 × 1440 | 862 | 978 | 979 |
| 768 × 1024 | 916 | 1038 | 1039 |
| 393 × 851 | 82 | 198 | 199 |

[Measured empty states](../research/evidence/viewport-measurements.csv)

The offline experiment uses sparse grid graphs with 10, 25, 50, 100 and 200 obstacles, with 6, 14, 30, 60 and 120 links respectively. Its per-route Python wall clock measures an isolated grid search. Candidate collision checks scan rectangles in each move and deliberately omit a spatial index. The straight sparse workload serves a reproducible baseline. It cannot establish real editor performance or behavior in dense layouts. Refer to the [measured study](../research/experiments/routing-results.json).

For Phase 2, run a browser benchmark across sparse and dense fixed seeds on representative hardware. Record 10 warmups, 30 samples, p50/p95/p99, Chrome version, hardware, node and edge count, visible count, browser heap, worker time, input-to-paint, dropped frames, autosave latency and export elapsed time. Proposed initial budget is p95 under 33 ms input-to-paint with 100 nodes and 150 cables on an agreed baseline. Use a worker or frame budget for routing, quadtree/R-tree queries for interaction and geometry invalidation, and virtualization only after profiling. E06, E17.
