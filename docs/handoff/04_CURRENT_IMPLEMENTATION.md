# Current implementation

| Area | Verified or existing behavior |
|---|---|
| Core editor | Place, move and inspect devices, typed port-to-port patching, pages, pan/zoom, Undo/Redo, local save and recovery, read-only local view and portable project JSON. |
| Motion | Directional pulse, cable glow, endpoint emphasis, Focus Mode, magnetic snapping, navigation and Reduced Motion. |
| Hardware library | 28 exact reviewed hardware profiles, search/filter, favorite and recently used views, documented sources and backlog. Software assignments and configurable equipment are represented separately. |
| Workstations | Configurable GPU outputs, multiple DeckLink cards, supported socket modes, integrated or standalone audio on creation, component-specific ports and versioned snapshots. |
| Live I/O | Derived Source and Destination, device/component/port references, usage cues, aliases and Click to Locate. |
| Custom devices | Device Builder, My Equipment, groups and reusable profiles, versioned import/export, explicit hardware change impact review and Undo. |
| M1.4 | Technical patch table, true Full with all physical rows, compact and connected rendering, stable anchors, local Signal Labels, detailed Port Notes, direct inheritance, cable captions and per-instance header color. |

## Exact model inventory

| Manufacturer | Profiles | Models |
|---|---:|---|
| Blackmagic Design | 21 | ATEM 2 M/E Constellation HD · ATEM 2 M/E Constellation 4K · ATEM 4 M/E Constellation HD · ATEM 4 M/E Constellation 4K · Blackmagic Videohub 20x20 12G · Blackmagic Videohub 40x40 12G · DeckLink Duo 2 · DeckLink Duo 2 Mini · DeckLink Quad 2 · DeckLink Quad HDMI Recorder · DeckLink Mini Recorder 4K · DeckLink Mini Monitor 4K · Micro Converter HDMI to SDI 3G · Micro Converter SDI to HDMI 3G · Micro Converter BiDirectional SDI/HDMI 3G · Micro Converter HDMI to SDI 12G · Micro Converter SDI to HDMI 12G · Micro Converter BiDirectional SDI/HDMI 12G · Mini Converter SDI Distribution · Mini Converter SDI Distribution 4K · HyperDeck Studio HD Mini |
| AVMATRIX | 4 | SD1141 · SD1191 · SD1151-12G · SD2080 |
| Behringer | 1 | U-PHORIA UMC202HD |
| Focusrite | 2 | Scarlett 2i2 3rd Gen · Scarlett 2i2 4th Gen |

The [machine-readable source register](../../data/equipment/manufacturer-source-register.json) contains the exact physical interface inventories, document links and unresolved model backlog. [Manufacturer engineering notes](../42_M1_2_HARDWARE_AND_MAPPING.md) document restrictions. Board variants and driver-specific paired configurations outside the reviewed data remain pending. No physical test rig was used for the catalog.

[Source-to-evidence map](12_CODEBASE_MAP.md) · [Delivery limitations](07_KNOWN_ISSUES.md)
