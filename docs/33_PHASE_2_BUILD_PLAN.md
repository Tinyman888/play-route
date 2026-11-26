# Play Route Phase 2 build plan

**Status.** The owner gave `APPROVED. BEGIN PHASE 2 — BUILD FROM SCRATCH.` and authorized M1. M1 is delivered for owner review. Later implementation awaits the owner. [M1 evidence](40_M1_ENGINEERING_AND_TESTS.md) · [Scope](27_INDEPENDENT_PRODUCT_SPECIFICATION.md) · [Feature matrix](28_FINAL_FEATURE_REQUIREMENTS.md)

**Current checkpoint.** M1.4.1 UAT was 10/13. The master order starts with the [isolated Motion Design Lab](52_M1_4_2_MOTION_DESIGN_LAB.md). The scoped continuation through A.2, M2.1, M2.2 and M3.1 requires `MOTION DESIGN APPROVED. CONTINUE MASTER SCOPE.`. The original roadmap below remains the broader planning record.

## Milestones and dependency order

| Milestone | Depends on | Scope and deliverables | Exit and owner involvement |
| --- | --- | --- | --- |
| M1 Foundation and local vertical slice | Explicit Phase 2 authorization | 26 requirements. Own repository and UI tokens. Strict graph/command contracts, stable typed ports, guest shell, page-scoped world transform, basic typed link intake, local transactional draft and role-aware rendering. Compare renderer prototypes. Cheap preview can signal pending route until M3 | G1. Owner can confirm the initial browser/hardware baseline. Spikes cut dependency risk before broad UI work |
| M2 Editing, recovery and local interchange | M1 | 32 requirements. Rename/reorder/duplicate pages, group/selection operations, device and port editor, custom catalog, minimap, alignment and layout preview, undo/redo, portable JSON v2 and v1 migration, multi-tab/offline recovery, command palette, cable numbering. Delay full route/portal or standalone SVG elements until the integrated milestone | G2. Clipboard, history and resource failure are tested from real UI entry. Define snapshot/outbox contracts for M6 |
| M3 Orthogonal routing and trace | M1–M2 | 12 requirements. Benchmark grid and visibility kernels, worker, version rejection, deterministic route/constraint states, corridor spacing, route repair, internal signal maps, off-page trace and logical/physical layers | G3. Choose engine based on published benchmark and safety/quality evidence. Product route correctness has to pass before project export publication |
| M4 Professional equipment, reports and exports | M1–M3 | 15 requirements plus integration of earlier formats. Configurable ports and modular slots, realistic catalog verification, patch passive continuity, timing/link metadata, commissioning, project templates, frozen PNG/PDF/SVG, schedules/BOM/patch/labels/flows | G4. Confirm product model list, review budget, report formats and printable labels with field users |
| M5 Local pilot and reliability | M1–M4 | End-to-end production scenarios, supported browser matrix, offline install/upgrade, memory and latency budgets, export fidelity, accessibility, UX refinements and policy/help docs. No additional feature count | G5. Internal/local beta decision. Resolve high-severity geometry, loss and access defects before pilot expansion |
| M6 Optional cloud for local users | M1–M5 plus explicit approval for cloud provisioning | 16 requirements. Email and optional configured OAuth, isolated auth/account cache, explicit guest cloud transfer, project roles/invites, revision sync and conflicts, retention/restore, scoped viewer, feedback and expiring share | G6. Owner chooses hosting, data region, spend and service terms, support process, deletion/retention, Google OAuth and team access. Protect project graph and template upgrades during cloud integration |
| M7 Release and operability | M5 for local pilot; M6 for full product | Release candidate, SBOM, permitted assets and fonts, docs and support, restore/rollback runbook, feature-to-evidence traceability, cloud monitoring with privacy constraints if approved. Full release includes all 101 planned requirements, including Google entry when enabled through approved configuration | G7. Explicit publication and production deployment approval. Decide only after candidate checks pass |

The integration dependency lists identify behavior that must interoperate by the time the associated milestone is released. Some dependencies naturally span milestones. Test early features against defined interfaces with synthetic fixtures, then rerun full requirement acceptance when later parts arrive. All cross-milestone cases must pass before full release.

### Product foundation by milestone

- **M1.** Use the approved Play Route metadata in the authorized scaffold, use IndexedDB and apply the Professional & Technical direction. Preserve guest access and shared core boundaries from the first local workflow.
- **M2 and M5.** Include offline operation after caching and installable PWA verification in the existing local recovery and pilot gates.
- **M6 and M7.** Use the existing gates for optional cloud and authorized publication. Private GitHub, Vercel and Supabase are preferred service choices. Provider terms, plans, region, budget, DNS and production actions follow separate approvals.
- **Future scope.** Assess Tauri/Rust Windows compatibility and packaging after separate authorization. Commercial extensions, subscription implementation and final edition limits require their own owner decision. [Business model](37_BUSINESS_MODEL.md) · [Infrastructure plan](38_INFRASTRUCTURE_PLAN.md)

### First vertical slice after approval

1. Apply approved product ID `play-route` and the [application metadata](../data/product-config.json). Record pending owner decisions. Capture exact package/browser versions and initial evidence of licensing. Seed with original Phase 1 synthetic fixtures.
2. Define command/validation, versioned document, scene, export and route boundaries. Port Phase 1 schema v1 through an importer. Build no cloud dependency in the guest path.
3. Exercise create/open → place two devices → wire a compatible port pair → move device → save and reload. Add conflict/undo invariants before expanding editor UI.
4. Profile custom and XYFlow prototypes on the same world/scene data and test accessibility. Document decision and use route interface stubs in unit fixtures while the production worker milestone remains pending.
5. Add multidevice operations and a migration-safe offline path. Then benchmark routing before committing advanced layout and export pipelines.

## Risk register

| Risk | Trigger and owner action |
| --- | --- |
| Off-grid or jammed cable routing | Equality or clearance violations, shortage hidden as overlap, worker misses budget. Graph lead compares algorithms and exact oracle, keeps diagnostic output and objective stop conditions |
| Inaccurate port metadata | Variant ambiguity, guessed sockets, silently changed fields. Catalog lead maintains field provenance, indicates unknown, performs second review and blocks ambiguous review status |
| Lost guest or cloud updates | Storage failure, tab races, weak Wi‑Fi, conflict after save. Data lead adds transactional checks, separate revision norms, backup/restore and recoverable fork path |
| Reports inconsistent with drawings | Hidden logical flows counted as cable, font clipping and stale revision. Export lead uses same scene/snapshot and tests record and geometry consistency |
| Scope creep in hardware/control and collaboration | Requests for live discovery, integration, device control or realtime simultaneous editing. Product owner tracks separately and requires scope decision |
| Sharing or privacy regressions | Unauthorized graph data or later cached viewer retained after access change. Cloud lead enforces current role and viewer projection, verifies every request path and backup handling |
| Small-screen or accessibility failure | Dense hits, keyboard conflicts or unavailable controls. UX lead tests original responsive layout and equivalent keyboard/touch workflows early |
| Deployment or license mismatch | Host/payload assumptions drift or dependency introduces distribution obligations. Release lead locks permitted versions, tests provider-neutral output and approves SBOM/terms before spend |

## Remaining owner decisions

- **Prior to pilot publication:** Final logo, palette, tagline and version naming. Confirm support contacts and brand asset rights. Product name, parent brand and future app domain are approved.
- **Prior to committing catalog coverage:** Confirm priority models, sourcing effort and proposed 24-profile minimum. Identify available authorized field-reviewers.
- **Prior to cloud provisioning:** Approve spend, region/provider, transport/privacy posture, retention of trash and history, account deletion, max share expiry, organizational roles, email and optional Google OAuth.
- **Prior to production release:** Confirm supported browsers/hardware pilot, benchmark baseline, public feedback path and production approval channel.
- **Prior to commercial or Windows implementation:** Approve pricing, billing provider, subscription periods, limits and final Free/Pro allocation, plus the separate Windows compatibility and packaging scope.

Launch defaults are documented for engineering and review. The exact deployment and budget selections remain owner decisions. [Release gates](34_TESTING_AND_RELEASE_GATES.md)

## M1 upgrade scope

Owner authorization covers M1.1 motion, M1.2 manufacturer profiles and workstation/mapping, and M1.3 custom hardware and connection-safe edits. The current scope and release boundaries are recorded in [upgrade acceptance](44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md) and the [implementation matrix](../data/m1-upgrade-traceability.json). Preserve deferred milestones and gate M2 separately.
