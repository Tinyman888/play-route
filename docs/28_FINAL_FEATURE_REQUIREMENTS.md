# Final feature requirements

**101 proposed requirements.** Reviewed all 84 Phase 1 candidates, carried 83 into the independent scope, excluded 1 and added 18 broadcast or usability requirements. Each row's behavior and acceptance criteria define the independent application. Historical labels and evidence IDs remain in the [unchanged Phase 1 matrix](21_FEATURE_PARITY_MATRIX.md). The [machine-readable matrix](../data/product-requirements.json) preserves those labels as provenance.

| Milestone | Proposed requirements |
| --- | ---: |
| M1 | 26 |
| M2 | 32 |
| M3 | 12 |
| M4 | 15 |
| M6 | 16 |

The integration dependencies identify the other behavior a feature uses or must interoperate with. They can be reciprocal. Build sequencing follows the [milestone plan](33_PHASE_2_BUILD_PLAN.md). Acceptance applies with prerequisite workflows enabled. The [product specification](27_INDEPENDENT_PRODUCT_SPECIFICATION.md) defines shared graph, identity, safety limits and file contracts. The [release gates](34_TESTING_AND_RELEASE_GATES.md) give independent test fixtures and release evidence.

## Requirement index

The owner-approved foundation applies to these requirements. AUTH-001 and local project, recovery, import and basic export flows remain free of authentication or entitlement checks, including after sign-out or subscription expiry. PROJECT-010 is the offline baseline for the browser and installable PWA. UI-006, UI-007 and UI-009 follow the approved Professional & Technical direction. Commercial extensions and Windows packaging are tracked separately. [Product foundation](35_PRODUCT_FOUNDATION.md) · [Business model](37_BUSINESS_MODEL.md) · [Infrastructure plan](38_INFRASTRUCTURE_PLAN.md)

| ID | Requirement | Decision | Milestone | Phase 1 status |
| --- | --- | --- | --- | --- |
| [UI-001](#ui-001) | Open a project from the home page | Included | M1 | Confirmed available |
| [UI-002](#ui-002) | Optional analytics and consent banner | Excluded | — | Confirmed available |
| [UI-003](#ui-003) | Product terms, privacy and help links | Included | M1 | Confirmed available |
| [UI-004](#ui-004) | Feedback composer | Included | M6 | Confirmed available |
| [UI-005](#ui-005) | Send feedback | Included | M6 | Blocked |
| [UI-006](#ui-006) | Select System, Light or Dark | Included | M1 | Confirmed available |
| [UI-007](#ui-007) | Persist and apply theme | Included | M1 | Blocked |
| [UI-008](#ui-008) | Phone home navigation | Included | M1 | Confirmed available |
| [UI-009](#ui-009) | Responsive editor, panels and toolbar | Included | M1 | Confirmed available |
| [UI-010](#ui-010) | Project title field | Included | M1 | Confirmed available |
| [AUTH-001](#auth-001) | Account-free editor | Included | M1 | Confirmed available |
| [AUTH-002](#auth-002) | Email authentication entry from Home | Included | M6 | Confirmed available |
| [AUTH-003](#auth-003) | Sign-in from inside the editor | Included | M6 | Confirmed available |
| [AUTH-004](#auth-004) | Email registration, verification and sign-in | Included | M6 | Authentication required |
| [AUTH-005](#auth-005) | Google OAuth entry | Included | M6 | Confirmed available |
| [AUTH-006](#auth-006) | OAuth callback, sign-out and expiry | Included | M6 | Authentication required |
| [AUTH-007](#auth-007) | Password reset and recoverable errors | Included | M6 | Not yet investigated |
| [AUTH-008](#auth-008) | Move guest drafts to an account and resume | Included | M6 | Authentication required |
| [PROJECT-001](#project-001) | New blank guest project | Included | M1 | Confirmed available |
| [PROJECT-002](#project-002) | Rename and retain project name | Included | M1 | Blocked |
| [PROJECT-003](#project-003) | Create diagram page | Included | M1 | Confirmed available |
| [PROJECT-004](#project-004) | Rename, reorder, duplicate and delete pages | Included | M2 | Documented behavior |
| [PROJECT-005](#project-005) | Project and File commands | Included | M1 | Confirmed available |
| [PROJECT-006](#project-006) | New draft, reopen and clear project | Included | M2 | Blocked |
| [PROJECT-007](#project-007) | Validate and import portable diagrams | Included | M2 | Blocked |
| [PROJECT-008](#project-008) | Cloud project dashboard and lifecycle | Included | M6 | Authentication required |
| [PROJECT-009](#project-009) | Local transactions and durable saves | Included | M1 | Documented behavior |
| [PROJECT-010](#project-010) | Recover and edit offline | Included | M2 | Blocked |
| [PROJECT-011](#project-011) | Cross-tab edits and saved view state | Included | M2 | Blocked |
| [PROJECT-012](#project-012) | Cloud autosave and revision conflicts | Included | M6 | Authentication required |
| [CANVAS-001](#canvas-001) | Page-scoped infinite canvas | Included | M1 | Confirmed available |
| [CANVAS-002](#canvas-002) | Pan by pointer, keyboard and touch | Included | M1 | Blocked |
| [CANVAS-003](#canvas-003) | Zoom, fit and reset controls | Included | M1 | Confirmed available |
| [CANVAS-004](#canvas-004) | Coordinate transforms and zoom limits | Included | M1 | Blocked |
| [CANVAS-005](#canvas-005) | Minimap and view rectangle | Included | M2 | Confirmed available |
| [CANVAS-006](#canvas-006) | Minimap navigation and visibility | Included | M2 | Blocked |
| [CANVAS-007](#canvas-007) | Card density controls | Included | M2 | Confirmed available |
| [CANVAS-008](#canvas-008) | Snap, resize and layout preview | Included | M2 | Blocked |
| [CANVAS-009](#canvas-009) | Auto Layout command | Included | M2 | Confirmed available |
| [CANVAS-010](#canvas-010) | Multi-select, marquee and drag selection | Included | M2 | Blocked |
| [CANVAS-011](#canvas-011) | Context actions, alignment and layering | Included | M2 | Not yet investigated |
| [CANVAS-012](#canvas-012) | Select, connect and inspect modes | Included | M1 | Confirmed available |
| [NODE-001](#node-001) | Custom equipment creation | Included | M2 | Confirmed available |
| [NODE-002](#node-002) | Place and move a device | Included | M1 | Blocked |
| [NODE-003](#node-003) | Inspect, rename, alter and delete devices | Included | M2 | Blocked |
| [NODE-004](#node-004) | Copy, paste and duplicate a connected selection | Included | M2 | Not yet investigated |
| [NODE-005](#node-005) | Group, lock and collapse devices | Included | M2 | Blocked |
| [PORT-001](#port-001) | Start and complete a cable from a port | Included | M1 | Documented behavior |
| [PORT-002](#port-002) | Edit, reorder and remove ports | Included | M2 | Blocked |
| [PORT-003](#port-003) | Stable port sides, anchors and display order | Included | M1 | Blocked |
| [PORT-004](#port-004) | Capacity, occupancy and fan-out | Included | M2 | Blocked |
| [PORT-005](#port-005) | Direction, local loopbacks and cycles | Included | M1 | Blocked |
| [SIGNAL-001](#signal-001) | Signal domains and visual legend | Included | M1 | Confirmed available |
| [SIGNAL-002](#signal-002) | Live validation and commissioning queue | Included | M2 | Confirmed available |
| [SIGNAL-003](#signal-003) | Connector and transport capability model | Included | M1 | Blocked |
| [SIGNAL-004](#signal-004) | Connection validation and explanations | Included | M1 | Blocked |
| [EDGE-001](#edge-001) | Create and inspect a connection | Included | M1 | Documented behavior |
| [EDGE-002](#edge-002) | Edit, reconnect or delete a cable | Included | M2 | Blocked |
| [EDGE-003](#edge-003) | Trace command and scope selection | Included | M3 | Confirmed available |
| [EDGE-004](#edge-004) | Trace through modeled signal paths | Included | M3 | Blocked |
| [ROUTE-001](#route-001) | Deterministic orthogonal auto-routing | Included | M3 | Documented behavior |
| [ROUTE-002](#route-002) | Obstacle clearance and detours | Included | M3 | Documented behavior |
| [ROUTE-003](#route-003) | Incremental rerouting on edits and drag | Included | M3 | Documented behavior |
| [ROUTE-004](#route-004) | Drag cable segments and add waypoints | Included | M3 | Documented behavior |
| [ROUTE-005](#route-005) | Crossing costs and parallel lane allocation | Included | M3 | Blocked |
| [ROUTE-006](#route-006) | Durable ordered waypoints and pinned segments | Included | M3 | Blocked |
| [ROUTE-007](#route-007) | Bounded route search and diagnostics | Included | M3 | Blocked |
| [LIBRARY-001](#library-001) | Equipment library and keyboard search | Included | M2 | Confirmed available |
| [LIBRARY-002](#library-002) | Cached catalog and retry states | Included | M2 | Unavailable in tested context |
| [LIBRARY-003](#library-003) | Launch catalog workflow coverage | Included | M4 | Documented behavior |
| [LIBRARY-004](#library-004) | Browse and preview template before insert | Included | M2 | Blocked |
| [LIBRARY-005](#library-005) | Create personal template from selected device | Included | M2 | Blocked |
| [EXPORT-001](#export-001) | Export PNG and PDF action | Included | M4 | Confirmed available |
| [EXPORT-002](#export-002) | World-bounds PNG and vector PDF | Included | M4 | Blocked |
| [EXPORT-003](#export-003) | Portable project JSON and standalone SVG | Included | M2 | Not yet investigated |
| [EXPORT-004](#export-004) | Reports workspace and empty states | Included | M4 | Confirmed available |
| [EXPORT-005](#export-005) | CSV/PDF report contents and filenames | Included | M4 | Blocked |
| [SHARE-001](#share-001) | Guest share entry with local alternatives | Included | M6 | Confirmed available |
| [SHARE-002](#share-002) | Read-only link viewer | Included | M6 | Documented behavior |
| [SHARE-003](#share-003) | Expiry, revocation and live/pinned share mode | Included | M6 | Authentication required |
| [SHORTCUT-001](#shortcut-001) | Keyboard help and shortcut hints | Included | M2 | Confirmed available |
| [SHORTCUT-002](#shortcut-002) | Transactional undo and redo | Included | M2 | Blocked |
| [SHORTCUT-003](#shortcut-003) | Delete, Escape, copy, paste, duplicate and select all | Included | M2 | Not yet investigated |
| [SHORTCUT-004](#shortcut-004) | Arrow movement, gesture modifiers and keyboard alternatives | Included | M2 | Not yet investigated |
| [PORT-006](#port-006) | Configurable physical I/O and capture profiles | Added | M4 | Independent addition |
| [PORT-007](#port-007) | Chassis slots and modular I/O | Added | M4 | Independent addition |
| [SIGNAL-005](#signal-005) | Physical cables, logical flows and carriage bindings | Added | M3 | Independent addition |
| [SIGNAL-006](#signal-006) | Timecode, tally and synchronization | Added | M4 | Independent addition |
| [SIGNAL-007](#signal-007) | IP, VLAN and capacity planning metadata | Added | M4 | Independent addition |
| [SIGNAL-008](#signal-008) | Patch panel continuity and cable termination | Added | M4 | Independent addition |
| [EDGE-005](#edge-005) | Cable naming, numbering, stock and length | Added | M2 | Independent addition |
| [EDGE-006](#edge-006) | Declared internal signal path mappings | Added | M3 | Independent addition |
| [EDGE-007](#edge-007) | Paired off-page connectors | Added | M3 | Independent addition |
| [EDGE-008](#edge-008) | Cable commissioning status and verification history | Added | M4 | Independent addition |
| [PROJECT-013](#project-013) | Version history and safe restore | Added | M6 | Independent addition |
| [PROJECT-014](#project-014) | Start from reusable project templates | Added | M4 | Independent addition |
| [CANVAS-013](#canvas-013) | Annotations, zones and structured legends | Added | M2 | Independent addition |
| [LIBRARY-006](#library-006) | Catalog governance, versions and explicit upgrades | Added | M4 | Independent addition |
| [EXPORT-006](#export-006) | Print individual cable labels and label sheets | Added | M4 | Independent addition |
| [EXPORT-007](#export-007) | Network flow inventory and unresolved issue report | Added | M4 | Independent addition |
| [SHARE-004](#share-004) | Invite authenticated project members | Added | M6 | Independent addition |
| [UI-011](#ui-011) | Command palette, accessible command search and inline help | Added | M2 | Independent addition |

## Detailed requirements

### UI-001

**Open a project from the home page** · M1 · G1

- **Decision.** Provide a stable first entry for field users.
- **Interaction and state.** Open editor starts a new local draft or opens an explicit recent project, and the browser back action returns to Home.
- **Validation and edge cases.** Give existing local drafts a stable ID and show last edit time. A blocked store opens a recoverable in-memory session with a recovery download once the project contains edits.
- **Acceptance.** Fresh profile opens a canvas in two clicks or fewer. Reopen from Recent and compare project ID and title. Deny storage and check the persistence warning.
- **Integration dependencies.** AUTH-001, PROJECT-001.
- **Risk.** A recent shortcut could reopen the wrong event on a shared laptop.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E01,E02).

### UI-002

**Optional analytics and consent banner** · Excluded · G7

- **Decision.** Exclude the banner from launch scope because the product ships without optional analytics.
- **Interaction and state.** Home and editor open directly. Essential local session and preference storage is described in Privacy.
- **Validation and edge cases.** Maintain clear disclosure for essential storage. If an optional analytics proposal is ever considered, establish its purpose, data handling and consent requirements before enabling it.
- **Acceptance.** Record app requests in a fresh guest session. Observe zero analytics requests, analytics storage keys or banner blocking the workspace.
- **Integration dependencies.** UI-003.
- **Risk.** Adding a vendor widget can silently introduce trackers.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E01,E06).

### UI-003

**Product terms, privacy and help links** · M1 · G1

- **Decision.** Give organizations the policies they need to assess the tool.
- **Interaction and state.** Open own Terms, Privacy and Help from Home and Project, then return with draft still open. Product launch scope excludes an advertising page.
- **Validation and edge cases.** Show version date and operator contact. Launch docs must describe guest storage, cloud deletion, link scope and any optional processing.
- **Acceptance.** Open each link from desktop and phone without sign-in. Return and confirm the current project ID and selected page persist.
- **Integration dependencies.** UI-001.
- **Risk.** Policy text can drift from actual retention or runtime behavior.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E03).

### UI-004

**Feedback composer** · M6 · G6

- **Decision.** Let users report drawing issues during a project.
- **Interaction and state.** Help opens a dialog with category, description and optional reply address. Close dirty draft with Keep editing or Discard.
- **Validation and edge cases.** Description 10–2,000 Unicode characters. Show a preview for any screenshot or diagnostics that the user explicitly adds. Start without attachments.
- **Acceptance.** Enter category and text, cancel a discard, then close and restore focus to Feedback without sending.
- **Integration dependencies.** UI-011.
- **Risk.** Automatic diagnostic attachment could expose production plans.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E04).

### UI-005

**Send feedback** · M6 · G6

- **Decision.** Give the support team a reproducible, opt-in channel.
- **Interaction and state.** Preview then send. Show Sending, Received, Retry or Rate limited. Preserve draft across recoverable failures and clear only after receipt.
- **Validation and edge cases.** Validate optional address. Reuse submission ID on retry. Exclude graph, path, secrets and unapproved attachment metadata from the request.
- **Acceptance.** Simulate timeout then retry. Exactly one support record exists and payload has only confirmed fields. Invalid address stays local.
- **Integration dependencies.** UI-004.
- **Risk.** Repeated retries or unauthenticated spam can overload support.
- **Provenance.** Phase 1 BLOCKED, Blocked (E04,E00).

### UI-006

**Select System, Light or Dark** · M1 · G1

- **Decision.** Keep diagrams readable in control rooms and rehearsal spaces.
- **Interaction and state.** Preferences opens a labeled radio menu with System, Light and Dark. Escape returns focus to the trigger.
- **Validation and edge cases.** System resolves OS color scheme. A theme change cannot modify project geometry or a frozen export.
- **Acceptance.** Keyboard-select each mode, observe correct visual mode and checked state, and assert zero project revisions created.
- **Integration dependencies.** UI-001.
- **Risk.** System notifications and explicit preferences can conflict.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E05).

### UI-007

**Persist and apply theme** · M1 · G1

- **Decision.** Keep a consistent workspace between sessions.
- **Interaction and state.** Apply immediately, save per-browser preference, restore before first paint. System follows OS changes while the tab runs.
- **Validation and edge cases.** On legacy or corrupt value use System. Cloud sync does not override local theme. Export has an explicit independent color preset.
- **Acceptance.** Restart in Dark and compare first rendered frame. Change simulated OS palette and verify only System follows it.
- **Integration dependencies.** UI-006, PROJECT-009.
- **Risk.** Theme flash can distract and print contrast can regress.
- **Provenance.** Phase 1 BLOCKED, Blocked (E05,E00).

### UI-008

**Phone home navigation** · M1 · G1

- **Decision.** Make guest editing reachable on small screens.
- **Interaction and state.** Menu button toggles a focus-managed navigation sheet. Selection closes it and back restores the previous route.
- **Validation and edge cases.** After resize to desktop close the sheet and preserve an appropriate focus target. Keep editor action independently visible.
- **Acceptance.** At 390 CSS px, open and dismiss by Escape and touch. Tab reaches every link and no horizontal page scroll appears.
- **Integration dependencies.** UI-001.
- **Risk.** Inline layout can overflow on localized titles.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E01).

### UI-009

**Responsive editor, panels and toolbar** · M1 · G1

- **Decision.** Keep touch review and field edits practical.
- **Interaction and state.** Desktop provides docked toolbox and inspector, tablet collapses one or both, phone shows a canvas and one panel at a time. Toolbar overflow retains action labels.
- **Validation and edge cases.** All required editor actions remain reachable with pointer or keyboard. Gesture owns only canvas input. Respect safe areas, text zoom and reduced motion.
- **Acceptance.** At 390, 768 and 1440 CSS px, add a node, connect by tap or keyboard, inspect a cable and change pages without clipping or losing edits.
- **Integration dependencies.** CANVAS-001, CANVAS-012.
- **Risk.** Drawer occlusion or small targets can block port selection.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02,E06).

### UI-010

**Project title field** · M1 · G1

- **Decision.** Keep event identifiers easy to find and alter.
- **Interaction and state.** Click label or choose Rename from Project. Enter or Save commits. Escape restores previous title; invalid blur keeps editor open.
- **Validation and edge cases.** Trim and use 1–120 characters. Default Untitled project. Viewer renders plain read-only title. Title never changes identity.
- **Acceptance.** Rename event, switch pages, reload and reopen by project ID. Assert one change in history and no revision on Escape.
- **Integration dependencies.** PROJECT-002.
- **Risk.** Header inline edits could blur accidentally and commit invalid text.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### AUTH-001

**Account-free editor** · M1 · G1

- **Decision.** Enable offline production and first-use evaluation.
- **Interaction and state.** Open editor as guest, work on local drafts, then optionally attach to cloud via a separate action.
- **Validation and edge cases.** First load may require connectivity. Cached shell opens offline after installation. Guest operations rely only on browser storage and remain in local mode on auth errors.
- **Acceptance.** In a signed-out browser open and edit a draft with zero auth calls. After M2 caching, repeat offline and export the project.
- **Integration dependencies.** PROJECT-001, PROJECT-009.
- **Risk.** Quota or private browsing can make persistence unavailable.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### AUTH-002

**Email authentication entry from Home** · M6 · G6

- **Decision.** Provide direct access for returning users and team onboarding.
- **Interaction and state.** Sign in, create account and reset password routes preserve safe return intent. Signing out from Home clears session UI.
- **Validation and edge cases.** Same-origin allowlisted return locations only. Back restores Home without replaying a submit. Email whitespace normalized; password is left as typed.
- **Acceptance.** Navigate Home → Sign in → Create account → Back. Assert safe route recovery and ignore an external return URL.
- **Integration dependencies.** AUTH-004, AUTH-007.
- **Risk.** Different entry points can implement inconsistent validation.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E01,E07).

### AUTH-003

**Sign-in from inside the editor** · M6 · G6

- **Decision.** Let a guest adopt cloud features without losing work.
- **Interaction and state.** Cloud action opens sign-in panel. Cancel returns to the same selection. Success resumes the requested operation after its confirmation, when required.
- **Validation and edge cases.** Flush local draft or surface recovery before leaving. Auth state is distinct from project sync. Cloud writes require explicit intent.
- **Acceptance.** With an unsaved cable preview, open and cancel sign-in. Committed graph remains intact. On success, prompt before uploading a guest draft.
- **Integration dependencies.** AUTH-004, AUTH-008, PROJECT-009.
- **Risk.** Provider navigation can interrupt drag or autosave.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E08).

### AUTH-004

**Email registration, verification and sign-in** · M6 · G6

- **Decision.** Provide account recovery and ownership for cloud projects.
- **Interaction and state.** Email/password signup creates a verification-pending flow. Verification permits sign-in. Show generic failure and password show/hide. Support resend cooldown.
- **Validation and edge cases.** Owner-approved password policy with baseline 12–128 characters and rate limits. Prevent account enumeration in public error messages. Expired verification offers resend.
- **Acceptance.** In the test provider, verify pending → verified → signed-in. Fail wrong-password and unverified login, preserve draft and return intent.
- **Integration dependencies.** PROJECT-008.
- **Risk.** Verification delivery and throttling can block onboarding.
- **Provenance.** Phase 1 BLOCKED, Authentication required (E07,E08,E00).

### AUTH-005

**Google OAuth entry** · M6 · G6

- **Decision.** Reduce account setup friction for eligible teams.
- **Interaction and state.** Show Google only when configured. Starting sign-in records provider and return intent and then opens consent.
- **Validation and edge cases.** Use PKCE with fresh state and an allowlisted callback. Cancel or provider denial restores previous workspace. Enable after owner approves the provider.
- **Acceptance.** Run consent success, cancel and absent-config cases with an isolated test client. Assert one entry and correct return to the initial draft.
- **Integration dependencies.** AUTH-004, AUTH-006.
- **Risk.** Provider setup and organizational policy vary by customer.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E07,E08).

### AUTH-006

**OAuth callback, sign-out and expiry** · M6 · G6

- **Decision.** Give account owners predictable session boundaries.
- **Interaction and state.** Resolve pending sign-in once. Sign-out clears account data from active views and other tabs, then returns to Guest. Expiry pauses sync and offers sign-in.
- **Validation and edge cases.** Reject reused/mismatched auth state. Scope cloud caches to account; discuss queued local changes before sign-out and clear private viewer data.
- **Acceptance.** Two tabs sign out from one. Other tab pauses sync promptly and reopening cannot display the previous account cloud list.
- **Integration dependencies.** AUTH-004, AUTH-008, PROJECT-011.
- **Risk.** Cross-tab expiry can accidentally send operations under the wrong user.
- **Provenance.** Phase 1 BLOCKED, Authentication required (E07,E08,E00).

### AUTH-007

**Password reset and recoverable errors** · M6 · G6

- **Decision.** Support regain of access while offline drafts stay intact.
- **Interaction and state.** A reset request yields a generic response. Single-use reset opens new password form, then redirects to sign-in.
- **Validation and edge cases.** Handle expired, duplicate or already used links; throttle sends. Preserve guest draft and avoid exposing existing account status.
- **Acceptance.** Complete reset once, reject token reuse, and confirm old password fails. Compare nonexistent-account and existing-account responses.
- **Integration dependencies.** AUTH-004.
- **Risk.** Mail and browser-link settings can break deep-link return.
- **Provenance.** Phase 1 UNKNOWN, Not yet investigated (E00).

### AUTH-008

**Move guest drafts to an account and resume** · M6 · G6

- **Decision.** Keep local engineering work under user control.
- **Interaction and state.** After sign-in offer Keep local or Copy to Cloud for selected drafts. Show progress, cloud copy ID and retry after failure. Keep local copy until user deletes it.
- **Validation and edge cases.** Source draft never overwritten by an account project. Key retries by local draft ID plus operation ID. Purge account-scoped caches after account switch.
- **Acceptance.** Copy two drafts, interrupt after first, retry and observe exactly two cloud projects and two intact local originals.
- **Integration dependencies.** AUTH-004, PROJECT-009, PROJECT-012.
- **Risk.** Account changes and duplicated migration requests can fork drafts incorrectly.
- **Provenance.** Phase 1 BLOCKED, Authentication required (E00,E08).

### PROJECT-001

**New blank guest project** · M1 · G1

- **Decision.** Provide a working baseline when no recent plan exists.
- **Interaction and state.** Start with Untitled project, one Page 1, default viewport and first-device actions. Commit local initial snapshot once.
- **Validation and edge cases.** Keep at least one page. Empty diagrams support open, save, view and export. Do not create a draft on every reload.
- **Acceptance.** Open fresh browser, inspect zero nodes and cables, switch away and reload to the same project ID, then add one device.
- **Integration dependencies.** PROJECT-009.
- **Risk.** Racing first tabs can create duplicate default drafts.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### PROJECT-002

**Rename and retain project name** · M1 · G1

- **Decision.** Keep project lists and export filenames aligned with event names.
- **Interaction and state.** Rename via Project or header; update header and list immediately after commit and persist one revision.
- **Validation and edge cases.** Allow duplicate titles across projects. Whitespace-only invalid, escape cancels, export sanitizes filenames independently.
- **Acceptance.** Set a 120-character Unicode title and reopen locally and from portable export. Invalid 121 characters preserve old title.
- **Integration dependencies.** PROJECT-001, PROJECT-009.
- **Risk.** Boundaries differ between UI input, JSON and cloud storage.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### PROJECT-003

**Create diagram page** · M1 · G1

- **Decision.** Separate venues, trucks, system domains or backup paths.
- **Interaction and state.** New page creates an empty scene with default view, unique ID and editable default name, then selects it.
- **Validation and edge cases.** At most 50 pages per project at launch. Default name is first free Page number. Reject add when project is read-only.
- **Acceptance.** Create Page 2 from Page 1, enter data on both, switch back and confirm each scene and viewport remain intact.
- **Integration dependencies.** PROJECT-001, PROJECT-004.
- **Risk.** Per-page editor state can leak into another page.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### PROJECT-004

**Rename, reorder, duplicate and delete pages** · M2 · G2

- **Decision.** Support multipage documentation with reliable references.
- **Interaction and state.** Provide pointer and keyboard reorder. Rename preserves ID. Duplicate clones internal items. Delete previews cross-page impact, then commits once and chooses adjacent page.
- **Validation and edge cases.** Names unique per project after trim/case-fold, 1–80 characters. Protect final page. Explicitly prompt to remove paired off-page references or cancel.
- **Acceptance.** Reorder with keyboard, duplicate a connected page, reject last-page delete, then undo another page's deletion and compare its elements and portal links.
- **Integration dependencies.** PROJECT-001, EDGE-007, SHORTCUT-002.
- **Risk.** Page cloning can duplicate portal or cable identifiers.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E02,E00).

### PROJECT-005

**Project and File commands** · M1 · G1

- **Decision.** Make file actions discoverable under pressure.
- **Interaction and state.** Menu lists New, Open/import, Save, duplicate, export and trusted recovery items. Shortcuts shown beside applicable actions.
- **Validation and edge cases.** Disable read-only mutations with a reason. Restore focus on dismiss. Browser file picker requires user action.
- **Acceptance.** Open menu by keyboard and pointer, verify actions available for guest and viewer, and dismiss without resetting workspace.
- **Integration dependencies.** PROJECT-006, PROJECT-007.
- **Risk.** Hidden command routing could bypass viewer restrictions.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02,E16).

### PROJECT-006

**New draft, reopen and clear project** · M2 · G2

- **Decision.** Support show turnover and reusable blank workspaces.
- **Interaction and state.** New makes a separate local draft. Open lists saved/recent projects. Clear Project previews affected pages and empties after confirmation, with an undo checkpoint.
- **Validation and edge cases.** Preserve previous drafts on New. Clear retains project identity and one empty page. Save failure prompts recovery export before destructive commit.
- **Acceptance.** Create/edit two drafts and reopen each. Cancel Clear, then confirm and undo. No cross-project state changes.
- **Integration dependencies.** PROJECT-001, PROJECT-009, SHORTCUT-002.
- **Risk.** A reset could accidentally delete the only local recovery copy.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E16,E00).

### PROJECT-007

**Validate and import portable diagrams** · M2 · G2

- **Decision.** Allow handoff and offline backups.
- **Interaction and state.** Choose .btopo.json, preflight in a worker, preview schema, title and counts, then create new local project with fresh project ID.
- **Validation and edge cases.** Cap 20 MiB UTF-8 before parse. Bound resources, migrate supported versions, reject future or invalid graph with paths. Require explicit replacement if added later.
- **Acceptance.** Round-trip a six-device fixture, reject dangling ports, oversized file and future version. Current project digest remains identical on failure.
- **Integration dependencies.** EXPORT-003, PROJECT-009.
- **Risk.** Malicious or malformed files can exhaust memory or create invalid state.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E16,E00).

### PROJECT-008

**Cloud project dashboard and lifecycle** · M6 · G6

- **Decision.** Store and resume production plans across workstations.
- **Interaction and state.** Authenticated list filters/sorts owned and member projects. Create, open, rename, duplicate, trash, restore or permanently delete according to role.
- **Validation and edge cases.** Stable cursor pagination, bounded list, row membership enforced, trash retention default 30 days subject to owner decision. Permanent delete confirms and revokes shares.
- **Acceptance.** As two accounts, test role matrix and 101-item pagination without duplicates. Trash and restore preserve diagrams, permanent delete removes viewer access.
- **Integration dependencies.** AUTH-004, PROJECT-012, SHARE-004.
- **Risk.** Storage and share deletion can diverge after partial failure.
- **Provenance.** Phase 1 BLOCKED, Authentication required (E09,E00).

### PROJECT-009

**Local transactions and durable saves** · M1 · G1

- **Decision.** Keep critical edits recoverable through disconnects.
- **Interaction and state.** Commit a graph command, update revision and persist editor state in one IndexedDB transaction. Show Saving until the transaction commits.
- **Validation and edge cases.** Persist graph checkpoint, history checkpoint and outbox atomically where applicable. Quota failure goes to recovery mode while memory state is retained.
- **Acceptance.** Kill browser after commit and restore last committed revision. Inject quota error and export the in-memory draft. Confirm failure never shows Saved.
- **Integration dependencies.** PROJECT-001.
- **Risk.** Multi-tab writes and quota eviction can lose unsaved work.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E02,E00).

### PROJECT-010

**Recover and edit offline** · M2 · G2

- **Decision.** Support venue networks with intermittent connectivity.
- **Interaction and state.** Previously cached app opens local drafts offline. Edits accumulate in local storage. Reconnect resumes queued cloud pushes if authenticated.
- **Validation and edge cases.** Keep old and new shell versions compatible with stored schema. Pause cloud operations while auth is stale. Show memory-only recovery if store unavailable.
- **Acceptance.** Install, disable network, add 20 edits and reload. Reconnect, observe each operation applied once and state marked synchronized.
- **Integration dependencies.** AUTH-001, PROJECT-009, PROJECT-012.
- **Risk.** Service worker updates could open an incompatible draft version.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### PROJECT-011

**Cross-tab edits and saved view state** · M2 · G2

- **Decision.** Avoid overwrites from side-by-side editing.
- **Interaction and state.** Save per-page personal view independently. Broadcast commits. A competing writer reads current revision in the same transaction and presents an explicit conflict or reload.
- **Validation and edge cases.** One winner per shared local revision. Preserve competing edits as a fork or downloadable draft. Views are per tab while active and latest local preference on reopen.
- **Acceptance.** Race edits from same revision in two tabs, see one commit plus one recoverable conflict. Switch zoom and verify graph checksum stays stable.
- **Integration dependencies.** PROJECT-009, CANVAS-004.
- **Risk.** Advisory tab notifications can arrive late or out of order.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### PROJECT-012

**Cloud autosave and revision conflicts** · M6 · G6

- **Decision.** Preserve device changes across location and browser.
- **Interaction and state.** Debounce pending changes for 750 ms with 5 s max while online, coalesce contents locally, then upload against remote revision. Display Pending, Syncing, Synced or Conflict.
- **Validation and edge cases.** Compare-and-swap plus idempotency. 412 prompts open remote, keep a fork, or deliberate reapply with preview. Offline commits stay durable.
- **Acceptance.** Race two clients on one base revision. A single winner advances, no duplicate after lost response, and rejected device edits remain recoverable.
- **Integration dependencies.** AUTH-004, PROJECT-009, PROJECT-011.
- **Risk.** Overwriting stale revisions can erase another engineer's work.
- **Provenance.** Phase 1 BLOCKED, Authentication required (E01,E09,E00).

### CANVAS-001

**Page-scoped infinite canvas** · M1 · G1

- **Decision.** Allow large facilities and detail views within a stable coordinate model.
- **Interaction and state.** Render a virtualized world with optional dot grid, layers and finite safety bounds. Keep coordinates unchanged across viewport sizes and DPI.
- **Validation and edge cases.** Use signed world units and double precision with bounds ±1,000,000; compute screen geometry from floating origin. Refuse non-finite values on every boundary.
- **Acceptance.** Place cards near four world quadrants and verify exact world positions after zoom, save and reopen. Blank canvas has finite view transform.
- **Integration dependencies.** PROJECT-003, CANVAS-004.
- **Risk.** Unbounded allocation or precision loss can stall rendering far from origin.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02,E06).

### CANVAS-002

**Pan by pointer, keyboard and touch** · M1 · G1

- **Decision.** Navigate a large diagram without changing equipment placement.
- **Interaction and state.** Background drag or Space+drag pans. Middle drag is optional. Single-finger drag on empty canvas pans; pinch transforms around its centroid.
- **Validation and edge cases.** Use pointer capture only within the surface. Cancel releases capture and restores pre-gesture pan. Prevent browser scroll only under owned gestures.
- **Acceptance.** Pan 200 CSS px in test at two scales, touch-pan while inspector open and verify devices' world positions are unchanged.
- **Integration dependencies.** CANVAS-001, CANVAS-004.
- **Risk.** Pointer capture can conflict with scroll, zoom and text input.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### CANVAS-003

**Zoom, fit and reset controls** · M1 · G1

- **Decision.** Offer predictable navigation even without pointer gestures.
- **Interaction and state.** Zoom buttons step by factor 1.2. Reset sets 100% around viewport center. Fit frames visible page graph with a 48 CSS px margin where space permits.
- **Validation and edge cases.** Disable Fit for a zero-area viewport; empty Fit returns default 100% start. Include node, annotation and visible cable bounds.
- **Acceptance.** From 300%, Fit a known fixture and assert every drawn bound is inside available content. Reset yields 100% within one frame.
- **Integration dependencies.** CANVAS-004, CANVAS-013.
- **Risk.** Flyout and dock dimensions can make Fit miscalculate usable space.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### CANVAS-004

**Coordinate transforms and zoom limits** · M1 · G1

- **Decision.** Keep port picks and placement precise across input systems.
- **Interaction and state.** Set zoom 10–400%. Wheel or pinch zoom holds the world point below the focal point as far as bounds permit. Pan uses CSS pixels.
- **Validation and edge cases.** Transform contains finite translation and positive scale. Scale zoom against CSS positions, not device pixels. Clamp corrupted values on restore.
- **Acceptance.** Run world → screen → world property tests at both zoom limits and DPR 1 and 2. Focal anchor drifts at most 1 CSS px absent a clamp.
- **Integration dependencies.** CANVAS-001, CANVAS-002.
- **Risk.** Inconsistent transforms can detach hit targets from ports.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### CANVAS-005

**Minimap and view rectangle** · M2 · G2

- **Decision.** Help engineers locate isolated equipment quickly.
- **Interaction and state.** Minimap renders page bounds, clusters and current viewport without changing graph. Empty page shows reset view and a defined empty minimap state.
- **Validation and edge cases.** Exclude hidden layers through active filter. Refresh at most once per animation frame. Drawing can simplify small cables.
- **Acceptance.** Place a far-off device and confirm it appears in minimap before panning. View rectangle stays aligned after zoom and resize.
- **Integration dependencies.** CANVAS-001, CANVAS-004, CANVAS-006.
- **Risk.** Large minimap redraws can compete with pointer work.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### CANVAS-006

**Minimap navigation and visibility** · M2 · G2

- **Decision.** Support jumps and save screen space on small displays.
- **Interaction and state.** Click minimap to center, drag viewport rectangle to pan, or use focusable center and direction controls. Toggle preference saved per device/browser.
- **Validation and edge cases.** Minimap interactions never move graph objects. Clamp view transform and preserve zoom. Hide option must remain available through toolbar.
- **Acceptance.** Center on an offscreen card via click and keyboard. Hide minimap, reload, show again and compare world bounds and zoom.
- **Integration dependencies.** CANVAS-005, PROJECT-011.
- **Risk.** Unequal aspect ratios can jump to the wrong location.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### CANVAS-007

**Card density controls** · M2 · G2

- **Decision.** Keep projects readable with high-density patch equipment.
- **Interaction and state.** Compact, standard and expanded presets modify card layout in document units. Apply to selected cards or page defaults from inspector.
- **Validation and edge cases.** Minimum rectangle contains all configured ports, with a scroll-free local order. Changing device geometry triggers route invalidation. Commit one change.
- **Acceptance.** Apply density to three nodes. Verify port identity/order unchanged, all anchors attached and Undo restores prior geometry and layout.
- **Integration dependencies.** PORT-003, ROUTE-003.
- **Risk.** Dense cards may make adjacent anchors hard to distinguish.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### CANVAS-008

**Snap, resize and layout preview** · M2 · G2

- **Decision.** Speed precise arrangement and offer reversible automation.
- **Interaction and state.** Snap moves to an 8 DU grid by default. Temporary modifier bypasses snap. Resize updates ghost geometry. Auto Layout previews deltas then Apply or Cancel.
- **Validation and edge cases.** Honor minimum port spacing, locked structures and page bounds. Layout uses stable source-to-destination ordering with strongly connected components, preserving unlocked internal offsets where possible.
- **Acceptance.** Snap 17 DU to 16, bypass to 17, resize near minimum, preview a loop fixture, cancel with unchanged digest and apply as one undoable operation.
- **Integration dependencies.** CANVAS-009, NODE-002, PORT-003, ROUTE-003.
- **Risk.** Repeated auto-layout can discard manual intent or create crowding.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### CANVAS-009

**Auto Layout command** · M2 · G2

- **Decision.** Improve initial graph readability while protecting engineered placements.
- **Interaction and state.** Open scope selection for page or selected devices, rank by engineering flow and show frozen previews with changed-node count.
- **Validation and edge cases.** Locked nodes/groups remain fixed. Parallel graph constraints and pins remain attached or give explicit preview warnings. Cancel leaves project unchanged.
- **Acceptance.** On branch plus cycle fixture, preview twice yields same coordinates and moved-count. Locked devices unchanged, accept commits exactly one revision.
- **Integration dependencies.** CANVAS-008, NODE-005, EDGE-006.
- **Risk.** Layout algorithm may place locked obstacles in the flow corridor.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### CANVAS-010

**Multi-select, marquee and drag selection** · M2 · G2

- **Decision.** Edit rack-sized selections efficiently.
- **Interaction and state.** Click selects and Shift toggles. Drag on empty canvas in Select mode makes marquee. Group move previews same world delta for each movable entity.
- **Validation and edge cases.** Box selection includes fully enclosed eligible nodes. Locked nodes remain fixed and are identified. Escape rolls back the preview and selection is page-local.
- **Acceptance.** Marquee three nodes including one locked. Move, now two share identical delta, then cancel a second move and verify unchanged document.
- **Integration dependencies.** CANVAS-012, NODE-005, SHORTCUT-004.
- **Risk.** Selection order and lock conflicts can produce inconsistent collective drags.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### CANVAS-011

**Context actions, alignment and layering** · M2 · G2

- **Decision.** Expose precise edit actions next to diagram objects.
- **Interaction and state.** Context menu accessible by secondary click or Menu key. Align edges or centers, distribute at least three cards, and adjust annotation layering.
- **Validation and edge cases.** Stable order for ties. Alignment respects locks and group integrity. SVG edge layer has fixed base ordering with selection treatment. Escape restores focus.
- **Acceptance.** Keyboard-align three cards and bring one label front; assert expected coordinates and one undo per command. Viewer has inspection actions only.
- **Integration dependencies.** CANVAS-010, CANVAS-013, SHORTCUT-002.
- **Risk.** Commands triggered by shortcuts can drift from context menu permission checks.
- **Provenance.** Phase 1 UNKNOWN, Not yet investigated (E00).

### CANVAS-012

**Select, connect and inspect modes** · M1 · G1

- **Decision.** Keep drawing and navigation gestures predictable.
- **Interaction and state.** Select is default. Connect tool or focused port initiates DraftCable; select compatible target to commit. Escape returns to Select; viewer uses Inspect.
- **Validation and edge cases.** Selections or mode changes are ephemeral. Ports require pointer and keyboard access. Deleting source cancels active draft. Commit once per add.
- **Acceptance.** Start Connect, change page and assert draft cancelled. Create one edge by keyboard and assert a single graph operation.
- **Integration dependencies.** PORT-001, EDGE-001, UI-009.
- **Risk.** Click events can carry from one mode into another and create unintended links.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### NODE-001

**Custom equipment creation** · M2 · G2

- **Decision.** Support unconventional and site-specific devices.
- **Interaction and state.** Add Device opens a form with type, device code/name, location/group and optional modules. Preview inputs/outputs before Add.
- **Validation and edge cases.** Device code 1–32 chars and case-insensitively unique across project. Name 1–120. Blank required fields stay local and identified. Escape or Cancel leaves graph unchanged.
- **Acceptance.** Preview then cancel. Save a 4-input 2-output synthetic node and verify exact count, code, capability and group arrangement.
- **Integration dependencies.** PORT-002, PORT-007, LIBRARY-005.
- **Risk.** A custom template may misstate port capabilities or reuse labels across pages.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E10).

### NODE-002

**Place and move a device** · M1 · G1

- **Decision.** Make adding and repositioning portable across gestures.
- **Interaction and state.** Place via click, drop at focal location, or keyboard action. Drag previews geometry and commit once on release. When routing is available, incident edge previews remain attached to their endpoint anchors.
- **Validation and edge cases.** If insertion coordinates out of bounds, place at safe nearest valid point. Respect locks. Layout callbacks must never update model during a canceled drag.
- **Acceptance.** Put a node at negative world coordinates then drag. Compare wire anchors every sampled frame. Release adds one history entry; Escape adds zero.
- **Integration dependencies.** CANVAS-004, NODE-001, ROUTE-003.
- **Risk.** Browser pointer capture and offscreen bounds can create jumps.
- **Provenance.** Phase 1 BLOCKED, Blocked (E10,E00).

### NODE-003

**Inspect, rename, alter and delete devices** · M2 · G2

- **Decision.** Keep every drawing element correct through event changes.
- **Interaction and state.** Selection opens inspector. Apply changes to node or port capabilities after preview. Delete lists affected cable IDs and removes them atomically on confirm.
- **Validation and edge cases.** Validate code uniqueness, pinned-route conflicts and referenced off-page connectors. Lock prevents delete. Node identity and unaffected cables survive renames and moves.
- **Acceptance.** Rename a connected node without changing edge ID. Delete it and assert affected ports/cables/reports absent. Undo restores IDs and numbers exactly.
- **Integration dependencies.** NODE-002, PORT-002, EDGE-002, SHORTCUT-002.
- **Risk.** Deleting one object can otherwise leave broken reports or invalid portals.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E10,E00).

### NODE-004

**Copy, paste and duplicate a connected selection** · M2 · G2

- **Decision.** Reuse camera clusters and repeated input systems.
- **Interaction and state.** Copy internal selected edges, ports and groups as portable clipboard fragment. Paste or Duplicate offsets geometry, remaps object IDs and renumbers cables.
- **Validation and edge cases.** No unselected endpoints copied. Validate external clipboard data before import. Preserve template revision references, relative pins and internal continuity. Resolve code collisions with visible suffixes.
- **Acceptance.** Copy two connected devices and one external cable; paste yields two nodes and internal cable with new IDs. Undo removes only pasted subgraph.
- **Integration dependencies.** CANVAS-010, EDGE-005, PROJECT-007, SHORTCUT-003.
- **Risk.** Clipboard text from another project can contain unsupported or oversized fragments.
- **Provenance.** Phase 1 UNKNOWN, Not yet investigated (E00).

### NODE-005

**Group, lock and collapse devices** · M2 · G2

- **Decision.** Organize racks, OB trucks and signal zones.
- **Interaction and state.** Group selection, move/ungroup as commands. Collapse hides child internals and presents stable ordered proxies for externally connected child ports.
- **Validation and edge cases.** A device belongs to at most one non-nested group in launch. Expanded routing uses real anchors. Collapsed proxies are derived and must map to stable child port IDs. Groups support lock.
- **Acceptance.** Collapse a three-device rack with two external links. Trace and reports preserve original endpoints. Expand/undo restores exact positions and routes recompute.
- **Integration dependencies.** CANVAS-010, PORT-003, ROUTE-003.
- **Risk.** Aggregated ports can hide compatibility warnings or cable endpoints.
- **Provenance.** Phase 1 BLOCKED, Blocked (E10,E00).

### PORT-001

**Start and complete a cable from a port** · M1 · G1

- **Decision.** Make wiring fast and unambiguous with any input method.
- **Interaction and state.** Click or focus a source and start Connect. Hover or focus shows compatible targets with reason for unavailable target. Commit through target pick or accessible port picker.
- **Validation and edge cases.** Input-only port cannot initiate a directed link. Bidirectional starts with explicit role. Escape, page change or departure from the canvas interaction scope cancels. Focus moving between eligible ports and the port picker preserves the draft.
- **Acceptance.** Wire one HDMI fixture by mouse, touch and keyboard in independent sessions. Cancel a draft and verify zero new cables or history entries.
- **Integration dependencies.** CANVAS-012, PORT-005, SIGNAL-004.
- **Risk.** Small ports and overlapping hits can connect to a nearby unintended socket.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E02).

### PORT-002

**Edit, reorder and remove ports** · M2 · G2

- **Decision.** Keep port maps aligned with actual hardware configurations.
- **Interaction and state.** Inspector edits name, side, order, connector and capabilities. Add/duplicate port works in custom or instance override mode. Deletion requires affected links preview.
- **Validation and edge cases.** Stable IDs through rename/reorder. Port names 1–60 and unique per device under case-fold. Connected capability replacements revalidate affected links before commit.
- **Acceptance.** Reorder a cabled port, verify route anchor updates while port and cable IDs remain. Delete and undo restores cable and metadata.
- **Integration dependencies.** NODE-003, PORT-003, EDGE-002, SIGNAL-004.
- **Risk.** A port edit may invalidate a connected route or logical binding.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### PORT-003

**Stable port sides, anchors and display order** · M1 · G1

- **Decision.** Give physical and logical connection endpoints a precise location.
- **Interaction and state.** Layout ordered port centers on declared sides, use slot positions in world geometry, expose logical and physical sublists as appropriate.
- **Validation and edge cases.** Unique per-side order resolved by ID tie-break. Default output right, input left, bidirectional selected side. Separate anchor from CSS hit region. Preserve exact anchor through zoom.
- **Acceptance.** Calculate expected anchors on all four sides with non-grid bounds. At 10%, 100% and 400% maximum deviation is 1 CSS px.
- **Integration dependencies.** CANVAS-004, ROUTE-001, PORT-006.
- **Risk.** HTML size changes can desynchronize rendering, routing and export.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### PORT-004

**Capacity, occupancy and fan-out** · M2 · G2

- **Decision.** Prevent impossible one-socket patches and model virtual subscriptions correctly.
- **Interaction and state.** Inspector shows eligible capacity. Reject full endpoints; operator can choose explicit Replace affected connection or add distribution device.
- **Validation and edge cases.** One physical attachment per socket by default on both ends. Explicit adapters or distribution amplifier outputs model physical fan-out. Logical capability may allow multiple subscriptions within declared capacity.
- **Acceptance.** Attempt two physical cables on one BNC and reject the second. Use separate DA outputs to succeed. Verify logical fan-out at and above configured limit.
- **Integration dependencies.** PORT-005, SIGNAL-005, SIGNAL-007.
- **Risk.** Confusing channel count and socket occupancy can approve impossible wiring.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### PORT-005

**Direction, local loopbacks and cycles** · M1 · G1

- **Decision.** Keep endpoint direction meaningful without forbidding valid feedback topology.
- **Interaction and state.** Resolve direction before commit. Bidirectional selectable role is stored per connection. Distinct ports on the same device may connect after acknowledgement.
- **Validation and edge cases.** Reject input/input, output/output, identical endpoint and exact duplicate cable. Directed cycles permitted with domain-aware advisory and finite trace traversal.
- **Acceptance.** Test each invalid pair and self endpoint, then build a three-device cycle. Validation warns and trace visits each directed arc at most once.
- **Integration dependencies.** SIGNAL-004, EDGE-004, PORT-004.
- **Risk.** Bidirectional links can cause ambiguous role selection or unbounded traversal.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### SIGNAL-001

**Signal domains and visual legend** · M1 · G1

- **Decision.** Help operators distinguish production layers quickly.
- **Interaction and state.** Legend shows Video, Audio, Network, Control, Sync and Power. Toggle filters per view and inspect precise transport/profile on an edge.
- **Validation and edge cases.** Text and pattern supplement color. Hiding a type affects view only, while export offers an explicit included-layer scope.
- **Acceptance.** Using mixed fixtures, filter Video and Audio independently. Graph checksum stays stable and contrast checks pass in both themes.
- **Integration dependencies.** SIGNAL-003, UI-007.
- **Risk.** A hidden filter can mislead the operator into thinking a signal was deleted.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### SIGNAL-002

**Live validation and commissioning queue** · M2 · G2

- **Decision.** Surface problems that affect wiring and handoff.
- **Interaction and state.** Panel lists errors, warnings and info by page/device/cable, supports search and go-to. Recompute affected entries after each command.
- **Validation and edge cases.** Hard errors block new invalid commits. Existing migrated unknowns become issues. Operator acknowledgement stores note and revision, never hides destructive needs.
- **Acceptance.** Fill an input, mute a logical layer, then open its warning and jump to exact element. Correct it and assert its warning disappears.
- **Integration dependencies.** SIGNAL-004, EDGE-008.
- **Risk.** Issues may grow stale after deleting a cable or clearing a page.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E11).

### SIGNAL-003

**Connector and transport capability model** · M1 · G1

- **Decision.** Distinguish the physical interface from the signal it can carry.
- **Interaction and state.** Maintain separate connector, medium, transport, format/rate, role and profile catalogs. Choose capability intersection in a link picker.
- **Validation and edge cases.** Use connector mating rules and explicit adapters/converters. Profile intersection supports enumerated modes and bounded ranges. Unknown is representable and clearly provisional.
- **Acceptance.** Reject HDMI→BNC and SDI→reference despite common BNC; accept common rates only; run explicit adapter fixture to verify role correctness.
- **Integration dependencies.** PORT-004, SIGNAL-005, LIBRARY-006.
- **Risk.** Misleading broad compatibility can translate to bad on-site patching.
- **Provenance.** Phase 1 BLOCKED, Blocked (E12,E00).

### SIGNAL-004

**Connection validation and explanations** · M1 · G1

- **Decision.** Provide consistent feedback and prevent impossible links.
- **Interaction and state.** Before committing or importing, return structured errors/advisories with code, entity, rule and suggested action. Connect preview shows reason without graph mutation.
- **Validation and edge cases.** Direction, attachment capacity, profile and connector conflicts are errors. Unknown spec and valid cycles are advisories. Incompatible legacy imports require explicit correction or quarantined issues.
- **Acceptance.** Parameterized table includes allowed, capacity, mismatch, unknown and cycle cases. Mouse, keyboard and import use the same code or explicitly documented legacy handling.
- **Integration dependencies.** SIGNAL-002, SIGNAL-003, PORT-005.
- **Risk.** Duplicated validators can disagree and make imported files behave differently.
- **Provenance.** Phase 1 BLOCKED, Blocked (E11,E00).

### EDGE-001

**Create and inspect a connection** · M1 · G1

- **Decision.** Represent a designed wire or logical flow with permanent endpoints.
- **Interaction and state.** Validated draft becomes an edge with immutable ID and chosen capability. Inspector exposes endpoints, domain, cable number and routing state.
- **Validation and edge cases.** Commit model even when geometry is pending or unroutable. Invalid edits rejected before creating the edge. Derived routes cannot mutate saved edge fields.
- **Acceptance.** Create two independent links, inspect endpoints and status and refresh. Each link has a stable ID and exactly one add command.
- **Integration dependencies.** PORT-001, SIGNAL-004, EDGE-005, ROUTE-001.
- **Risk.** Slow routing can be mistaken for a failed or duplicate connection.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E02,E00).

### EDGE-002

**Edit, reconnect or delete a cable** · M2 · G2

- **Decision.** Handle repatching without losing commissioning identifiers.
- **Interaction and state.** Select cable by path or list then edit label, reconnect one end, or delete. Reconnection preserves ID if compatibility holds and shows impacted bindings.
- **Validation and edge cases.** If target occupied, cancel or explicitly replace. Preserve pins only when feasible and report conflicts. Delete handles logical bindings after confirmation.
- **Acceptance.** Reconnect a cable to compatible target and check ID and number same. Reject incompatible target, then undo delete to restore bindings.
- **Integration dependencies.** EDGE-001, EDGE-005, ROUTE-006, SIGNAL-005.
- **Risk.** Reconnection can leave invalid route intent or detached logical flows.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### EDGE-003

**Trace command and scope selection** · M3 · G3

- **Decision.** Make upstream and downstream investigation accessible from the canvas.
- **Interaction and state.** From selected device port, cable, or page connector select upstream, downstream or both and optional path domain. Close clears highlights.
- **Validation and edge cases.** Selection without traceable arc explains why. Viewer can trace. Escape clears trace before changing selection. Preserve visibility filter context.
- **Acceptance.** Open Trace from a selected port, switch direction and close by Escape. Focus returns to originating item and graph revision remains identical.
- **Integration dependencies.** EDGE-004, UI-011.
- **Risk.** Trace overlay may otherwise obscure route handles or active issue markers.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### EDGE-004

**Trace through modeled signal paths** · M3 · G3

- **Decision.** Support deterministic troubleshooting across branches, conversions and pages.
- **Interaction and state.** Traverse cables, declared internal maps and off-page links using a visited set. Highlight traversed arcs and show ordered hop list and terminal reasons.
- **Validation and edge cases.** Resolve only connected actual/explicitly modeled internal routes. Unknown switching terminates with reason. Cycle terminal counts tracked, jump to each path segment.
- **Acceptance.** Multicamera fixture reaches intended monitor and recorder for configured program arc; a loop closes once, an unknown switch stops, and off-page jump lands on pair.
- **Integration dependencies.** EDGE-006, EDGE-007, SIGNAL-008.
- **Risk.** Invented internal continuity would produce a technically wrong trace.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### ROUTE-001

**Deterministic orthogonal auto-routing** · M3 · G3

- **Decision.** Keep engineering layouts legible as ports and cards move.
- **Interaction and state.** Worker derives route from exact port anchors, direction and ordered constraints. Route states pending, provisional, routed, constrained error or unroutable.
- **Validation and edge cases.** Orthogonal segments only; path and status deterministic for same revisions/configuration. Quantize decisions but preserve off-grid ports. Respect documented point tolerances.
- **Acceptance.** Re-run each A–G case with permuted input order 100 times. Confirm identical route digest and valid anchor and axis checks.
- **Integration dependencies.** PORT-003, ROUTE-002, ROUTE-007.
- **Risk.** Equal-cost choices can produce route flicker or drift between clients.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E00).

### ROUTE-002

**Obstacle clearance and detours** · M3 · G3

- **Decision.** Protect readability and prevent wires crossing through equipment.
- **Interaction and state.** Inflate solid obstacles by 8 DU by default and route around them; allow only endpoint or proxy escape tunnels. Tag nonblocking annotations separately.
- **Validation and edge cases.** Exclude blocked interiors; exact inflated boundary may be used. Endpoint tunnels cannot cross other bodies. Invalid overlap returns diagnostic.
- **Acceptance.** For obstacle and reversed port fixtures, verify each segment against inflated rectangles and allow exactly the local endpoint exemptions.
- **Integration dependencies.** ROUTE-001, CANVAS-013, NODE-005.
- **Risk.** Aggressive clearance can close narrow but usable corridors.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E00).

### ROUTE-003

**Incremental rerouting on edits and drag** · M3 · G3

- **Decision.** Keep editor interaction smooth under stage changes.
- **Interaction and state.** During drag update cheap preview and mark stale affected paths. Commit invalidates incidents plus routes in swept old/new expanded bounds. Worker replaces only matching jobs.
- **Validation and edge cases.** Use revision, geometry epoch and job ID. Cancel stale results and keep untouched routes identical. Throttle preview to one per frame.
- **Acceptance.** Move an unrelated obstacle through a wire at 100 nodes/150 links. Confirm it reroutes, unaffected IDs digest unchanged and late jobs are discarded.
- **Integration dependencies.** ROUTE-001, ROUTE-005, PROJECT-009.
- **Risk.** Full recompute or out-of-order worker results cause jumps and lag.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E00).

### ROUTE-004

**Drag cable segments and add waypoints** · M3 · G3

- **Decision.** Let engineers pin preferred patch corridors.
- **Interaction and state.** Select cable, drag allowed segment perpendicular to its axis, or add/remove waypoint. Preview alternatives and apply one constraint command.
- **Validation and edge cases.** Immutable anchor stubs cannot drag. Reject/no-op lossy clamp without confirmation. Invalid pins remain annotated if imported or made blocked by later edit.
- **Acceptance.** Drag a horizontal span and confirm stored horizontal constraint. Keyboard nudges 1 DU or grid snap. Escape leaves saved intent unchanged.
- **Integration dependencies.** ROUTE-006, SHORTCUT-004.
- **Risk.** Route handle movements can be ambiguous near bends or neighboring wires.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E00).

### ROUTE-005

**Crossing costs and parallel lane allocation** · M3 · G3

- **Decision.** Keep shared signal corridors readable and stable under revisions.
- **Interaction and state.** Build corridor occupancy, assign deterministic spaced tracks and locally re-route where cheaper. Mark crowded corridors if no safe allocation.
- **Validation and edge cases.** 6 DU default centerline spacing, unique ordering where space allows. Pins select exact lanes, split overlapping spans at junctions, and validate transitions and obstacles.
- **Acceptance.** Route eight links through a corridor with capacity six. Detect two unresolved lanes or legal detours, no hidden overlap. Repeat with added room and verify minimum gap.
- **Integration dependencies.** ROUTE-001, ROUTE-002, ROUTE-004.
- **Risk.** Lane offset after routing can introduce new intersections or detach anchors.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### ROUTE-006

**Durable ordered waypoints and pinned segments** · M3 · G3

- **Decision.** Preserve manual engineering intent through edits, saves and moves.
- **Interaction and state.** Persist world-space pins and segment constraints in cable order. Refresh derived route on reopen. Present conflict, Retry, move pin or Reset route actions.
- **Validation and edge cases.** Exact constraints override soft costs but not obstacle interiors. Save IDs, points and order. Inactive pins keep identity across undo; cross-page clone remaps IDs.
- **Acceptance.** Add two pins, move endpoint and reload. Confirm both unchanged. Cover a pin with a device, see explicit conflict, Undo returns to routed.
- **Integration dependencies.** ROUTE-004, ROUTE-007, PROJECT-009.
- **Risk.** Serializing only polyline loses pin identity and ordering.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### ROUTE-007

**Bounded route search and diagnostics** · M3 · G3

- **Decision.** Handle crowded layouts without hiding wire correctness.
- **Interaction and state.** Expand search window within budget. For failures show affected anchor or blocker, then offer change clearance, move device or reset pin. Show last valid path only as stale overlay.
- **Validation and edge cases.** Pending after soft deadline and budget error after final bound. Never present colliding path as valid. Distinguish no path in window from endpoint blocked.
- **Acceptance.** Use enclosed endpoint, blocked pin, overlapping geometry and work limit cases. Each returns the expected reason, app remains interactive, no normal cable implied.
- **Integration dependencies.** ROUTE-001, ROUTE-002, ROUTE-006.
- **Risk.** An unbounded search can hang a worker or make failure indistinguishable from delay.
- **Provenance.** Phase 1 BLOCKED, Blocked (E00).

### LIBRARY-001

**Equipment library and keyboard search** · M2 · G2

- **Decision.** Find and insert relevant equipment without a catalog round trip.
- **Interaction and state.** Show local curated templates and user's personal templates. Instant search brand, model, alias, category and compatible input/output. Enter previews selected match.
- **Validation and edge cases.** Normalize case, punctuation and aliases. Filters intersect and zero results show clear/reset and create-custom actions.
- **Acceptance.** On 1,000 synthetic templates, p95 search update <100 ms after input. Verify aliases, filtered no-results and keyboard insertion.
- **Integration dependencies.** LIBRARY-003, LIBRARY-004, UI-011.
- **Risk.** Unindexed metadata and long lists can slow down prep work.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E12).

### LIBRARY-002

**Cached catalog and retry states** · M2 · G2

- **Decision.** Keep templates usable in venues with poor connectivity.
- **Interaction and state.** Load bundled snapshot immediately, refresh independently when online and show Offline, update and manual retry status.
- **Validation and edge cases.** Validate candidate revision and hash before activation. Failed refresh keeps previous good bundle and personal templates, with last successful date.
- **Acceptance.** Break fetch and reopen offline. Cached insert works, corrupt update rolls back, then valid update becomes available without changing existing nodes.
- **Integration dependencies.** LIBRARY-001, LIBRARY-006, PROJECT-010.
- **Risk.** Bad updates may corrupt a local catalog or silently rewrite drawings.
- **Provenance.** Phase 1 OBSERVED, Unavailable in tested context (E12).

### LIBRARY-003

**Launch catalog workflow coverage** · M4 · G4

- **Decision.** Cover production workflows with validated equipment profiles.
- **Interaction and state.** Launch with a reviewed core bundle, templates clearly identify model, SKU and provenance. Support independent synthetic placeholders for unconfirmed hardware.
- **Validation and edge cases.** Proposed minimum 24 reviewed profiles across named workflow families, with evidence for every hardware port. Coverage prioritized by system workflow and SKU accuracy.
- **Acceptance.** Inventory meets target and each priority workflow can be drawn with reviewed profiles or explicitly marked generic substitutions. Publish machine validation report.
- **Integration dependencies.** LIBRARY-006, PORT-006, PORT-007.
- **Risk.** Chasing a large catalog count can lower port accuracy.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E12,E00).

### LIBRARY-004

**Browse and preview template before insert** · M2 · G2

- **Decision.** Avoid selecting the wrong hardware revision or port option.
- **Interaction and state.** Filter by manufacturer, device role, family, connector or transport. Detail shows exact revision, capabilities, modes and sources. Insert copies structure into new device instance.
- **Validation and edge cases.** No live template mutation of existing instances. Choose mandatory model variant or configured mode before placement. Revoked template marked historical.
- **Acceptance.** Insert a mode-selectable card twice, edit one and compare identities, port signatures and origin version. Reopen and confirm only one changed.
- **Integration dependencies.** LIBRARY-001, LIBRARY-006, PORT-006.
- **Risk.** Catalog preview can conceal different regional or optional interfaces.
- **Provenance.** Phase 1 BLOCKED, Blocked (E12,E00).

### LIBRARY-005

**Create personal template from selected device** · M2 · G2

- **Decision.** Reuse common site-specific builds safely.
- **Interaction and state.** Save equipment structure as personal template with version and optional categories. Preview removes instance-only fields and connections. Editing creates a new version.
- **Validation and edge cases.** Strip graph labels, cables, location, private notes and address fields by default. Validate stable per-template port keys. Avoid requiring cloud account.
- **Acceptance.** Save one connected configured device, insert on another draft. Port capabilities preserved, zero source cables or private instance metadata copied.
- **Integration dependencies.** NODE-001, PORT-002, LIBRARY-006.
- **Risk.** Custom template save can accidentally leak venue or network data.
- **Provenance.** Phase 1 BLOCKED, Blocked (E12,E00).

### EXPORT-001

**Export PNG and PDF action** · M4 · G4

- **Decision.** Give crews quick routes to picture and print handoff.
- **Interaction and state.** Export dialog selects current page, selection or all pages for PDF. Provide print preview with paper/scale and output metadata options.
- **Validation and edge cases.** Viewer export follows policy. Blank page outputs a labeled empty page. Disable if frozen revision unavailable and offer retry, without modifying workspace.
- **Acceptance.** Open via toolbar and command palette with selection and no selection. Change export settings and confirm viewport and project remain identical.
- **Integration dependencies.** EXPORT-002, UI-011, SHARE-002.
- **Risk.** UI capture can export temporary hover state or wrong revision.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### EXPORT-002

**World-bounds PNG and vector PDF** · M4 · G4

- **Decision.** Produce readable artifacts for installers and show documents.
- **Interaction and state.** Freeze committed graph and route state. Render explicit background, scope, fit or tiling, margins and filename. Use accessible visual patterns, labels and bundled licensed fonts.
- **Validation and edge cases.** PNG 1×, 2×, 4× within 8192 px and 32 MP; otherwise lower scale or PDF tiles. PDF Letter/A4/A3 portrait or landscape, 12 mm default margins. Flag unresolved wires and isolate drafthood from release exports.
- **Acceptance.** Export same revision at 50 and 200% zoom, compare crop and graph path coordinates. Validate PDF paper, text, embedded fonts and PNG alpha at specified resolution.
- **Integration dependencies.** EXPORT-001, ROUTE-007, CANVAS-013.
- **Risk.** Font substitution and raster size may clip labels or exhaust browser memory.
- **Provenance.** Phase 1 BLOCKED, Blocked (E01,E02,E00).

### EXPORT-003

**Portable project JSON and standalone SVG** · M2 · G2

- **Decision.** Enable project exchange and editable diagram delivery.
- **Interaction and state.** Export graph, template snapshots, signal catalog version and constraints as .btopo.json. Also export safe standalone SVG from frozen scene through the diagram exporter.
- **Validation and edge cases.** Portable JSON excludes auth, share secrets, outbox and workspace preferences unless explicit. SVG escapes text and embeds local styling. Its delivery completes in M4 alongside PDF/PNG.
- **Acceptance.** Export and import twice, compare graph IDs, revision-independent digest and pins. After M4, scan exported SVG for scripts and external requests, then parse it independently.
- **Integration dependencies.** PROJECT-007, EXPORT-002, LIBRARY-006.
- **Risk.** SVG can embed unsafe content and portable data can expose private metadata.
- **Provenance.** Phase 1 UNKNOWN, Not yet investigated (E02,E00).

### EXPORT-004

**Reports workspace and empty states** · M4 · G4

- **Decision.** Make production reports usable without leaving project context.
- **Interaction and state.** Select Cable Schedule, BOM, Patch List or Labels, choose filter/page and preview row counts. Display computed, loading, empty and error state.
- **Validation and edge cases.** Use frozen revision per report. Selecting another revision or scope recomputes. Empty counts zero and downloading gives valid header/no-data sheet.
- **Acceptance.** On empty project each report count is zero, then one cable adds exactly expected schedule, patch and label rows.
- **Integration dependencies.** EXPORT-005, EDGE-005, SIGNAL-005.
- **Risk.** Preview count may diverge from exported document due to filter changes.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E13).

### EXPORT-005

**CSV/PDF report contents and filenames** · M4 · G4

- **Decision.** Generate actionable logistics and patch documents.
- **Interaction and state.** Download schedules, BOM, patch lists and label tables from accepted filters. Columns defined in product spec. File names include project slug, report and revision.
- **Validation and edge cases.** CSV quotes formula-leading or control characters per sheet policy, uses UTF-8 and stable sort. BOM groups manufacturer/model/SKU and breaks out untyped items. Logical flows excluded from physical patch list.
- **Acceptance.** Multicamera bundle yields five cable schedule rows and expected patch rows, with two label ends per physical link. BOM counts sum to six devices. Compare PDF and CSV record IDs.
- **Integration dependencies.** EXPORT-004, EDGE-005, SIGNAL-005, EXPORT-006.
- **Risk.** Report derivation can double-count cross-page and logical links.
- **Provenance.** Phase 1 BLOCKED, Blocked (E13,E00).

### SHARE-001

**Guest share entry with local alternatives** · M6 · G6

- **Decision.** Keep guests productive while controlling disclosure.
- **Interaction and state.** Guest Share dialog offers Sign in to publish a link, Export file, or Cancel. On auth return show a fresh share-impact preview before creation.
- **Validation and edge cases.** Guest attempts never create a link remotely. Preserve active draft and selected page across cancel/provider errors.
- **Acceptance.** Open guest Share, dismiss and compare draft. Export local file. Sign in and verify link exists only after consent in share dialog.
- **Integration dependencies.** AUTH-003, AUTH-008, SHARE-002.
- **Risk.** Sign-in resumption could publish a private draft without confirmation.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E09).

### SHARE-002

**Read-only link viewer** · M6 · G6

- **Decision.** Send an up-to-date revision or fixed handoff to crew members.
- **Interaction and state.** Open scoped link in new session. Load approved pages and properties; allow inspect, zoom, navigate, trace and optional downloads.
- **Validation and edge cases.** Viewer data projected server-side to permitted fields and pages. For viewer, no graph write operations. Link pages excluded by default until approved.
- **Acceptance.** Open viewer signed out, inspect allowed page and trace. Confirm hidden page and private note absent from response; no edit create routes available in role.
- **Integration dependencies.** SHARE-003, EDGE-004, EXPORT-002.
- **Risk.** Project internal notes and metadata could leak in a full-document payload.
- **Provenance.** Phase 1 DOCUMENTED, Documented behavior (E01,E09,E00).

### SHARE-003

**Expiry, revocation and live/pinned share mode** · M6 · G6

- **Decision.** Control when crew references remain available.
- **Interaction and state.** Owner creates live or pinned revision link with expiry, page list and download policy. Owner lists recipients' link labels and revokes. Viewer refreshes access at most 60 s.
- **Validation and edge cases.** Default expiry 7 days, max proposed 90 with explicit owner choice. Random capability stored as digest, no logs or referrer leakage. Revoked or expired returns generic unavailable and clears cached view online on next check.
- **Acceptance.** Create live and pinned links, update source revision, compare outputs, revoke, then observe viewer invalidated within 60 s while online. Test expired unavailability.
- **Integration dependencies.** SHARE-002, PROJECT-013, SHARE-004.
- **Risk.** Stale CDN or browser responses can extend access after revocation.
- **Provenance.** Phase 1 BLOCKED, Authentication required (E09,E00).

### SHORTCUT-001

**Keyboard help and shortcut hints** · M2 · G2

- **Decision.** Improve discovery under time pressure.
- **Interaction and state.** Tooltips and command palette show platform keys and labels. Offer a searchable shortcut guide. Render reasons for disabled actions.
- **Validation and edge cases.** Use modifiers appropriate to platform, no dangling keys, stable labels for technical terms. Tooltip alone cannot be the accessible name.
- **Acceptance.** Compare configured help entries with command registry on Windows and macOS simulations. Verify Undo tooltip first-run and focus behavior.
- **Integration dependencies.** SHORTCUT-002, SHORTCUT-003, UI-011.
- **Risk.** Hardcoded hints may contradict behavior after remapping.
- **Provenance.** Phase 1 OBSERVED, Confirmed available (E02).

### SHORTCUT-002

**Transactional undo and redo** · M2 · G2

- **Decision.** Make corrective edits predictable under real work conditions.
- **Interaction and state.** Undo/Redo operate per project on committed graph commands. Keyboard and toolbar share command registry. New edit after undo clears redo stack.
- **Validation and edge cases.** Default last 200 commands or 10 MiB, whichever first. Save checkpoint with reversible commands; OAuth/cloud changes are separate. Text input uses native undo. Undo makes a new project revision.
- **Acceptance.** Move then delete connected node, undo twice, redo once and compare digests and stable IDs. Type in a text field and undo without changing the diagram.
- **Integration dependencies.** PROJECT-009, NODE-003, EDGE-002.
- **Risk.** Undo history can diverge across schema updates or remote revision forks.
- **Provenance.** Phase 1 BLOCKED, Blocked (E02,E00).

### SHORTCUT-003

**Delete, Escape, copy, paste, duplicate and select all** · M2 · G2

- **Decision.** Support rapid repeatable diagram work.
- **Interaction and state.** Focus-scoped Delete removes selection with impact confirmation where needed. Escape cancels transient gesture first. Mod+C/V copies and pastes, Mod+D duplicates, Mod+A selects eligible page objects.
- **Validation and edge cases.** Text fields keep native behavior. Clipboard denial offers local fallback. Multi-element commands atomic across ports and internal links. Viewer shortcuts remain read-only.
- **Acceptance.** Use each shortcut in canvas, text input, dialog and viewer contexts. Assert exact selection or graph change only where allowed by focus and mode.
- **Integration dependencies.** NODE-004, CANVAS-010, SHORTCUT-002.
- **Risk.** Browser focus ambiguities can delete content when user intends text editing.
- **Provenance.** Phase 1 UNKNOWN, Not yet investigated (E00).

### SHORTCUT-004

**Arrow movement, gesture modifiers and keyboard alternatives** · M2 · G2

- **Decision.** Make precise placement possible with no mouse.
- **Interaction and state.** Arrow nudges graphic selection 1 DU, Shift+arrow 8 DU. On focused port use port list navigation. Space pans temporarily, Escape ends gesture. Touch access through canvas tool mode.
- **Validation and edge cases.** Each key sequence groups within 300 ms for undo and respects locks. Skip browser-reserved keys. Controls expose help for any custom chord.
- **Acceptance.** Nudge locked and unlocked selected nodes and compare coordinates. Repeat Arrow for one logical undo. Navigate port list without moving node.
- **Integration dependencies.** CANVAS-002, CANVAS-012, PORT-001, ROUTE-004.
- **Risk.** Keyboard gestures can overlap selection, panning and native scroll.
- **Provenance.** Phase 1 UNKNOWN, Not yet investigated (E00).

### PORT-006

**Configurable physical I/O and capture profiles** · M4 · G4

- **Decision.** Model SDI capture cards, gateways and ports whose role depends on configuration.
- **Interaction and state.** Set device-level mode, then choose supported per-port roles and channel grouping. Preview occupancy and affected edges before change. Persist mode ID with template revision.
- **Validation and edge cases.** One physical socket ID across modes. Enforce mutual exclusion, signal rate and shared mode/capacity limits. Reject automatic role flips on connected ports.
- **Acceptance.** Use a synthetic four-socket capture card. Switch two sockets to output, then attempt conflicting dual-link mode and confirm rejected state and stable IDs.
- **Integration dependencies.** PORT-002, PORT-004, LIBRARY-006.
- **Risk.** Product literature may describe channels ambiguously and firmware can change valid mode sets.
- **Provenance.** New independent requirement.

### PORT-007

**Chassis slots and modular I/O** · M4 · G4

- **Decision.** Represent configurable routers, processing frames and mixer expansion.
- **Interaction and state.** Add/remove module from named compatible slot. Populate ports with slot/module key. Confirm deletion impact and preserve other slots.
- **Validation and edge cases.** Validate slot type, width, occupied slots, model revision and capability. Slot-derived IDs stable until module replacement; overflow cannot invent sockets.
- **Acceptance.** Populate adjacent slots with different modules, reject incompatible width, then replace one and confirm only its old cables are in the impact list.
- **Integration dependencies.** NODE-001, PORT-002, LIBRARY-006.
- **Risk.** Slot model, module variants and effective port numbering can be mistaken.
- **Provenance.** New independent requirement.

### SIGNAL-005

**Physical cables, logical flows and carriage bindings** · M3 · G3

- **Decision.** Carry NDI, SRT and Dante across Ethernet without duplicating physical cable plans.
- **Interaction and state.** Create physical cable or logical flow as separate edge kinds. A logical flow can bind optional directed physical path or network segment ID. Display derived verified or unbound state.
- **Validation and edge cases.** Only physical edges consume physical occupancy. Logical flows require explicit endpoints, protocol/profile and optional stream role. Physical path deletion marks dependent flow unbound unless user intentionally deletes it.
- **Acceptance.** Put two NDI streams and one Dante flow on one physical uplink. Schedule contains one patch cable, inventory three flows. Delete uplink and preserve logical endpoints with unbound diagnostics.
- **Integration dependencies.** SIGNAL-003, PORT-004, EDGE-006, EXPORT-007.
- **Risk.** Mixed graph joins can treat subscriptions as cables or claim unverified network paths.
- **Provenance.** New independent requirement.

### SIGNAL-006

**Timecode, tally and synchronization** · M4 · G4

- **Decision.** Show clock and control distribution alongside media.
- **Interaction and state.** Offer profiles for LTC, black burst, tri-level sync, network timing and contact tally. Track source/reference domains, GPIO role and parent distribution outputs.
- **Validation and edge cases.** Do not equate BNC reference, SDI and LTC. Require declared profile/rate and direction. Warn when phase, timing domain or GPIO electrical spec is unknown. No automatic hardware certification.
- **Acceptance.** Draw two genlock sources and one tally circuit. Reject a second active clock on a single-input receiver and mismatched reference profile; show missing voltage/spec advisory.
- **Integration dependencies.** SIGNAL-003, PORT-004, LIBRARY-006.
- **Risk.** Physical compatibility can be mistaken for electrical/timing suitability.
- **Provenance.** New independent requirement.

### SIGNAL-007

**IP, VLAN and capacity planning metadata** · M4 · G4

- **Decision.** Help engineers document network and Dante assumptions.
- **Interaction and state.** Inspector edits optional endpoint alias, CIDR, VLAN, link rate, estimated flow bitrate and cast mode. Validation estimates only declared or bound segments.
- **Validation and edge cases.** VLAN 1–4094 or untagged; IPv4/IPv6 valid standard notation. Validate positive rates and unknown units. Default capacity warning at 80% and hard oversubscription advisory at >100%. Public viewers exclude fields by default.
- **Acceptance.** Bind three 300 Mbps flows on 1 Gbps path and see >80% warning; unknown bitrate shows incomplete estimate and never counted as zero. Viewer payload excludes address fields.
- **Integration dependencies.** SIGNAL-005, EXPORT-007, SHARE-002.
- **Risk.** Incomplete multicast assumptions can misstate actual load.
- **Provenance.** New independent requirement.

### SIGNAL-008

**Patch panel continuity and cable termination** · M4 · G4

- **Decision.** Trace through passive panels without confusing installed cables and jumpers.
- **Interaction and state.** Model panel front/back as separate sockets with immutable pass-through mapping. Links carry medium and endpoint connector; mark normal, half-normal or manual when supported by reviewed template.
- **Validation and edge cases.** Each physical socket limited to one termination unless explicitly configured. An active patch changes continuity only according to declared mapping. Unknown normaling terminates trace and raises issue.
- **Acceptance.** Wire two panel sides, trace across one mapped pair, add patch under declared normal mode and see expected changed trace; reports count the physical cables individually.
- **Integration dependencies.** EDGE-006, PORT-004, EXPORT-005.
- **Risk.** Passive continuity can be overgeneralized across panel models.
- **Provenance.** New independent requirement.

### EDGE-005

**Cable naming, numbering, stock and length** · M2 · G2

- **Decision.** Create installation-ready schedules and consistent identifiers.
- **Interaction and state.** Assign immutable edge UUID and stable editable number plus optional label, cable type, measured length, units and origin. Batch number or label selected scope by preview.
- **Validation and edge cases.** Number unique project-wide under case-fold, auto prefix by domain and monotonic serial; no recycled number by default. Stored length meters, optional measured or estimated label. Logical flows use a separate ID sequence.
- **Acceptance.** Number ten edges, undo and redo, duplicate a subset and export. Unique numbers remain, all edited lengths retain units and both endpoint labels match schedule IDs.
- **Integration dependencies.** EDGE-001, EXPORT-005, PROJECT-002.
- **Risk.** Concurrent numbering and bulk rename can introduce duplicates or overwrite field labels.
- **Provenance.** New independent requirement.

### EDGE-006

**Declared internal signal path mappings** · M3 · G3

- **Decision.** Trace meaningful switcher, router, mixer, converter and DA flow.
- **Interaction and state.** Provide fixed mappings from templates and user-edited state for active routes. Configure selector or crosspoint, label scenario and preview affected trace.
- **Validation and edge cases.** Unknown behavior represented as stop. Map arc links two ports in one device and validates profile transition, direction and current mode. A device may have many mapped arcs and explicit alternate state.
- **Acceptance.** Declare switcher source A to Program and DA branch. Trace reaches known endpoints only. Change to B and verify the updated path with hardware cable count unchanged.
- **Integration dependencies.** EDGE-004, PORT-006, SIGNAL-005.
- **Risk.** A port-to-port assumption can falsely show backup or program destinations.
- **Provenance.** New independent requirement.

### EDGE-007

**Paired off-page connectors** · M3 · G3

- **Decision.** Keep multipage engineering diagrams navigable without duplicate cable inventory.
- **Interaction and state.** Create paired named endpoints across two pages using one portal pair ID. Connect each locally, click to jump, and trace across allowed paired direction.
- **Validation and edge cases.** Bound one declared pair per ID, same profile intersection, no orphan portal on committed delete. Viewer exports only authorized projection. Pair contributes zero physical cables by itself.
- **Acceptance.** Create source on page A and sink on page B. Trace jumps pages, schedule counts each real cable once, delete with confirmation and Undo restores pair.
- **Integration dependencies.** PROJECT-004, EDGE-004, SHARE-002.
- **Risk.** Shared links can indirectly reveal hidden page data, or report portals as real stock.
- **Provenance.** New independent requirement.

### EDGE-008

**Cable commissioning status and verification history** · M4 · G4

- **Decision.** Support install work without destroying diagram intent.
- **Interaction and state.** Operators set Planned, Installed, Verified or Issue with optional note and timestamp. Show status in schedule, filter issues and capture revision for verification.
- **Validation and edge cases.** Editing endpoints or declared specs resets Verified to Installed or Issue with explicit reason. Export audit may include chosen details; private notes omitted by default.
- **Acceptance.** Verify a cable, repatch it and check previous verification preserved in audit while current status changes. Filter issues without altering graph routes.
- **Integration dependencies.** EDGE-002, EDGE-005, EXPORT-007.
- **Risk.** A stale Verified label can survive a meaningful wiring change.
- **Provenance.** New independent requirement.

### PROJECT-013

**Version history and safe restore** · M6 · G6

- **Decision.** Recover from rehearsal changes and freeze as-built diagrams.
- **Interaction and state.** Open revision list, preview read-only diff, restore earlier content as a new head revision after confirmation, or duplicate to a new draft.
- **Validation and edge cases.** Retain named checkpoints plus default rolling window up to 30 days and 100 unnamed versions subject to owner policy. Pinned links hold a referenced revision until revoked or expired, subject to deletion policy.
- **Acceptance.** Save three revisions, restore first and assert monotonic revision and preservation of later history. Live link moves, pinned link stays.
- **Integration dependencies.** PROJECT-012, SHARE-003.
- **Risk.** Purging retained versions early could orphan pinned references.
- **Provenance.** New independent requirement.

### PROJECT-014

**Start from reusable project templates** · M4 · G4

- **Decision.** Speed repeat productions and document standard facilities.
- **Interaction and state.** Create personal project template snapshot or pick reviewed starter workflow, then instantiate new local draft. Preview expected pages and devices.
- **Validation and edge cases.** Portable template excludes shares, user IDs, private notes and addressing by default. Remap all IDs and preserve compatible internal arcs and pins.
- **Acceptance.** Instantiate a multipage starter twice and assert independent IDs, correct portal maps and no private metadata.
- **Integration dependencies.** PROJECT-006, PROJECT-007, EDGE-007, LIBRARY-006.
- **Risk.** Template duplication can silently carry confidential site details.
- **Provenance.** New independent requirement.

### CANVAS-013

**Annotations, zones and structured legends** · M2 · G2

- **Decision.** Communicate venue areas, rack location and handoff notes.
- **Interaction and state.** Add text, title block, labeled zone or legend. Edit layer, lock and include in exports. Zone can be routing obstacle only when explicitly marked.
- **Validation and edge cases.** Plain text, sanitized styles, bounded geometry and text length. Annotation moves update route index only if it blocks. Private notes omitted from default viewer scope.
- **Acceptance.** Export a mixed annotation fixture. Verify z-order, legend and scope at two zooms. A regular zone never reroutes; enabling block status does.
- **Integration dependencies.** CANVAS-011, ROUTE-002, EXPORT-002.
- **Risk.** A decorative region treated as a solid obstacle could force impossible routing.
- **Provenance.** New independent requirement.

### LIBRARY-006

**Catalog governance, versions and explicit upgrades** · M4 · G4

- **Decision.** Keep verified port metadata trustworthy over time.
- **Interaction and state.** Submit draft from official documentation or synthetic design, normalize and validate, second-review, publish immutable version and deprecate when superseded. Preview mapping for optional instance upgrade.
- **Validation and edge cases.** Every fact has provenance and reviewer for reviewed status. Map changed ports by stable key or explicit reassignment, report conflicts and preserve snapshot. Roll back bad catalog activation.
- **Acceptance.** Retire a template with active instances. Existing draws remain identical. Publish successor, preview one cable conflict, apply clean migration only when resolved.
- **Integration dependencies.** LIBRARY-002, LIBRARY-004, PORT-006, PORT-007.
- **Risk.** Changing catalog data without provenance can corrupt older projects.
- **Provenance.** New independent requirement.

### EXPORT-006

**Print individual cable labels and label sheets** · M4 · G4

- **Decision.** Prepare physical end labels for installs and packaging.
- **Interaction and state.** Choose device/scope, one/two-end labels, standard A4/Letter sheet or custom label grid. Preview with 100% calibration marks and PDF output.
- **Validation and edge cases.** Measured label size plus margins must fit printable area. Long text wraps within safe bounds or is flagged. Barcode/QR optional and remains out of launch scope.
- **Acceptance.** Print model 2×4 grid, measure cell pitch within 0.5 mm in PDF points, verify label IDs and front/back endpoint text.
- **Integration dependencies.** EDGE-005, EXPORT-005.
- **Risk.** Printer scaling and font fallback can invalidate label alignment.
- **Provenance.** New independent requirement.

### EXPORT-007

**Network flow inventory and unresolved issue report** · M4 · G4

- **Decision.** Surface planning data that physical patch lists cannot capture.
- **Interaction and state.** Choose report for flows, capacity estimates or outstanding issues, including provenance/unknown values and page scope. Export CSV/PDF with privacy preview.
- **Validation and edge cases.** Separate forecast from measured values, include bound/unbound state. Redact network addresses and private notes from shared exports by default.
- **Acceptance.** Fixture with bound and unbound flows yields expected paths, status and units. Export shared variant and confirm sensitive fields absent.
- **Integration dependencies.** SIGNAL-002, SIGNAL-005, SIGNAL-007, EXPORT-005.
- **Risk.** Combined operational reports may reveal infrastructure details unintentionally.
- **Provenance.** New independent requirement.

### SHARE-004

**Invite authenticated project members** · M6 · G6

- **Decision.** Support multiple engineers around handoff without simultaneous editing semantics.
- **Interaction and state.** Owner invites by email as Editor or Viewer, lists pending invites, changes role or revokes. Signed-in member sees scoped project in dashboard.
- **Validation and edge cases.** Default guest share remains separate. Only owner manages memberships and irreversible deletion. Owner recovery/transfer is a policy decision. Enforce membership during every write and read.
- **Acceptance.** With owner, editor, viewer and unrelated test users, validate read/write/share/role matrix. Revoke editor and verify subsequent save denied and local fork recoverable.
- **Integration dependencies.** PROJECT-008, PROJECT-012, SHARE-002.
- **Risk.** Ownership errors can disclose a private project or orphan it.
- **Provenance.** New independent requirement.

### UI-011

**Command palette, accessible command search and inline help** · M2 · G2

- **Decision.** Reduce training time and expose context-dependent actions.
- **Interaction and state.** Search actions by labels and aliases. Show available, disabled with reason and shortcut. On run, close palette and focus destination. Include local troubleshooting guide.
- **Validation and edge cases.** Use shared role and focus rules, allow escape and no-results recovery. User input never interpreted as code. Supports offline help from cached bundle.
- **Acceptance.** At phone and desktop sizes, run Add Device via keyboard search and open help offline. Viewer cannot find a mutating command as available.
- **Integration dependencies.** SHORTCUT-001, UI-009, PROJECT-005.
- **Risk.** Command search can bypass role checks or trap focus after execution.
- **Provenance.** New independent requirement.
