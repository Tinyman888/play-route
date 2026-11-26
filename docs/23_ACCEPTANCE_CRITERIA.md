# Acceptance criteria

Criteria below are proposed engineering gates. The [parity matrix](21_FEATURE_PARITY_MATRIX.md) supplies candidate-by-candidate acceptance text and verification status.

| Gate | Given / when | Required result |
| --- | --- | --- |
| AC-01 Guest editor | Fresh profile loads app | Reachable empty state with working Add action. No account needed for agreed guest features |
| AC-02 Transform and selection | Three nodes across world bounds at DPR 1 and 2 | Pan, zoom-at-cursor and fit map anchors within 1 CSS px. Selection commits predictable world movement |
| AC-03 Device insertion | Add custom camera twice and insert a template | Unique stable IDs, independent port instances, original traceable template version and deterministic port order |
| AC-04 Typed connection | Follow the declared compatibility fixture | All allowed links commit. Invalid, overcapacity and duplicate cases produce structured statuses. No dangling endpoints |
| AC-05 Commands and undo | Drag device, delete connected port, undo and redo | One history entry per logical operation. Restore all affected objects, paths, counts and report rows |
| AC-06 Routing A–G | Use approved synthetic geometry | Endpoints anchored, axis alignment, clearance, deterministic tie-breaks, no stray diagonals. Unroutable geometry returns explicit diagnostic |
| AC-07 Manual routing | Pin cable segment, drag device, save and restore | Pinned intent retained without invalidating graph. Stale worker updates cannot override new constraints. Annotate conflict on blocked pin |
| AC-08 Lane separation | Cross and overlap multi-cable fixtures | Independent parallel lanes when room allows. Stable order and explicit quality fallback in tight corridors |
| AC-09 Local storage | Edit, reload, restart, go offline and reopen | Committed graph and allowed view preferences restore. Pending cloud changes and recovery status remain explicit |
| AC-10 Remote writes | Two sessions edit same revision | At most one version advances. Conflict returns stale revision diagnostics. Replay same operation ID yields same result |
| AC-11 Share | Owner creates live or pinned link, signed-out viewer opens and owner revokes | Read-only viewer projection, expected revision behavior, immediate revocation, no owner-private data |
| AC-12 PNG/PDF | Export same revision from two zoom states | Same scoped world bounds and labels, readable ports and wires, PDF page/margin requirements, PNG width/height/alpha correct |
| AC-13 Reports | Download cable schedule, BOM, patch and label reports | Entries reconcile with graph joins and empty states. Escaping and Unicode tested |
| AC-14 Shortcuts and focus | Keyboard-only edit, dialog open, text input focused | Focus retention, usable actions, cancellation and scoped undo. Platform variants respect native text shortcuts |
| AC-15 Performance | Agreed desktop plus phone/tablet across fixed sparse and dense seeds | Record warm-up, samples, p95 input-to-paint and capacity limit. First proposed 100-node/150-edge target is p95 33 ms |
| AC-16 Recovery and import | Invalid file or storage/network failure during edit | Preserve current project and expose retry/recovery. Schema migrations maintain stable IDs |
| AC-17 Accessibility | Keyboard, focus visibility, high-contrast rendering and reduced motion | Usable devices, ports and dialogs with non-color-only state and actionable messages |

The [broadcast scenarios](../data/test-fixtures/broadcast-scenarios.json) define input composition to exercise A multicamera, B esports, C hybrid and D infrastructure. Execute future tests at all five target viewport categories. Document actual graph size, device availability and limitations. The reference run needs permission before applying these tests. The exploratory offline routing study covers AC-06 geometry only.

## M1 Upgrade supplement

Read the [version-specific test evidence and owner checklist](44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md) for motion, exact manufacturer profiles, local hardware editing and data integrity. Original acceptance criteria remain applicable in their respective stages.

## M1.4

Kriteria tambahan tersimpan dalam [checklist pemilik](47_M1_4_OWNER_ACCEPTANCE.md), [hasil uji](48_M1_4_QA_AND_PERFORMANCE.md) dan [pemetaan persyaratan](../data/m1-4-traceability.json).
