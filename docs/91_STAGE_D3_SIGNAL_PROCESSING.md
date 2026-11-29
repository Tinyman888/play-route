# Stage D.3 Signal Processing Integration

## Hardware audit and modeled paths

| Existing profiles | Signal graph behavior | Manufacturer source |
| --- | --- | --- |
| Blackmagic Micro Converter HDMI to SDI, SDI to HDMI and BiDirectional, 3G/12G | Fixed transport conversion, independent directions where present, same signal on SDI loops, and planned fan-out from one input to its outputs | [Micro Converter specifications](https://www.blackmagicdesign.com/products/microconverters/techspecs) |
| Blackmagic Mini Converter SDI Distribution and Distribution 4K, AVMATRIX SD1141, SD1191, SD1151-12G | Fan-out to modeled electrical outputs with compatible rates. The SD1151-12G optical slot remains reference only. | [Blackmagic specifications](https://www.blackmagicdesign.com/products/miniconverters/techspecs) and [AVMATRIX specifications](https://avmatrixjp.net/product/distributor/) |
| Blackmagic Mini Converter Optical Fiber 12G, AVMATRIX FE1121 and FE1121-12G TX/RX | Optical transmit and receive match electrical and optical SDI rates. The Blackmagic host requires a supported SFP to expose the paths. FE1121 receivers can feed multiple electrical outputs. Optical links require a verified pairing. | [Blackmagic specifications](https://www.blackmagicdesign.com/products/miniconverters/techspecs), [FE1121](https://www.avmatrixusa.com/avada_portfolio/3g-sdi-fiber-optic-extender/) and [FE1121-12G](https://avmatrixjp.net/download/spec/spec_fe1121-12g_v.1.0.pdf) |
| AVMATRIX Mini SC1112, Mini SC1221, SC1112-12G and SC1221-12G | Fixed conversion and documented loop outputs present in the profile | [AVMATRIX converter catalog](https://www.avmatrixusa.com/product/signal-converter/), [Mini SC1112](https://avmatrixjp.net/product/signal-converter/sc1112/) and [Mini SC1221](https://avmatrixjp.net/product/signal-converter/sc1221/) |
| Blackmagic Mini Converter Audio to SDI 4K | Separate audio contribution and SDI video candidates. Four balanced analog input channels or eight AES/EBU channels across four jacks. Primary and backup are alternatives. Audio requires an SDI video feed. | [Converters manual, pp. 67-70](https://documents.blackmagicdesign.com/UserManuals/BlackmagicConvertersManual.pdf) |
| AVMATRIX SC1120 | Primary/backup video candidates for HDMI. Actual scale settings, audio composition and loop selection remain unknown. | [SC1120 manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/SC1120-User-Manual-2017.1.15.pdf) |
| AVMATRIX SC2030, SC2031, SC2020-12G, SD2080 | Paths that depend on a selector or DIP mode stay unknown. Verified direct SC2020-12G loops remain modeled. | [SC2030](https://avmatrixjp.net/product/signal-converter/sc2030/), [converter catalog](https://www.avmatrixusa.com/product/signal-converter/), [SC2020-12G](https://www.avmatrixusa.com/avada_portfolio/sc2020-12g-12g-sdi-hdmi-2-0-bidirectional-converter/) and [SD2080](https://avmatrixjp.net/product/distributor/) |

## Semantics and data safety

Processing edges reuse physical endpoint IDs and existing internalLinks for fixed paths. Edges describe the kind of processing and compatible input/output signal pairs using local port declarations and connected cable signals. A transform retains upstream provenance. Passive adapters annotate physical cable edges with the same signal type. Trace describes planned dependencies and alternatives, with diagnostics for unconfigured or incompatible paths and missing video feeds. It does not validate a complete end-to-end operating mode. The existing branching, convergence and feedback traversal remains cycle safe.

Inspector shows the embedder's planned mode, channel capabilities and backup policy. **Configure hardware** and **Configure Optical Module** still use the existing review and history transactions. Schema v6 and older supported imports use the same format. Audio mode and optical module come from existing profile snapshots. Hardware edits invalidate the signal index. Move/resize, physical route geometry and Signal Label's separate four-hop policy are unaffected.

Live input lock, output SDI audio channel slots, unrecorded converter modes, unsupported formats and full tracing UI remain outside this checkpoint. Existing dense diagram performance limits still apply. No new timing benchmark.

## Focused owner UAT

1. Open the isolated preview at http://127.0.0.1:4328/. Open Arena Signal Rehearsal, then choose Camera, Audio & Spectrum Workshop. Or create a synthetic project with **Mini Converter Audio to SDI 4K**.
2. Select the embedder. Confirm **Signal processing** shows the current mode and identifies alternate SDI as backup. In **Configure hardware**, switch to AES/EBU. Review any incompatible analog cable before applying. Verify eight input channels and check Undo/Redo.
3. Duplicate With Attributes, change the copy's audio mode independently, then export and reopen the synthetic project. Check mode, ports, and cables on both copies.
4. Check a documented copper to fiber pair using the existing cable planner, and verify the cables keep their IDs when moving a node. In a synthetic Control Room project, verify the Videohub and ATEM editors still open.

If the preview stops, run npm exec -- vite preview --host 127.0.0.1 --port 4328 --strictPort from app after building. The preview uses its own origin. Use synthetic projects only.

## Verification

Tested implementation bde93df63a3b884cce0edbe0d1a641a0f29648d0 passed 25 targeted Vitest tests and 3 targeted Chrome tests. Final integration passed 114 Vitest tests, 87 Chrome tests against the isolated production build, TypeScript and the production build. Vite reported bundle size and dependency directive warnings. Owner UAT passed 10/10, cumulative 249/249, with no additional feedback. Session token telemetry was unavailable.
