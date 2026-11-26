# Feature inventory

The [JSON matrix](../data/feature-parity.json) carries entry point, preconditions, interaction, state change, persistence, dependencies, errors, evidence, complexity and acceptance text for every record. [Evidence IDs](25_EVIDENCE_INDEX.md) identify the tested state. For undocumented behavior, the text describes the future test.

## UI

- **UI-001 Landing and editor entry** (OBSERVED, E01,E02). Open the Editor leads to the guest editor.
- **UI-002 Cookie consent banner** (OBSERVED, E01,E06). Decline dismisses the cookie banner in the same browser context.
- **UI-003 Legal and advertising pages** (OBSERVED, E03). Privacy, Terms and Advertise open their observed pages with Back links.
- **UI-004 Feedback form opens** (OBSERVED, E04). Modal offers a type, a message and optional email.
- **UI-005 Feedback submission lifecycle** (BLOCKED, E04,E00). Submit a permitted test message and capture validation and outcome.
- **UI-006 Theme menu** (OBSERVED, E05). Menu displays System, Light and Dark options.
- **UI-007 Apply theme and retain preference** (BLOCKED, E05,E00). Change theme and compare editor colors before and after reload.
- **UI-008 Mobile landing menu trigger** (OBSERVED, E01). Menu trigger appears at phone width.
- **UI-009 Editor responsive drawers and toolbar changes** (OBSERVED, E02,E06). Compare desktop sidebars with off-canvas tablet and phone panels, and reduced phone toolbar.
- **UI-010 Event name editable control** (OBSERVED, E02). Header exposes an input for the event name.

## AUTH

- **AUTH-001 Guest editor access** (OBSERVED, E02). Open /app and see empty canvas with Add Device.
- **AUTH-002 Landing email sign-in and registration controls** (OBSERVED, E01,E07). Sign Up switches visible form mode and email and password fields remain available.
- **AUTH-003 Editor sign-in modal** (OBSERVED, E08). Email sign-in, signup and Google entry appear in modal.
- **AUTH-004 Complete email signup and login** (BLOCKED, E07,E08,E00). Complete sign-up and sign-in and record redirects and validation results.
- **AUTH-005 Google sign-in entry** (OBSERVED, E07,E08). Continue with Google action is visible.
- **AUTH-006 OAuth callback and logout** (BLOCKED, E07,E08,E00). Check return destination, the authenticated state, then logout and reload.
- **AUTH-007 Password recovery** (UNKNOWN, E00). Discover recovery if offered and verify reset flow with an owned inbox.
- **AUTH-008 Guest migration and session continuity** (BLOCKED, E00,E08). Sign in with a guest diagram and compare continuity and conflict options.

## PROJECT

- **PROJECT-001 Empty guest project state** (OBSERVED, E02). Page 1 opens clean with zero devices and zero signals.
- **PROJECT-002 Edit and persist project name** (BLOCKED, E02,E00). Rename a synthetic project and compare immediate and reopened state.
- **PROJECT-003 Add diagram page control** (OBSERVED, E02). Page 1 and an add-page control are visible.
- **PROJECT-004 Page add, rename and reorder outcomes** (DOCUMENTED, E02,E00). Create two pages, double-click rename and drag reorder them, then reopen.
- **PROJECT-005 File menu control** (OBSERVED, E02,E16). FILE is visible with tooltip advertising file actions.
- **PROJECT-006 New and reset from File menu** (BLOCKED, E02,E16,E00). Check reset and new behavior and whether confirmation or recovery is available.
- **PROJECT-007 Open and import local diagram** (BLOCKED, E02,E16,E00). Round-trip a valid synthetic file then verify invalid input leaves current diagram intact.
- **PROJECT-008 Cloud dashboard and project CRUD** (BLOCKED, E09,E00). Create, open, rename, duplicate and delete owned projects using the UI.
- **PROJECT-009 Guest local persistence** (DOCUMENTED, E01,E02,E00). Reload and reopen a synthetic diagram and compare nodes, ports, links and title.
- **PROJECT-010 Guest recovery and offline behavior** (BLOCKED, E00). Interrupt connection, edit, reload, reconnect and record recovery or error feedback.
- **PROJECT-011 Cross-tab conflicts and viewport persistence** (BLOCKED, E00). Compare position, zoom and edits after concurrent changes and a reload.
- **PROJECT-012 Cloud resume and autosave** (BLOCKED, E01,E09,E00). Commit an edit and reopen from a second browser with same owned account.

## CANVAS

- **CANVAS-001 Canvas surface and dotted workspace** (OBSERVED, E02,E06). Empty state renders a workspace with a visible grid and zoom readout.
- **CANVAS-002 Pan, touch pan and boundaries** (BLOCKED, E02,E00). Measure world position during mouse and touch pan and at workspace limits.
- **CANVAS-003 Zoom, reset and fit controls** (OBSERVED, E02). Fit and 100 percent controls and zoom readout are visible.
- **CANVAS-004 Zoom limits, focal point and fit behavior** (BLOCKED, E02,E00). Zoom with wheel and touch and verify limits, focal anchor and final Fit bounds.
- **CANVAS-005 Minimap** (OBSERVED, E02). Map control and minimap are visible.
- **CANVAS-006 Minimap navigation and toggle outcomes** (BLOCKED, E02,E00). Toggle minimap and click or drag its viewport while comparing main view.
- **CANVAS-007 Card sizing controls** (OBSERVED, E02). S, M, L and slider are visible.
- **CANVAS-008 Snap, resize and automatic layout outcomes** (BLOCKED, E02,E00). Measure snapping and card sizes, then run Auto Layout and record changes.
- **CANVAS-009 Auto Layout entry** (OBSERVED, E02). Auto Layout is visible and its tooltip describes signal flow.
- **CANVAS-010 Multiple selection, marquee and group movement** (BLOCKED, E00). Select a subset by box and modifiers, then move it while preserving offsets.
- **CANVAS-011 Context menus, alignment and layering** (UNKNOWN, E00). Find relevant controls by visible UI and record ordering and alignment semantics.
- **CANVAS-012 Edit and Draw modes** (OBSERVED, E02). Toolbar exposes editing and connection-drawing modes.

## NODE

- **NODE-001 Custom device form** (OBSERVED, E10). Form shows code, full name, type, color, capture cards and group fields.
- **NODE-002 Commit, position and move device** (BLOCKED, E10,E00). Add a synthetic camera, move its card and record position within view.
- **NODE-003 Select, rename, modify and delete device** (BLOCKED, E02,E10,E00). Select, edit and delete a synthetic connected node and record graph changes.
- **NODE-004 Duplicate or copy connected device** (UNKNOWN, E00). Duplicate or copy a selection and compare identity and endpoint remapping.
- **NODE-005 Assign device to group and collapse behavior** (BLOCKED, E10,E00). Assign device to a new group if exposed and inspect collapse behavior.

## PORT

- **PORT-001 Port drawing affordance** (DOCUMENTED, E01,E02). Create a cable through Draw with an output and an input.
- **PORT-002 Add, rename, reorder and delete ports** (BLOCKED, E02,E00). Edit an existing port and trace effect on its cable and reports.
- **PORT-003 Port orientation and position rules** (BLOCKED, E00). Capture port geometry, side, order and connected state after resize.
- **PORT-004 Input cardinality and output fan-out** (BLOCKED, E00). Attempt duplicate feeds to an input and distinct fan-out to multiple inputs.
- **PORT-005 Direction, self links and cycles** (BLOCKED, E00). Test input-input, output-output, same physical port, self-device and directed cycle separately.

## SIGNAL

- **SIGNAL-001 Initial signal labels** (OBSERVED, E02). Sidebar displays SDI/video, audio/ref, MADI/talkback and output/program labels.
- **SIGNAL-002 Signal validation panel** (OBSERVED, E11). Open CLEAN and see no issues and a warn-on-unconnected-outputs control.
- **SIGNAL-003 Physical connector versus transport catalog** (BLOCKED, E12,E00). Inventory editable fields and distinguish medium, connector and protocol.
- **SIGNAL-004 Invalid connection and warning rules** (BLOCKED, E11,E00). Attempt incompatible and duplicate links and record reject, accept or warn outcomes.

## EDGE

- **EDGE-001 Create and inspect connections** (DOCUMENTED, E01,E02,E00). Wire two ports then inspect edge metadata and visible states.
- **EDGE-002 Select, label, reconnect or delete a connection** (BLOCKED, E00). Observe selection, label editing and reconnection or deletion with undo.
- **EDGE-003 Trace control** (OBSERVED, E02). TRACE appears and empty tooltip describes no connections.
- **EDGE-004 Trace behavior on populated graph** (BLOCKED, E02,E00). Activate trace for selected edge or device and inspect downstream or upstream highlights.

## ROUTE

- **ROUTE-001 Orthogonal auto-routing** (DOCUMENTED, E01,E00). Measure segments at horizontal, vertical and diagonal placement.
- **ROUTE-002 Obstacle avoidance and clearance** (DOCUMENTED, E01,E00). Move obstacle through route and measure detour and clearance.
- **ROUTE-003 Reroute while dragging and after release** (DOCUMENTED, E01,E00). Compare path in-flight and after mouse up.
- **ROUTE-004 Manual segment drag handles** (DOCUMENTED, E01,E00). Move a segment then compare route, endpoint anchoring and handle states.
- **ROUTE-005 Crossings, lanes and overlap** (BLOCKED, E00). Measure shared lengths, separation, overpasses and ordering.
- **ROUTE-006 Waypoint persistence and invalidation** (BLOCKED, E00). Move endpoints and obstacles, save and reopen to check pins and conflicts.
- **ROUTE-007 Difficult geometry fallback** (BLOCKED, E00). Check reversed ports, blocked gaps and overlaps for deterministic behavior.

## LIBRARY

- **LIBRARY-001 Library tab and search affordance** (OBSERVED, E12). Tab shows search field plus save-selected and refresh controls.
- **LIBRARY-002 Catalog access in tested browser** (OBSERVED, E12). Open Library and confirm whether results load after the request completes.
- **LIBRARY-003 Catalog size and device coverage** (DOCUMENTED, E01,E12,E00). Compare curated sample categories and template data against product claims.
- **LIBRARY-004 Template browse, filter and insert** (BLOCKED, E12,E00). Search by category, model and manufacturer, then insert an item and inspect its port instances.
- **LIBRARY-005 Save selected device and reuse template** (BLOCKED, E12,E00). Save a template, modify its source instance and confirm later insert behavior.

## EXPORT

- **EXPORT-001 PNG and PDF controls** (OBSERVED, E02). PNG and PDF actions and help titles are visible.
- **EXPORT-002 PNG and PDF files and rendering behavior** (BLOCKED, E01,E02,E00). Export two zoom states and assert file type, clipping, bounds and path/text fidelity.
- **EXPORT-003 SVG, JSON or other local file formats** (UNKNOWN, E02,E00). Inventory exposed formats through the normal File menu.
- **EXPORT-004 Report tabs and empty state** (OBSERVED, E13). Dialog offers cable schedule, BOM, patch list and label tabs plus CSV and PDF actions.
- **EXPORT-005 Report contents and downloads** (BLOCKED, E13,E00). Download each offered report and reconcile row counts and endpoint names.

## SHARE

- **SHARE-001 Guest share sign-in gate** (OBSERVED, E09). Cloud Diagrams prompt offers sign-in and sign-up.
- **SHARE-002 Read-only link and viewer capabilities** (DOCUMENTED, E01,E09,E00). Create link and view in a signed-out context, checking navigation and edit affordances.
- **SHARE-003 Share expiration, revocation, live versus snapshot** (BLOCKED, E09,E00). Edit source, re-open shared view, revoke link and verify expired or revoked states.

## SHORTCUT

- **SHORTCUT-001 Undo and redo tooltip keys** (OBSERVED, E02). Tooltips identify Ctrl+Z and Ctrl+Y.
- **SHORTCUT-002 Undo and redo behavior and focus** (BLOCKED, E02,E00). Use keyboard and toolbar, then verify text field and graph history are independent.
- **SHORTCUT-003 Delete, Escape, duplicate, copy and select-all** (UNKNOWN, E00). Run each key in canvas, input and modal contexts and record resulting state.
- **SHORTCUT-004 Modifier keys, arrows and mouse buttons** (UNKNOWN, E00). Check selection and panning modifiers while respecting browser-reserved keys.
