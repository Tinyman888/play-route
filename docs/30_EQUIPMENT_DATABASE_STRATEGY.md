# Equipment database strategy

## Ownership and launch targets

Maintain an independently authored and versioned equipment catalog. Two release sources are reviewed facts from official manufacturer/software documentation and original generic or synthetic templates. Plan for **24 reviewed hardware or software profiles** in the initial core bundle, plus generic devices for custom rigs and unconfirmed variants. Measure by workflow coverage, traceable port claims and configuration correctness. Count a separately marketed SKU or released software/edition configuration only with substantive differences and its own review. Product names identify compatible equipment; use original icons and copy no vendor manuals, photographs, logos or descriptions into the app without their applicable permission.

| Priority | Template families | Primary starting sources |
| --- | --- | --- |
| P0 | ATEM Video Switchers, DeckLink cards, HyperDeck-class recorders and monitoring. Select exact SKU and variant | [Blackmagic ATEM technical specifications](https://www.blackmagicdesign.com/products/atemtelevisionstudio/techspecs/W-ATC-05) · [DeckLink technical specifications](https://www.blackmagicdesign.com/products/decklink/techspecs) |
| P0 | vMix and OBS software endpoints by tested version/edition and feature set; separate host PC, GPU and capture hardware | [vMix output documentation](https://www.vmix.com/help29/SettingsOutputs.html) · [OBS source guide](https://obsproject.com/kb/sources-guide) |
| P0 | Camera/reference, monitor, SDI/HDMI converters, distribution amplifiers, capture and recording | [AJA 12GDA](https://www.aja.com/products/12gda) · [Sony camera support](https://www.sony.com/electronics/support/studio-and-broadcast-cameras-live-system-cameras) |
| P0 | Audio desk, stage box, Dante/Ethernet switch, intercom station or interface | [Yamaha DM3 manual](https://data.yamaha.com/download/files/2165762) · [Audinate routing guide](https://dev.audinate.com/GA/dante-controller/userguide/webhelp/content/routing_media.htm) · [Riedel Artist](https://www.riedel.net/intercom/artist/) · [NETGEAR M4250](https://www.netgear.com/support/product/m4250) |
| P1 | NDI gateway, SRT encoder/decoder, LED processor, timecode/genlock/tally, modular routing and patch panels | [NDI documentation](https://docs.ndi.video/all/developing-with-ndi) · [SRT upstream](https://github.com/Haivision/srt) · [NovaStar VX1000 specifications](https://oss.novastar.tech/uploads/2023/06/VX1000-All-in-One-Controller-Specifications-V1.4.0.pdf) |
| Generic | Observer/game PCs, replay server, endpoint PC, VLAN bridge, unnamed panel/splitter, custom LED receiving line | Original generic profiles, explicitly configurable and labeled unverified for particular hardware |

These are source leads and coverage priorities. They authorize future catalog authors to verify facts for their chosen profile and version. They do not publish reviewed templates in Phase 1.5. For example, Blackmagic lists DeckLink Duo 2 and Duo 2 Mini separately with different connector descriptions. A configurable SDI connector remains one socket, with selectable role and capacity. The vMix documentation distinguishes output assignment and edition capabilities. Document those prerequisites on each software profile and keep software flow endpoints distinct from device sockets. [DeckLink specifications](https://www.blackmagicdesign.com/products/decklink/techspecs) · [vMix outputs](https://www.vmix.com/help29/SettingsOutputs.html)

## Normalized model

| Record | Key fields and constraints |
| --- | --- |
| Manufacturer | Stable internal ID, display name, aliases, trusted official origins and reviewer-maintained redirects |
| Catalog template | Template ID, immutable revision, model/variant/SKU/region, lifecycle status, display aliases, category, minimum metadata, configuration requirements, publication digest and audit references |
| Port prototype / socket | Stable prototype key, exact printed name or verified logical label, role including bidirectional, connector family/form factor and relevant keying or gender, medium, side/order hint, mode group, max physical terminations, normalized capability IDs, provenance by fact |
| Signal capability | Domain, direction by mode, transport, profile/rate/range, media, audio/channels, accepted format constraints. Record supported, optional, unknown, or unavailable in a stated mode |
| Slot/module | Chassis template ID, named slot index and width, allowed modules, shared port and bandwidth rules, parent/sibling constraint |
| Mode and route mapping | Named mode, prerequisite firmware/driver/edition and dependencies, port role and transport overrides, valid concurrency, internal default or selectable transform and unknown route state |
| Source and claim | Source URL, publisher, document/revision/version, date observed, model/variant and field pointer, section/page, normalized fact, supported/ambiguous flag, author/reviewer and review date |
| Template instance reference | Copied port snapshot plus origin template/revision. Device and port IDs allocated on insert. Explicit user-approved promotion and side-by-side migration only |

Use controlled vocabularies for connectors and protocols, with reviewed aliases. Port counts are derived: count physical sockets once, active roles by profile, channels and subscriptions separately. Model BNC vs mini-DIN as distinct connector variants, and HDMI→SDI as explicit converter, preserving which formats are accepted. A switch port can carry declared logical flows without becoming multiple Ethernet sockets. A template with unknown port count or connector fact cannot be published as reviewed for that field. Use display examples/audio channel labels only with provenance.

### Curation and change control

1. Create proposed catalog entry with exact SKU/model, version, region and workflow gaps. Search official manual, technical PDF or official model sheet. Record field pointers and supersession.
2. Normalize hardware sockets and port labels from official panel/manual evidence. Reconcile advertised totals, configurability, spare/optional modules and transport details. On conflict, scope by revision/region or mark unknown. Do not infer connector variants from a photo alone.
3. Author two fixtures for tricky profiles, one valid and one invalid. Fields required to validate licensing facts, port rules, modes and provenance are checked in CI. Record synthetic fixtures as synthetic throughout.
4. Second reviewer signs off critical fields and counts against source. Publish immutable version with content hash, compatibility checks, change summary and activation timestamp. Local clients activate only verified supported snapshots and retain prior valid copy.
5. Deprecate when superseded. Do not rewrite prior project snapshots. Upgrade preview maps old→new port keys, shows added/changed/removed endpoints and allowed reassignment. Preserve current graph until confirmation and explicit resolution. Roll back activation by changing the published catalog pointer.
6. Re-audit quarterly and upon manufacturer document changes or reported discrepancy. Keep owner accountable for support queue and before-event regression. A stale URL can remain with archived title/version and status; avoid redistributing copies unless permitted.

## Pilot and release evidence

Use Phase 1 [synthetic equipment](../data/equipment/synthetic-templates.json) and [ports](../data/ports/port-examples.json) as migration fixtures. Extend synthetic tests for configurable SDI, dual-channel modes, simultaneous inputs/outputs, optional chassis modules, one-to-many network packet flow and patch panel normals. At release every reviewed entry has complete port-level provenance and two reviewers. Search supports 1,000 templates with p95 <100 ms, accepts aliases, works offline, and retains old projects when a template is retired. Use five representative workflow families for coverage: production video, esports capture/replay, AoIP/intercom, network contribution and venue LED/synchronization. Maintain a visible list of substitution gaps for the owner. [Release gates](34_TESTING_AND_RELEASE_GATES.md)
