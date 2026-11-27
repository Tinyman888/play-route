# M3.1.3 — Connector adaptation

The connection validator evaluates direction, availability, shared protocol, declared timing and the allowed range of the selected signal. It recognizes a documented physical connector pair and returns the applicable passive assembly requirement. Native USB A-to-B/C and XLR/TRS combo behavior continues as before.

| Passive assembly | Verified planning range |
| --- | --- |
| 75 Ω DIN 1.0/2.3 ↔ BNC | SD-SDI, HD-SDI, 3G-SDI and 3G-SDI Level A |
| 75 Ω Mini BNC ↔ BNC | SD-SDI, HD-SDI, 3G-SDI and 3G-SDI Level A |
| Standard HDMI Type A ↔ Mini HDMI Type C | Supported SD/HD timings. If format is unspecified, the assembly remains conditional. |
| Standard HDMI Type A ↔ Micro HDMI Type D | Supported SD/HD timings. If format is unspecified, the assembly remains conditional. |

Existing Mini-DIN SDI profile strings resolve to the DIN 1.0/2.3 coax family. Mini BNC, Micro BNC and DIN remain distinct. The SDI selection is limited to conservative 75 Ω assemblies. Mixed-connector 6G/12G-SDI and UHD HDMI require separately verified assemblies. In-field length, quality and signal integrity depend on the actual installed hardware.

The Inspector derives source and destination connectors, transport, declared timing and recommended assembly from the current endpoints and signal. A mixed-connector cable assembly and a separate adapter with suitable cable are alternative arrangements for the same link. The routed indicator is distinct from manually entered cable labels. It uses a compact symbol at intermediate zoom, and defers to Inspector at very low zoom, when a route is blocked, or when the route has no safe label position. Show Adapter Indicators is a local Settings preference independent from the manual label preference. Connection data retains existing IDs, colors and labels through reconnection and Undo/Redo.

Smart Converter Assist and Smart Fiber Link reuse the shared connection validator at commit. Adapted coax and HDMI segments introduce no extra device. Active hardware and every cable segment remain one editor transaction. Fiber retains the existing pair, module, topology, fiber type, rate and distance checks.

The Cable & Media shelf lists the four connector assemblies and two DeckLink accessories. Micro Recorder exposes either CABLE-BDLKMIR/HDMI or CABLE-BDLKMIR/SDI as one external input, depending on the selected assembly. SDI Micro can model two CABLE-BDLKMIR/SDI leads for external BNC input and output. Board connectors remain visible references. The selection belongs to the individual card and can persist in either a standalone profile or a workstation preset. Changing a connected assembly uses the existing review workflow. Studio 2, Studio 4K and Extreme family multi-connector harnesses remain reference-only until individual harness profiles can be confirmed. The SDI Micro reference lead stays informational.

[Blackmagic Design Quad 2](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-30) · [Blackmagic Design 2012 connector diagrams, archive copy](https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf#page=57) · [Amphenol RF 75 Ω connector catalogue](https://www.amphenolrf.com/en-us/assets/file/4065861615/) · [HDMI Licensing Administrator connector types](https://www.hdmi.org/spec/passive) · [Blackmagic Design Micro Recorder](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-29) · [Blackmagic Design SDI Micro](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-35)
