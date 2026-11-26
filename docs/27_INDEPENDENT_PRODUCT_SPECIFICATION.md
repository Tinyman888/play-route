# Play Route independent product specification

**Status.** Phase 1.5 build baseline, 2026-11-26. The application is a local-first planning, documentation and handoff tool for broadcast engineers, technical producers, esports crews, AV technicians, integrators and live-event teams. Its requirements describe the independent product. Prior Phase 1 documents and observations remain historical evidence. [Feature requirements](28_FINAL_FEATURE_REQUIREMENTS.md) · [Build release conditions](33_PHASE_2_BUILD_PLAN.md)

## Product scope and users

| Role | Primary job | Required workflow |
| --- | --- | --- |
| Broadcast engineer / integrator | Produce defensible diagrams, cable and patch documents | Model exact connector and port identities, draw and trace physical paths, apply site/run labels, export an as-built revision |
| Technical producer / esports systems lead | Review input assignments, observer PCs, transcode paths and backups | Observe vMix/OBS buses, capture profiles, replay and record paths, downstream destinations and changing switch selections |
| AV technician / installer | Identify end-to-end patch, cable stock and commissioning status | Filter site zones, open cable rows, print end labels, update verified status, compare a revision |
| Live-event operator / reviewer | Locate fault boundary and confirm escalation | Search device/port, trace a logical or physical path, distinguish unknown internal behavior, review allowed pages offline or via a read-only link |

### End-to-end scenarios

- **Multicamera.** Select exact camera outputs, SDI rates and ATEM inputs. Declare switcher source→program/multiview state, distribute through modeled DA outputs, patch monitor and recorder, then compare trace with cable schedule and labels.
- **Esports.** Map gaming and observer PCs, actual GPU outputs, DeckLink socket modes, capture cards, vMix or OBS input/program buses, replay, caster audio, intercom and recording. HDMI→SDI uses an explicit converter. Show spare and occupied interfaces independently of channel assignments.
- **Hybrid production.** Model Ethernet and AV VLANs, NDI and Dante flows and their optional physical carriage, then encode SRT contribution to the receiver. Draft estimated rates and expose unresolved paths. Track audio, video and clock domains separately.
- **Venue or facility.** Use multiple pages for truck, front-of-house, camera and LED. Connect pairs with portal references and retain separate cable runs. Add LED processing, reference distribution, LTC and GPIO tally, use commissioning notes, and freeze a handoff revision.
- **Guest to team.** Prepare offline, export a portable project, explicitly copy to an owned cloud project, invite Editor/Viewer members, publish selected pages with expiring read-only access, then revoke after teardown.

Play Route models plans and declared routing. Device control, discovery of real network endpoints, packet capture, transport SDKs, streaming, live sync certification, electrical validation and simultaneous collaborative editing lie outside launch scope. Permanent guest access covers local creation, editing, saving, recovery, import and basic export. Sign-in and future subscription state cannot remove access to locally owned projects. There are 101 planned requirements, including 18 independent additions, and one excluded consent-banner candidate under the disabled optional telemetry policy. Proposed commercial extensions are separate from the engineering baseline. [Scope matrix](28_FINAL_FEATURE_REQUIREMENTS.md) · [Owner-approved foundation](35_PRODUCT_FOUNDATION.md) · [Business model](37_BUSINESS_MODEL.md)

## Domain, lifecycle and identity

| Record | Contract and invariants |
| --- | --- |
| Project, revision and pages | Stable project/Page UUIDs; ordered page IDs; minimum one, maximum 50. Page name 1–80 chars, normalized unique per project. Title 1–120, duplicate titles allowed across projects. Local edit sequence increments per committed graph command including undo. Cloud revision assigned by server on accepted upload, independent of local sequence. Named checkpoints immutable |
| Equipment and groups | Device code normalized unique project-wide (1–32 chars); name 1–120. Page-local device coordinates, sizes and non-nested group membership. Original template ID/revision plus copied port and capability snapshot. New instances get new stable IDs |
| Ports and capability | A stable physical socket or logical endpoint ID, direction and role, slot ID if present, declared side/order, connector, media, transport, rate/profile and enabled mode keys. Physical and logical occupancy separately tracked. Each port name unique per device after trim/case-fold |
| Physical cable | UUID and editable unique number, design endpoints, physical cable type, stock identifier, optional length in meters and measured/estimated flag, status, routing constraints. Every endpoint references valid in-page device/ports. Stock or connector adapter is modeled explicitly |
| Logical flow | UUID and stable separate sequence, directed protocol and profile, endpoint roles, optional physical path or network segment, estimated/measured bitrate and uncertainty. Optional carriage path is validated for adjacency and connectivity. Unknown carriage is explicit. Logical flows never consume physical socket occupancy |
| Device-internal map | Arc between declared ports with optional mode/switch state and profile transition. Unknown internal path terminates trace with reason. Passive patch maps require separate front/back sockets. A portal pair is the only launch cross-page traversable connection |
| Route intent and viewport | Save ordered pin IDs, exact point/span and orientation per edge. Store pan/zoom separately per user/browser and page. Route paths and hit caches are derived from graph and algorithm revision. Export pins route result to a frozen graph/route epoch, with stale geometry flagged |
| Audit and review | Cable commissioning event records actor where known, previous/new state, relevant design revision, timestamp and optional note. Changing endpoints or compatibility invalidates verification. Undo restores graph plus affected references and emits a new revision |
| Membership and links | Project owner, authenticated Editor and Viewer, or expiring one-project public Viewer capability. A member's current role resolves at every server access; link projection defaults to no pages selected, private fields redacted, downloads off |
| Annotation | Page-local text, zone, title block or legend plus layer/style/z-order/lock and viewer visibility. Only explicit blocking zones enter the route obstacle index |

Use Unicode NFC plus stable case-folding for uniqueness checks. Use opaque IDs for graph joins. Length is design metadata entered or estimated by the user. A diagram unit (DU) is a drawing coordinate rather than a physical measurement. All mutations pass through a pure command validator before committing. Graph commands update identifiers and affected links, routes, reports and issues atomically or fail with field-specific errors. Undo includes up to 200 entries or 10 MiB, whichever comes first, with per-project scope and project checkpoint. Selection, dialog focus, route preview and pending cable are ephemeral.

Define a versioned portable JSON envelope using the Phase 1 draft [schema](../data/schemas/topology.schema.json) as a **migration input**. Phase 2 adds edge kinds, mode rules, inventory, portals, actors, annotations and route span constraints in a new schema version. Carry graph, referenced template/port snapshot, capability definitions and model version. Exclude cloud ownership/credentials, sharing tokens, cached assets, operation outbox and personal viewport by default. Import creates new project ID and remaps only when necessary for isolation and collisions; diagram IDs survive a normal export/import. Normalize dates and serialize canonical keys/ordered collections for graph digests. Continue to support the Phase 1 synthetic fixture with a v1 migration. Project limits for the initial contract are 20 MiB UTF-8, 50 pages, 1,000 devices and 2,000 links per page, 5,000 devices and 10,000 links per project, 256 ports per device, 1,024 characters per annotation and 64 constraints per edge. Resource limits are safety caps. Interactive performance targets use explicit lower graph sizes. [Release gates](34_TESTING_AND_RELEASE_GATES.md)

### Connection and correctness rules

1. Validate endpoint existence, direction and kind. Bidirectional ports resolve source or sink per attachment and obey declared device mode. Duplicate exact endpoints within the same kind/profile are rejected. A same-device cable between different ports can be explicitly acknowledged; no identical endpoint can attach to itself.
2. Physical media and connector mating, transport and profile capabilities are checked independently. One physical termination per socket default. Converter and distribution device templates describe the actual breakouts, arcs and ports. An incompatible connector or absent profile intersection blocks creation. Unknown profile may be accepted with a visible provisional issue only where direction, mating and occupancy are known and no hard mismatch exists.
3. Logical flows use role and protocol/profile plus optional carriage binding. NDI, Dante and SRT flows are never inferred just because two Ethernet endpoints are patched. Rates support unknown, estimates and declared/measured values. Track optional multicast semantics through declared segment bindings. Validate active estimates against link capacity using a documented simple upper bound. Warn at ≥80% and elevate over 100%; explain uncertainty when any rate or binding is missing.
4. Trace directed edges and explicit internal arcs, not every input/output pair on a switch. Track visited directed arc plus applicable profile, deduplicate repeated portal jumps and stop at unknown transformations. Physical trace can include passive panels. Logical trace can traverse declared decoder, converter, audio or output mappings without counting those arcs as installable cables.
5. Hard errors prevent graph mutations; screen readers receive one actionable summary per operation. Open legacy drawings only after a successful migration. A repair mode may quarantine unsupported legacy endpoints, clearly remove them from valid paths and allow recovery export of unresolved records.

### Launch transport coverage

| Family | Required modeling and representative acceptance |
| --- | --- |
| SDI and HDMI | Model direction, connector variant, supported rate and format, plus embedded audio where declared. Test BNC and mini-DIN separately and prove common video modes. Model a converter with explicit internal profile transition rather than joining incompatible port profiles |
| Ethernet and fiber | Model a duplex physical link as one cable with two possible directional path arcs, not two installations. Record port speed, medium and optional module or transceiver. Validate occupied sockets. Keep optional addresses and facility-specific identifying values private by default |
| NDI and SRT | Distinct logical transport profiles with optional path binding, declared role and estimated bandwidth. Model SRT caller/listener or rendezvous separately from media send/receive role. Test one bidirectional uplink serving multiple logical flows without increasing its cable count |
| Dante, AES67 and baseband audio | Model channels/flows separately from XLR, BNC or RJ45 sockets. Use declared sample rate, channel/profile and cast mode. Dante and AES67 interoperation requires an explicit common supported mode. Count multicast once per declared multicast flow and directed common segment when membership is known. Otherwise surface estimate uncertainty |
| Intercom, tally and timing | Model intercom two-wire/four-wire/audio-over-IP capabilities by template, distinct LTC Timecode, black burst, tri-level or network sync, and GPIO tally roles. Verify independent compatibility and occupancy and warn on unknown timing/electrical profile. Keep power labels informational unless a reviewed compatibility profile is present |

Use stable protocol keys with alias tables. Phase 2 authors profiles from verified manufacturer specifications, marked generic definitions and fixture values. Network addresses and project notes can be part of a complete private portable project. Show their inclusion before download and offer a redacted copy with appropriate placeholders.

## Persistence and cloud contract

Local saves append a bounded command journal and write the latest validated graph and queued cloud operation in a single IndexedDB transaction. Use a recovery checkpoint before schema migration, graph replacement or clear. Tabs compare revision in the transaction, announce after success and fork competing changes on conflicts. Browser eviction/quota failure keeps the current graph in memory with Download recovery prominently available. Cache shell and catalog after first successful visit. A service-worker update activates only at a safe editor boundary or explicit reload, after local contents are durable. Validate the schema before accepting an older cached shell against newly upgraded data.

Cloud is an optional later milestone. Resolve actor, project role, expected cloud revision and idempotency key on every write. Save debounce 750 ms, maximum 5 s delay while live/online; merge pending unsubmitted snapshots. A two-editor conflict produces a 412 and recovery fork path, preserving both local and server data. Read-only links expire by default in 7 days, with explicit project/pages, live or pinned revision and download settings; emit no secrets in public projection, report rows or logs. Guest sign-in and publish are separate steps.

| API family | Contract |
| --- | --- |
| Project list and document | GET /v1/projects returns cursor pages. POST create accepts idempotency key. Read returns ETag and scoped manifest. PUT/commit checks If-Match and idempotency; 409 for conflicting use of same operation ID, 412 stale revision, 422 invalid graph, 413 too large, 429 rate limited |
| Large payload | Private staged upload via short-lived scoped handle, finalize validates actor, project, declared size, SHA-256, graph and CAS in the write transaction. Upload cannot attach to a different account/project. Expire or garbage-collect uncommitted objects. API metadata and projected payload chunks stay ≤2 MiB |
| Versions, trash and membership | List revision metadata, fetch authorized revision, restore as new revision. Trash/recover under owner policy, permanent deletion separately confirmed and revoke shares. Members roles and invitation acceptance transaction tied to signed-in account |
| Public sharing | Owner creates or revokes a scoped capability. Use a random token fragment with server exchange, keep token hashes at rest, suppress referrers, never log token or secret. Viewer requests typed manifest/chunks through a scoped session, each checked against expiry/revocation. No publicly cacheable diagram data. Online viewer rechecks within 60 s and clears active view on denial |

## Diagram and report outputs

Generate from a frozen, committed page snapshot or explicit selected objects and included layers. Preview revision, warnings and unresolved routes before rendering. Wait for matching active route jobs within a bounded window, then allow an explicit Draft export with diagnostics or return to repair. File stem is sanitized project title + scope + revision, never exposes secrets. Aim for point/vector PDF and explicit raster PNG scale. Support A4/Letter/A3, fit or pagination, landscape/portrait, 12 mm default margin. Route anomalies shown and summarized in draft exports. CSV values stable sorted by page and cable number with standard quoting and spreadsheet-neutral formula cells. Viewer download toggle uses the scoped projection. Export time or warnings cannot modify the source project.

| Report | Required columns and counting |
| --- | --- |
| Cable schedule | Project/page, cable number, label, source device/port, sink device/port, signal/profile, medium, cable type/stock, length in m with estimated flag, installation status. One row per physical cable |
| Patch list | Panel/endpoint, side, device, port, remote endpoint, label, signal and cable number; two endpoint rows per in-scope physical edge where both ends are allowed. Portal objects count zero |
| Bill of materials | Category, manufacturer, model, SKU/variant, quantity, notes and provenance status. Count installed equipment and configured stocked modules. Group untyped items separately. Cable BOM groups cable type and declared lengths or quantity |
| End labels | Cable number and endpoint label, direction/other end and optional signal/scope. Two labels per physical cable by default with option for one. PDF sheet includes calibration guides |
| Logical flows and issues | Protocol, endpoints, binding/segment, scope, bit rate, cast mode, capacity assumptions and issue codes; redacted IP or notes by default. No logical rows in patch lists |

### Owner decisions and assumed defaults

- Finalize logo, palette, tagline, version naming, visual assets and publisher/support contact before public release. Play Route by PlayMedia and the application domain are owner-approved.
- Confirm catalog launch budget and SKU priorities. Planning default is 24 reviewed real hardware or software profiles plus clearly labeled synthetic and starter templates.
- Confirm cloud region, provider budget, team-access policy, support workflow, Google OAuth enablement and data-retention/deletion policy before cloud milestone. Planning defaults are 30-day trash/unnamed revision window, up to 100 unnamed revisions, and maximum 90-day share links.
- Confirm pilot browser/hardware baseline and support targets. Other Phase 1.5 defaults are testable inputs, with adjustments tracked by change decision before a release gate.
- Approve pricing, billing provider, subscription periods, usage limits and final edition allocation before commercial implementation. Browser and installable PWA are the primary distribution. Windows compatibility and packaging remain future work. [Infrastructure plan](38_INFRASTRUCTURE_PLAN.md)

**Readiness.** Product scope, geometry, data rules, output contracts and gates are specified for independent engineering. Initial M1 work is structurally ready after explicit authorization. Production readiness depends on benchmark results, approved policy/brand and verified catalog coverage. [Routing](29_ROUTING_ENGINE_SPECIFICATION.md) · [Milestones](33_PHASE_2_BUILD_PLAN.md)
