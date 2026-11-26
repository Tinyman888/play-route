# UI and UX product requirements

## Workspace and navigation

Apply the approved **Professional & Technical** direction to a desktop-first workspace for high-density broadcast diagrams. Core actions use labels and accessible names. Use restrained chrome, compact controls and generous canvas area. Use configurable theme and brand tokens, with distinct semantic signal tokens and accessible focus and selection states. Preserve tablet and phone workflows. [Play Route brand identity](36_BRAND_IDENTITY.md)

| Surface | Content and behavior |
| --- | --- |
| Home / local project library | New project, Open portable file, Recent with timestamp and local/cloud indicator, user-visible search and settings. Blank onboarding starts with Add equipment, Import or starter workflow |
| Editor header | Title, saved/cloud-state indicator, project actions, export and optional account. Page tabs with Add, keyboard reordering and overflow menu. Switching page preserves its view and commits no graph edit |
| Tool rail and catalog | Select, Connect, Pan, Group, Annotation, Zoom/Fit, search, template browser and existing device navigation. Keyboard route into results, preview and insert. Show editing mode in text |
| Canvas | World grid, row-stable cards/ports, orthogonal cables, selected geometry, collapsed groups, legend, zone marks and minimap. Clear visual contrast for logical vs physical, media domain, provisional/blocked, measured/planned. At low zoom replace dense labels with stable summary; selecting exposes full labels |
| Inspector | Device, port, cable, selection or project details. Inline validation with preserved input. Anchor project impacts like Delete, Reconnect, Replace, Upgrade and Move pins in explicit previews. Draw focus to changed properties without dragging view |
| Trace and validation | Issue counts by severity and actionable case details. Trace direction, scope, path hops and terminal reason. Inspect same device across pages. Filters carry active text summaries and do not silently alter report scope |
| Reports and exports | Select frozen revision and explicit pages/layers. Show counts, options, privacy preview and file result or error. Allow progress and Cancel. Export returns focus and leaves current view intact |
| Viewer | Project and permitted revision state, page navigation, zoom, trace, inspector and optional downloads. Surface Viewer status and unavailable/expired state. Clear inaccessible projection on revocation check |

## Interaction and states

- **Add:** Catalog item → variant/configure → placement ghost or keyboard current center → commit → inspector focus. Undo removes device and no stale route remains. Search in a 1,000-item fixture updates within 100 ms p95. International text, diacritics and case-folding are tested.
- **Connect:** Source focus or mode → projection of compatible targets and explicit reasons for conflicts → choose direction and capability if ambiguous → confirm → route pending then stable or diagnostic. List picker is usable with touch and keyboard. Shared corridors offer a picker at coincident spans.
- **Select, move, resize and group:** Selection outline plus multi-select count. Pointer down captures only diagram scope. Hover/focus shows actionable handles with labels. Preview snaps, shows locks and paints before commit. Escape cancels first. Keep keyboard shortcuts out of text and dialogs.
- **Edit, delete or replace:** Dirty Text/Port form indicates local error and switches the action to Apply after validate. Deleting a connected item or changing interface shows affected count and list of cable numbers, scopes, portal pairs or logical carriage. Undo available after recoverable commands.
- **Route repair:** A visibly marked diagnostic opens pin/obstacle details. Segment arrows nudge, Shift moves by grid unit, Reset requires confirmation when manual intent would be lost. Undo restores constraints and route is recomputed.
- **Project lifecycle:** Distinguish Saved locally, Pending sync, Syncing, Synced, Conflict, Offline and Memory-only. Label which actions affect local or cloud state. Allow recovery export and deadline-free offline use. Avoid toasts as the only error disclosure.
- **Share:** Select pages, mode, expiry and downloads. Preview public fields and revision exactly, then explicit create. Completion presents copy action and management. Viewer session starts with labeled read-only state.

## Responsive and accessibility acceptance

| Width / input | Required behavior |
| --- | --- |
| Desktop ≥1024 CSS px | Dockable find/catalog and inspector with canvas visible. Minimum usable canvas area negotiated by collapse. Focused drawing doesn't scroll body |
| Tablet 768–1023 CSS px | Controlled drawers, minimap option and touch zoom. Keep a fit action outside overflow and default one side panel at a time when width warrants |
| Phone 320–767 CSS px | Full canvas plus single sheet or drawer. Add/connect/inspect/export and pages reachable. Preserve a command/search entry independent of drag. Fit, zoom and touch port picker remain available when the on-screen keyboard opens |
| Keyboard and assistive tech | Standard Tab order, menus/dialog focus return, per-device list and eligible port picker, commands and trace hops navigable, Escape hierarchy, results announced in a bounded live region |
| Visual preferences | Light/dark/system before first paint. 4.5:1 text contrast, 3:1 essential controls/focus/object boundaries when applicable, 44 CSS px target for critical touch controls or equivalent accessible alternative. Signal colors use label/pattern redundancy. Reduced motion, force-color and 200% UI zoom reviewed |

Target WCAG 2.2 AA for user interface and equivalent graph operations. Test fresh and populated 390, 768, 1024 and 1440 CSS px at DPR 1/2, plus 320 with 200% UI zoom where platform supports reflow. Canvas pan is intentional; page navigation, settings, dialogs and reports must reflow without clipped actions. Pinch, port touch and focus interaction tested on real devices before launch. Typography and color decisions require a distinct brand system, with system UI fonts for the first prototype and independently selected export fonts with embedding permission. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Per-feature interactions and gates](28_FINAL_FEATURE_REQUIREMENTS.md)
