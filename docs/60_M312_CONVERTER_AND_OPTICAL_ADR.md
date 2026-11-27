# M3.1.2 · Converter and Optical SDI decisions

## Why these models

The catalog adds 13 documented profiles. The six existing Micro Converter profiles keep their v1 IDs and socket keys. Every added socket has a primary specification link. Only the electrical portion of SC2020-12G is active. SC2040-3G needs an official exact-variant source before it can be guaranteed. [Source and connector register](../data/equipment/m312-converter-source-register.json)

## Physical graph and video format

The existing project v4 document and IndexedDB name are retained. A port can optionally declare an active timing. The selected cable signal still describes the physical standard. A 12G-capable BNC does not imply a 12G signal. The catalog defines bounded input/output timing sets where the manual establishes exact timings. The same validator governs direct patching, import, reconnection, swaps and each physical segment of a chain.

The resolver checks direct compatibility before examining documented converter paths. Rules match directions, physical connectors, rates, exact timings, sharing constraints, device setup and usable ports. Unknown information produces a conditional choice. Mode/scaler requirements appear in the option. The app inserts a single converter for ordinary assistance. SC2030 has one active input. The Blackmagic Micro bidirectional models expose separate HDMI and SDI paths. SC2020-12G's electrical path requires cross-conversion mode on the chassis. Device setup is planned in the diagram and carried out separately by the operator.

A converter-derived Signal Label follows a connected fixed path and stops at an ambiguous input, incompatible SDI rate, cycle or four converter hops. The first explicitly authored label on a path takes priority. The computed label is not saved to the port. The system makes no ATEM, Videohub or other crosspoint assumptions.

## Transaction and placement

The existing command history holds one revision for the entire proposed change. Every new socket and cable is created in memory before commit. A converter-assisted reconnect retains the original cable ID, name, label and color on the copper segment attached to the unchanged endpoint. Fiber replacement retains them only on the source copper lead. The selected optical lead uses its own ID and length. Undo restores the exact original direct connection.

New nodes use Full display. Automatic placement uses projected dimensions and exact port anchors. The converter aims for the midpoint. Transmitter and receiver aim for separate positions near their endpoints. Manual placement previews the card and clearance. The existing M3.1 obstacle-aware router handles all additional cables.

## Optical media

The catalog keeps a physical SFP slot distinct from the generated LC transmit and receive connectors. Supported Blackmagic modules are selected explicitly. Each FE1121 TX and RX uses its bundled directional optical module. Pairing requires matched protocol, connector, fiber, topology, wavelength when documented, and an explicit same-family pairing. The app draws each optical leg in amber with the normal user color override. Planned length is optional and compared against the documented planning limit where one exists. A separate Optical Ethernet simulator, arbitrary SFP pairing, third-party fiber lead certification, and light-budget calculation are outside the milestone.

Changing or removing a module opens hardware impact review. The stable physical SDI and slot keys keep their IDs. The process requests approval for any invalidated connections before removing them.

## Current checks

- [M3.1.1 implementation and verification](59_M311_ADVANCED_EDITING.md)
- [M3.1.2 report and acceptance checklist](61_M312_OWNER_REPORT.md)
- [Requirement traceability](../data/m311-m312-traceability.json)
