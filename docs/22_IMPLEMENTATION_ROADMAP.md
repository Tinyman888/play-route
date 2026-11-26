# Proposed Phase 2 roadmap

Each gate assumes explicit Phase 2 authorization and an agreed acceptance baseline. The current full-parity baseline requires further evidence. Feature IDs refer to the [matrix](21_FEATURE_PARITY_MATRIX.md).

| Milestone and objective | Modules and feature IDs | Dependencies and risk | Exit gate and tests |
| --- | --- | --- | --- |
| 1. Foundation and release boundaries | Workspace, dependency audit, shell and test harness. UI-001 through UI-010 | Owner release and scope decision. Main risk is prematurely locking stack | Clean build and reproducible local browser fixture, ADR review, independently branded design brief |
| 2. Model and import contracts | Schema, validation, migrations, command interfaces. PROJECT-007, NODE-001, PORT-002, SIGNAL-003 | 1. Validate compatibility logic and referential integrity | Versioned round-trip, rejected malformed import leaves original untouched |
| 3. Canvas vertical slice | Viewport, node view, focus, minimap, Edit/Draw. CANVAS-001 through CANVAS-012 | 2. Anchor precision and touch hit targets | Screen/world round-trip across DPI, fit and pointer/touch tests |
| 4. Device lifecycle and ports | Templates, instances, inspector and port editor. NODE-001 through NODE-005, PORT-001 through PORT-005 | 2–3. Stable IDs and remapping | Add, edit, remove, duplicate and undo with joined endpoint references |
| 5. Cable links, rules and trace | Edge commands, validation and trace. EDGE-001 through EDGE-004, SIGNAL-001 through SIGNAL-004 | 4. Physical/protocol mismatch and graph cycles | Matrix passes, trace follows explicitly modeled signal paths |
| 6. Routing and diagram organization | Reroute worker, pins, lanes, collision checks, auto-layout. ROUTE-001 through ROUTE-007, CANVAS-008 through CANVAS-011 | 5. Congestion, jitter and stale route jobs | A–G core proofs, cancellation, additive moves, dense visual and performance tests |
| 7. Equipment catalog | Manual templates, normalized source provenance, filter and insert. LIBRARY-001 through LIBRARY-005 | 2 and 4. Catalog quality, physical ports and licensing | Reviewed representative sources, search, insertion, duplicate template revision tests |
| 8. Editing, undo, and local projects | Command history, keyboard, local repository, multi-tab, import/export data. SHORTCUT-001 through SHORTCUT-004, PROJECT-001 through PROJECT-007 and PROJECT-009 through PROJECT-011 | 4–6. Undo and outbox sequencing | Project management, atomic commands, recovery after restart and conflict from two tabs |
| 9. Identity and cloud projects | Auth, role rules, persistence API and version history. AUTH-001 through AUTH-008, PROJECT-008, PROJECT-012 | 8. Ownership and retries | Owned two-session sync, auth validation and stale-write safety |
| 10. Sharing and reports/export | Viewer, share links, renderer and report generator. SHARE-001 through SHARE-003, EXPORT-001 through EXPORT-005 | 6, 8 and 9. Permissions, fonts, clipping, trace consistency | Revocation, private-field exclusion, zoom-independent bounds, inspected real downloads |
| 11. UX refinement and performance | Accessibility, responsive layouts, visuals and profiling. UI-001 through UI-010 plus canvas and keyboard rows | 3–10. Keyboard conflicts and dense visuals | Browser/device matrix, contrast and accessibility checks, agreed p95 budget |
| 12. Parity, release and deployment | E2E suites, parity review, release notes and runbook. Every committed feature ID | 1–11. Evidence gaps and drift | Scope and acceptance signed off, independent application tests green, separate deployment authorization |

For each milestone, the implementation owner records accepted fixture IDs and exact commands, full-state outcomes, known limitations and decision changes in project status. A milestone may call out reference verification separately from proposed product acceptance.

## Milestone update · M1 Upgrade

M1.1 added selective cable/node motion and focus. M1.2 brought forward the local manufacturer catalog, Workstation Builder and immediate cable mapping. M1.3 brought forward Device Builder, versioned catalog reuse and guarded changes. Reuse the [upgrade acceptance](44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md) and [traceability](../data/m1-upgrade-traceability.json) for exact boundaries. Work on M2 needs the owner release phrase in PROJECT_STATUS.

## Gate M1.4

M1.4 memperbaiki kepadatan node dan menambahkan Full I/O yang menampilkan setiap antarmuka. Rilis juga menambahkan Signal Label per port, Port Notes, caption dan warna per perangkat. M2 tetap menunggu persetujuan eksplisit dan M3 tetap memegang scope internal matrix dan trace lintas perangkat. [Riwayat perubahan dan keputusan](46_M1_4_PATCH_TABLE_AND_ANNOTATIONS.md)
