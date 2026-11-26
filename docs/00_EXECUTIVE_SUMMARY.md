# Phase 1 report

**Readiness decision. Hold Phase 2 for full parity.** The public editor was accessible and a limited sample established its entry points, empty layout and several guest dialogs. After reading section 4 of the reference site's Terms, the team stopped detailed investigation. A new independent application can use the proposed architecture as a planning baseline once the owner authorizes the scope. A full-parity commitment needs more behavioral evidence. [Terms](https://broadcasttopology.com/terms)

## Coverage

The ledger contains **84 known candidates across 13 categories**. Of these, 30 were confirmed available in their sampled state, one was unavailable during the sampled Library load, ten are documented claims or control instructions, 31 are blocked, six require authentication as well as research permission, and six have unknown availability. Verification resolved 31 of 84 sampled candidate outcomes (36.9%). That number includes available UI affordances and is not a completeness estimate for the product.

| Category | Candidates | Confirmed available |
| --- | ---: | ---: |
| Interface | 10 | 8 |
| Authentication | 8 | 4 |
| Project management | 12 | 3 |
| Canvas | 12 | 6 |
| Equipment nodes | 5 | 1 |
| Ports | 5 | 0 |
| Signals | 4 | 2 |
| Edges | 4 | 1 |
| Routing | 7 | 0 |
| Library | 5 | 1 |
| Export | 5 | 2 |
| Sharing | 3 | 1 |
| Shortcuts | 4 | 1 |

See the [complete matrix](21_FEATURE_PARITY_MATRIX.md) for row scope and evidence.

## Findings

- **Discovery and UX.** The public root opens the guest editor at /app. The landing auth anchor, public information pages and feedback dialog were inspected. The empty editor was captured at five viewport sizes. On the 1920 × 1080 sample, it has a 57 px header, 240 px sidebar and 250 px inspector. At smaller widths, panels start off-canvas. E01–E09.
- **Technology.** Empty editor uses HTML elements and SVG surfaces. Reference privacy disclosures and normal browser activity point to Vercel and Supabase. Google sign-in entry is visible. Framework, routing implementation, state internals and export library are unresolved in the clean-room handoff. E02, E03, E06, E14.
- **Nodes, ports and library.** The device dialog and four signal label pairs are visible. The Library offers search, save-selected and refresh, while its catalog request failed DNS resolution in this sample. No actual equipment or port lifecycle was verified. E10–E12.
- **Routing.** Landing copy advertises orthogonal routing, obstacle avoidance and manual handles. No reference cable was created. An independent A* study passed 23 checks on synthetic geometry and sampled sparse benchmarks through 200 obstacles. Lane allocation, render performance and pointer behavior remain outside that experiment. E17.
- **Persistence and cloud.** Guests can open the editor and are prompted to sign in for Cloud Diagrams. Landing copy describes local guest saves and cross-device cloud. One consent key was observed. No project was committed, reloaded or shared, so persistence and viewer behavior remain open. E01, E09, E15.
- **Exports and reports.** Desktop has PNG and PDF actions. Reports exposes cable schedule, BOM, patch list and labels with CSV/PDF controls. No output files were generated at the reference. E02, E13.

## Independent design and risks

Start with a portable graph model, typed ports with separate connector and transport constraints, local transactional persistence, and renderer-independent route geometry. The most significant risks are cable clearance and lane stability under dense layouts, port compatibility and data provenance, export fidelity, and maintaining recoverable state across tabs and cloud conflicts. The proposed work moves from a canvas and graph vertical slice to routing, catalog, cloud and exports, then benchmarks and parity review. A candidate stack has been evaluated without installation or commitment to production packages.

- [Evidence ledger](25_EVIDENCE_INDEX.md) and [research log](../research/evidence/research-log.md)
- [Independent architecture](20_INDEPENDENT_ARCHITECTURE.md), [schema](../data/schemas/topology.schema.json), [routing design](08_SIGNAL_ROUTING_ENGINE.md)
- [Roadmap](22_IMPLEMENTATION_ROADMAP.md), [acceptance criteria](23_ACCEPTANCE_CRITERIA.md) and [unresolved items](24_UNKNOWN_AND_UNVERIFIED.md)
- [Phase 2 handoff](26_PHASE_2_HANDOFF.md)

Phase 2 remains locked pending explicit owner release. The immediate full-parity dependencies are operator permission and runtime verification of populated routing, ports, catalog, project save and recovery, sharing, and actual exports.
