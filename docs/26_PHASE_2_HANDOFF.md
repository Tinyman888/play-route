# Phase 2 handoff

## Release decision

**Hold full-parity implementation.** Evidence is sufficient for a review of the independent architecture and fixture-based experiments. It is insufficient to specify a parity baseline for routing, node and port rules, the library, persistence, cloud sharing and actual exports. Detailed reference investigation remains constrained by the published Terms. [Terms](https://broadcasttopology.com/terms)

Before Phase 2, obtain written site owner authorization for the research that remains and verify the highest-risk behaviors, or have the project owner explicitly adopt an independent product specification. Later release still requires the explicit owner instruction `APPROVED. BEGIN PHASE 2 — BUILD FROM SCRATCH.`

## Resume sequence

1. Read [status](../PROJECT_STATUS.md), [terms boundary](25_EVIDENCE_INDEX.md#e00) and [unknowns](24_UNKNOWN_AND_UNVERIFIED.md). Agree which test contexts and methods are permitted.
2. Start with one owned synthetic camera-to-switcher path. Verify node insertion, port edits, direction, rejection policy, route geometry, inspector behavior, save and reload.
3. Complete routing A–G, the library sample, export and day-two offline recovery. Check authorization separately for cloud/auth, owner sharing and traffic profiling.
4. Update the same candidate IDs and evidence ledger. Promote claims to observed only with a reproducible result. Record differences between target behavior and the agreed independent specification.
5. Review the architecture alternatives and approve a first vertical slice. Begin [milestone 1](22_IMPLEMENTATION_ROADMAP.md) only after release.

The [synthetic data](../data/test-fixtures/), [schema](../data/schemas/topology.schema.json), [routing study](08_SIGNAL_ROUTING_ENGINE.md) and [Git-free research package](../README.md) are implementation inputs for an independent team. Raw target requests, shipped code, resource bundles and catalog data are excluded. Screenshots substantiate prior observations. The engineering design uses original data and general geometry, with candidates only for framework, routing and hosting.
