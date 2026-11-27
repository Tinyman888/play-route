# M3.1.4 · Integrated verification

## Baseline and release

The exact starting commit was `ad76fea2481b9729ae3170f29a71262fbe503a78`, the M3.1.3 responsive layout hotfix. The owner had approved 61/61 Integrated M3.1.1–M3.1.3 checks. The M3.1.4 delta remains with the owner. The baseline was restored from a bundle and compared using the previously built preview on the same Windows PC.

- TypeScript and production build passed. Vite reported the existing client-directive and large-bundle warnings.
- 75/75 Vitest tests and 68/68 Chrome tests passed. No failures or skips in the final runs.
- Six isolated same-origin migrations passed from M1.4, M1.4.1, M3.1, M3.1.1, M3.1.2, and M3.1.3 after the hotfix. They retained the original project records, exact portable exports, stable identities and coordinates, viewport, aliases, custom profiles, supported presets, adapter and optical data where present, theme and Reduced Motion. No remote origins were contacted.
- The offline Professional Routing Workshop opened 21 devices with 31 routed cables, four adapter markers at the verified zoom, and a fiber segment. Interaction Refinement verified reverse drag, DeckLink direction change and Undo of both changes in isolated Chrome.

## Routing measurements

The same saved graph, identifiers and positions were used per comparison. Each build used its production layout geometry. Counts and clearances are calculated from planned centerline segments reported as routed. The physical common escape for cables on the same socket is exempt. Timing was sampled 12 times after four warmups. All distances are canvas units.

| Fixture | Cables | Separated before → after | Unresolved before → after | Overlap length | Pairs overlapping | Min clearance | Crossings | Bends |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Independent lane pair | 2 | 0 → 2 | 0 → 0 | 225 → 0 | 1 → 0 | 0 → 112.5 | 0 → 1 | 4 → 6 |
| Dense breakout and shared corridor | 8 | 0 → 8 | 0 → 0 | 1,478 → 0 | 13 → 0 | 0 → 10 | 0 → 26 | 20 → 24 |
| Blocked port escape | 1 | 0 → 0 | 1 → 1 | 0 → 0 | 0 → 0 | — | 0 → 0 | 0 → 0 |
| Professional Routing Workshop | 31 | 16 → 31 | 0 → 0 | 3,030 → 0 | 12 → 0 | 0 → 10 | 22 → 26 | 70 → 72 |

No accepted route entered an obstacle and no route missed its physical endpoint. The complex fixture reused 30 of 31 routes after a small obstacle movement. The new router recalculated the one route affected by the obstacle. Complex fixture route calculation p50/p95 was 0.66/2.15 ms before and 1.56/2.56 ms after. Incremental p50/p95 changed from 0.17/0.30 ms to 0.32/0.75 ms. Raw route stats and the portable fixture are included in the backup.

Crossing counts can increase when separate paths replace a previously shared line. The updated router prefers lower-crossing candidates within its bounded search and allows conventional perpendicular crossings. Overlap, path length, obstacle clearance, visual crossing count and route stability are separate outcomes.

## Performance

See [fresh production benchmarks](77_M314_PERFORMANCE.md) for the four workload sizes, repeated 200/400 drag comparison, and the independent interaction and port-picker samples.

## Known limitations

- Compact proxy exits and cramped obstacles can leave a route unresolved. The editor shows a dashed path and explains the reason in Inspector. Expanded rows and additional space can make a route feasible.
- Full equipment inventories can cover a nearby node on a densely placed diagram. Author positions remain fixed during a layout change. Labels can be omitted from an overcrowded cable segment and remain available in Inspector.
- Dense scenes can take longer to select a port or open a picker. Reported measurements are specific to this Windows PC and controlled fixtures. The editor remains a local planning tool. Hardware setup, optical power budget and field commissioning require separate verification.
- The Predator League drawing guided route readability and layout. Professional Routing Workshop is an independent example. The private uploaded drawing is excluded from the backup.
- Owner acceptance is pending for the seven M3.1.4 refinements.

[Stage A decisions](71_M314_LANE_ROUTING.md) · [Stage B interactions](72_M314_INTERACTION.md) · [Stage C layout and motion](73_M314_NODE_LAYOUT_AND_MOTION.md) · [Owner checklist](75_M314_OWNER_CHECKLIST.md)
