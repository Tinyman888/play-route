# Models and serialization

## Reference boundary

The empty guest app displays an event title, a Page 1 tab, an empty workspace, device and signal counts, a validation state and separate sidebar and inspector areas. Only consent-key metadata was seen after the banner action. The sampled browser storage does not reveal the document shape. E02, E06, E10.

## Independent models

| Entity | Identity and ownership | State and invariants |
| --- | --- | --- |
| User | Opaque UUID linked to identity-provider subject | Account status is distinct from per-project role. Email remains private |
| Project | Opaque UUID scoped to an owner or org | Title, ordered pages, revision and timestamps. Every page ID unique |
| ProjectVersion | Project ID and monotonically increasing revision | Immutable schema-versioned snapshot or append-log checkpoint plus digest |
| Page and group | Stable IDs within project | Page-scoped device and cable sets, with explicit group references and ordered presentation |
| EquipmentTemplate | Stable ID and version pair | Brand, model, category, provenance and port prototypes. Review states gate catalog publication |
| EquipmentInstance | UUID, owning page | Template revision reference optional. Geometry, short name, full name, roles and cloned port IDs |
| Port | UUID unique within project | Parent device, ordered placement, direction, connector, capabilities and optional cardinality |
| Connection | UUID, owning page | Two existing endpoint IDs, resolved capability, user label and manual routing intent |
| SignalType | Stable domain key | Human name and physical media/transport/profile separation |
| RoutingWaypoint | ID within connection | Ordered world-space anchors. A pin stays identifiable if temporarily invalid |
| CanvasViewport | User/session and page | Translation in CSS pixels, zoom and view preferences. Persistence per user |
| UserPreferences | User or local profile | Theme, snapping, units, accessibility, keyboard options |
| ShareLink | IDs for project and policy | Hashed random token, display revision binding, expiry and revocation |

[JSON Schema](../data/schemas/topology.schema.json) defines these wire shapes. The schema validates a fixture bundle. Runtime checks additionally enforce referential integrity, endpoint compatibility, unique IDs and monotonic revisions.

Each portable document carries `schemaVersion`; migrations are sequential and pure. Validate size and depth before parsing imported resource content. Maintain stable IDs across migrations and fail with a precise error on unsupported future versions. Import into a draft, validate cross-references, then commit atomically. Undo history, active selection, cached paths and cloud credentials are transient or separately scoped. Persist user-authored route constraints, never only a cached polyline.
