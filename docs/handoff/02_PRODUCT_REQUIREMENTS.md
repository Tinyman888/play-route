# Product requirements and traceability

Prior refinement is tracked in [M1.4.1 traceability](../../data/m1-4-1-traceability.json). The [Motion Design Lab record](../../data/m1-4-2-motion-lab.json) captures the latest owner UAT, the approved prototype scope and the pending production gate. These records refine the existing product requirements. They leave the historical counts and original M2 scope intact.

[Independent requirement matrix](../../data/product-requirements.json) is authoritative for the original specification. It has 102 rows, consisting of 101 in-scope requirements and one historical exclusion. The [M1 upgrade](../../data/m1-upgrade-traceability.json) adds 7 owner-scoped IDs, and [M1.4](../../data/m1-4-traceability.json) adds 8 scoped acceptance records that link back to earlier requirements. This gives **116 active traceable records**, or 117 rows including the exclusion. Related records overlap in scope. The count describes the matrix and its supplements.

| Evidence status | Active records |
|---|---:|
| Verified original or upgrade requirements | 39 |
| Verified within M1.4's delivered scope | 8 |
| Implemented with limited independent coverage | 1 |
| Partially implemented | 18 |
| Deferred and recorded as not started in the base matrix | 50 |
| Currently marked blocked in these matrices | 0 |

Engineering verification and owner acceptance have different meanings. The owner-reported M1.1–M1.3 UAT was 14/14. The eight linked M1.4 acceptance records await the owner's final review. Provider decisions and technical gaps can be open even when no requirement has a blocked status.

## Brought forward before the original milestone

The original matrix keeps each row's original milestone. The overlay records the part delivered early. Inspect limitations before scheduling follow-up work.

| ID | Original milestone | Delivered scope stage | Status |
|---|---|---|---|
| `PROJECT-007` | M2 | M1 / M1.3 | verified |
| `PROJECT-010` | M2 | M1 / M1.3 | partially-implemented |
| `PROJECT-011` | M2 | M1 / M1.3 | partially-implemented |
| `CANVAS-007` | M2 | M1.2 | partially-implemented |
| `CANVAS-008` | M2 | M1.1 | partially-implemented |
| `NODE-001` | M2 | M1.3 | verified |
| `NODE-003` | M2 | M1.2–M1.3 | verified |
| `NODE-005` | M2 | M1.2 | partially-implemented |
| `PORT-002` | M2 | M1.3 | verified |
| `PORT-004` | M2 | M1.2 | verified |
| `EDGE-002` | M2 | M1.2–M1.3 | partially-implemented |
| `LIBRARY-001` | M2 | M1.2 | verified |
| `LIBRARY-002` | M2 | M1.2 | partially-implemented |
| `LIBRARY-003` | M4 | M1.2 | partially-implemented |
| `LIBRARY-004` | M2 | M1.2 | verified |
| `LIBRARY-005` | M2 | M1.3 | partially-implemented |
| `EXPORT-003` | M2 | M1 / M1.3 | partially-implemented |
| `SHORTCUT-002` | M2 | M1 / M1.3 | verified |
| `PORT-006` | M4 | M1.2 | partially-implemented |
| `PORT-007` | M4 | M1.2 | partially-implemented |
| `SIGNAL-005` | M3 | M1.2–M1.3 | partially-implemented |
| `SIGNAL-006` | M4 | M1.2 | partially-implemented |
| `EDGE-006` | M3 | M1.2–M1.3 | partially-implemented |
| `PROJECT-014` | M4 | M1.2 | partially-implemented |
| `LIBRARY-006` | M4 | M1.2–M1.3 | partially-implemented |

The M1.4 overlay further refines patch display and anchors, instance annotations, direct mapping, caption display, custom headers, local/portable recovery, animation, and the synthetic lab fixture. The underlying advanced route editing, full signal trace and remaining M2 and M4 deliverables retain their milestones. [Roadmap](08_ROADMAP_AND_MILESTONES.md)
