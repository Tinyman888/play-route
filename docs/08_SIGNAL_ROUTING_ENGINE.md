# Signal routing engine

**DOCUMENTED.** The landing claims orthogonal routes with obstacle avoidance and manually adjustable segments. The editor has Draw and Trace affordances. The live reference was stopped before creating any cable. Route algorithm, bend offsets, clearances, segment ownership, drag updates, reconnection and persistence are all open. E01, E02, E00.

## Reference experiments and independent results

| Experiment | Reference | Offline study |
| --- | --- | --- |
| A basic geometry | Blocked | Horizontal and vertical straight routes plus diagonal L |
| B obstacle | Blocked | Clearance detour around one rectangle |
| C dynamic | Blocked | Re-solve after destination moves. No interactive drag measured |
| D parallel | Blocked | Three individual routes. This exposes overlap and motivates corridor allocation |
| E production | Blocked | Eight hand-authored equipment rectangles and seven cables |
| F manual | Blocked | A forced waypoint survives endpoint change in the input. A blocked waypoint is rejected |
| G difficult | Blocked | Reversed endpoint order, overlapping obstacles, closed gap and covered endpoint |

[Geometry fixture](../data/test-fixtures/routing-cases.json) · [Measured paths and timings](../research/experiments/routing-results.json) · [Route figure](../research/routing/geometry-study.png)

## Proposed contract and algorithm

**Inputs.** Immutable page revision, device geometry, port normals and anchors, previous route version, user-pinned points or corridor segments, locked layers, and a configurable clearance. Compute a port stub along its outward normal. Reserve an endpoint corridor in each endpoint obstacle only for that stub. **Outputs.** Ordered points in world units, preserved pin IDs, intersected spatial cells, corridor IDs and a `routed`, `provisional` or `unroutable` status with reasons.

1. Query candidate obstacles through a spatial index. Inflate axis-aligned node rectangles by clearance in world units. Seed tracks from port stubs, pins and obstacle sides. Sweep candidate track intersections and connect nearest visible neighbors with collision-free segments.
2. Search the orthogonal visibility graph with A* over (vertex, incoming heading, next pinned constraint). A Manhattan lower bound over outstanding pins is admissible when other costs are nonnegative. Order equal-cost candidates deterministically.
3. Start with distance plus bend penalties. Add penalties for corridor reuse, crossings and deviation from stable routes as measurable independent features. If a feasible search window closes, expand a bounded number of times, then return a diagnostic.
4. Preserve pin/stub points while removing collinear segments. Assign lane offsets jointly within shared corridors and collision-check the resulting paths. Render edge selection via a larger invisible hit stroke, with handles constrained to legal segment directions.
5. Maintain an index from old route segment bounds to edges. A device move invalidates incident edges and every old route intersecting its previous/new swept footprint. Prioritize visible or dragged routes. Apply worker responses only if page revision and job sequence match. Use a lightweight preview while dragging and recompute after commit. If a manual pin becomes invalid, keep intent and surface the conflict.

```text
reroute(commands, scene, revision):
    affected = incident(commands) union routeIndex.intersect(sweptBounds(commands))
    for edge in stableOrder(affected):
        terminals = outwardStubs(edge) with edge.orderedPins
        obstacles = inflate(spatialIndex.near(edge), clearance)
        graph = orthogonalVisibilityGraph(terminals, obstacles)
        path = searchByHeading(graph, terminals, edge.previousPath)
        publish(simplifyKeepingPins(path) or diagnostic, revision)
    allocateLanesAndRevalidate(affected)
```

| Option | Expected tradeoff |
| --- | --- |
| Grid A* | Simple reproducible baseline. Coordinate quantization and search window density drive cost |
| Direction-aware Dijkstra | Same model with zero heuristic. Useful as an oracle for small fixtures |
| Orthogonal visibility graph | Exact tracks around geometry and fewer states on sparse layouts. Needs sweep/index and robust ambiguity handling |
| libavoid | Existing independent object-avoiding connector engine. Evaluate binding, package size, licensing and pin/corridor controls |
| ELK Layered | Useful whole-diagram auto-layout candidate with port constraints. Live rerouting of a manually placed graph needs a separate design |

The prototype uses grid A* with segment collision checks, clearance 8, grid step 4 and bend penalty 16. It checks anchors, determinism and axis alignment. Paths may touch the boundary of the inflated obstacle at the exact clearance. The study leaves lane assignment, off-grid stubs, rendering, search throttling and editor state open. [ELK reference](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html) · [libavoid documentation](https://www.adaptagrams.org/documentation/libavoid.html)
