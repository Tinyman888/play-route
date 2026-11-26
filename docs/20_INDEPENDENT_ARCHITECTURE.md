# Proposed independent architecture

## Scope and decision

Use a local-first graph document, renderer-neutral geometry and independent product design. This is a proposal for review. The reference investigation does not establish the behavior needed for full parity. Frontend and infrastructure selection remain open until a permitted follow-up or independent scope decision.

```mermaid
flowchart LR
    UI[Editor and viewer] --> INT[Interaction controller]
    INT --> CMD[Graph commands and validation]
    CMD --> STATE[Immutable graph document and history]
    INT --> VIEW[Viewport and transient gesture state]
    STATE --> SCENE[Scene and spatial queries]
    VIEW --> SCENE
    SCENE --> REND[HTML cards and SVG wires]
    SCENE --> ROUTE[Routing worker]
    ROUTE --> REND
    STATE --> LOCAL[Local repository and outbox]
    LOCAL --> SYNC[Cloud synchronization]
    SYNC --> API[Own API and identity]
    API --> DB[Own database]
    STATE --> OUT[Print and report assembly]
    ROUTE --> OUT
```

## Components and boundaries

Editor shell contains project navigation, device finder, canvas control layer, minimap and tabbed properties. The interaction controller exposes graph transactions and a transient preview channel. Pointer logic never writes cloud state directly. The world renderer reads immutable scene snapshots and visible route cache. Viewer uses a read-only scene and gesture controller. Route worker reads versioned geometry; history stores committed graph commands and checkpoints. The export and report module takes a frozen project revision and stable routing output without reading the current DOM.

```mermaid
erDiagram
    USER ||--o{ PROJECT_MEMBER : has
    PROJECT ||--o{ PROJECT_MEMBER : grants
    PROJECT ||--o{ PROJECT_VERSION : stores
    PROJECT ||--o{ SHARE_LINK : publishes
    PROJECT ||--o{ PAGE : contains
    PAGE ||--o{ DEVICE : has
    PAGE ||--o{ CONNECTION : owns
    DEVICE ||--o{ PORT : exposes
    EQUIPMENT_TEMPLATE o|--o{ DEVICE : instantiates
    PORT ||--o{ CONNECTION : originates
    PORT ||--o{ CONNECTION : terminates
    CONNECTION ||--o{ WAYPOINT : preserves
```

In the draft database design, project membership carries a role. Persist graph snapshots as validated document data first. Index project metadata and version history relationally. Page, device, port and cable ERD relations are logical ownership; normalization is a decision to revisit if server-side graph queries become a real requirement.

## Alternatives

| Decision | Candidate set | Working proposal | Cost, risks and verification |
| --- | --- | --- | --- |
| Frontend and type system | React/TypeScript, Vue/TypeScript, Svelte/TypeScript | TypeScript and React are a candidate due to ecosystem support for DOM/SVG and mature interaction testing | Compare editor ergonomics, accessible focus, build output and rendering under measured load |
| App shell/build | Vite SPA, Next.js, another shell | Static editor shell with separate API, reconsider server rendering for viewer/public metadata | Separate hosting is simple to cache and scale. Full-stack framework can reduce integration effort at the cost of tighter runtime coupling |
| Graph renderer | SVG/HTML, XYFlow with custom ports and edges, Canvas/WebGL | Benchmark an HTML/SVG renderer and XYFlow spike against same acceptance fixture | Native primitives give hit, focus and export geometry control. XYFlow offers components but must support custom lane routing. Canvas/WebGL increases accessibility and text export work |
| State management | Reducer and immutable store, Zustand, Redux Toolkit | Domain commands independent of binding library. Selector subscriptions choose visible slices | Dependency and tooling size are provisional. A profiler study decides if selector/custom buffering adds value |
| Routing | Grid A*, orthogonal visibility graph, libavoid, ELK | Compare the grid baseline with a visibility graph and independent layout engine | Evaluate p95, deterministic pin behavior, worst-case crossings, bundling, bindings and licensing |
| Persistence | IndexedDB, file-only, cloud-first | Local IndexedDB plus portable JSON and optional sync | Migration and concurrent tabs need tests. Cloud-first simplifies sync but makes guest resilience harder |
| Cloud and auth | Managed Postgres/auth, own Postgres plus OIDC, self-hosting | Relational ownership and optimistic revision API. Select provider after operating and access requirements | Compare workload pricing, backup/restore, region, egress, vendor exit and operator burden |
| Export | DOM snapshot, shared vector scene, server worker | Shared snapshot scene for vector PDF and raster PNG, reports from graph | Font license and shaping, page pagination, vector clipping and offline use need early tests |
| Test and deployment | Playwright plus unit tests, static plus separate API, integrated hosting | Use two local browsers and own synthetic fixtures, preview deploy only after authorization | Browser matrix and CI runtime depend on chosen stack. Verify dependency licenses and effective build size before committing |

[Custom edge public documentation](https://reactflow.dev/examples/edges/custom-edges) · [ELK Layered](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html) · [libavoid](https://www.adaptagrams.org/documentation/libavoid.html)

## Proposed ADRs

- ADR-01 Graph document as source of truth. Keep derived routes and selection out of snapshots. Revisit only if route rendering must be embedded as a frozen export artifact.
- ADR-02 World-space geometry independent of DOM. Keep consistent anchors, hit testing and exports across browser layout and DPI.
- ADR-03 Local saves first. IndexedDB transaction durability makes guest work and recovery testable. Sync revisions arrive asynchronously.
- ADR-04 Worker-friendly routing interface. Cancel stale jobs and preserve pinned constraints independent of the selected engine.
- ADR-05 Portable import boundary. Validate graph size, version and cross-references before replacing a project.
- ADR-06 Original tooling and providers. No runtime call to reference assets, authentication, endpoints, packages or data beyond independently selected dependencies.

## Test strategy

Use unit tests and small exhaustive or property-based route checks for geometry and referential invariants. Use browser tests for keyboard and pointer gestures, persistence, report download and viewer behavior. Use real rendered snapshots for export geometry and accessibility verification. Validate cloud contracts with controlled server tests covering ownership, retry, conflict and revision sequencing. Benchmark candidate renderers on identical geometry before committing.
