# Roadmap and release gates

| Stage | State | Boundary |
|---|---|---|
| Phase 1 / Phase 1.5 | Historical research and independent specification complete | Preserve published confidence and the closed research boundary. |
| M1 through M1.3 | Implemented, earlier upgrade UAT 14/14 per owner | Keep editor, motion, equipment and custom device workflows working. |
| M1.4 | Owner UAT 12/15 | Long text and column fit, cable caption visibility, and glow and pulse motion needed refinement. |
| M1.4.1 | Owner UAT 10/13 | Functional resize, ports, labels and Reduced Motion passed. Glow/trail, camera easing and overall UI/motion quality remain open. |
| A.1 Motion Design Lab | Implemented locally for owner review | Separate preview and same-diagram motion comparison. |
| A.2 and scoped M2.1, M2.2, M3.1 | Waiting for motion approval | Appearance and production motion, equipment and page workflow, cable selection and color, then obstacle-aware routing. |
| M2 | Locked | Advanced editing, page management, selection, grouping, duplication, alignment and distribution, navigation/minimap, portable and offline recovery, PWA foundation, cable numbering, palette/shortcuts and responsive performance. |
| M3 | Locked | Intelligent routing, manual constraints, logical and physical routing, internal equipment assignments and signal trace. |
| M4 | Locked | Professional equipment, reports and export. |
| M5 | Locked | Local pilot and reliability. |
| M6 | Locked | Optional accounts and cloud. |
| M7 | Locked | Public release and operability. |
| Windows desktop | Deferred | Tauri/Rust target pending validation and packaging approval. |

Compare M2's original 32-row scope to the [brought-forward matrix](02_PRODUCT_REQUIREMENTS.md) first. Portable project input, basic transaction/Undo, parts of device/port editing, catalog search and custom equipment are already available. The applicable pending details remain within their approved gates. The master order gate is `MOTION DESIGN APPROVED. CONTINUE MASTER SCOPE.`. It applies only to the scoped rows above.

[Build plan](../33_PHASE_2_BUILD_PLAN.md) · [Implementation roadmap](../22_IMPLEMENTATION_ROADMAP.md) · [Acceptance criteria](../23_ACCEPTANCE_CRITERIA.md)
