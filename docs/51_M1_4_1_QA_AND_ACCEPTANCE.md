# M1.4.1 · QA, performance and owner review

**Engineering verdict: PASS WITH NOTES.** This document records the original M1.4.1 delivery. The later owner UAT result was 10/13, with the three open findings and current approval gate recorded in the [Motion Design Lab decision](52_M1_4_2_MOTION_DESIGN_LAB.md).

## Owner UAT for M1.4

The owner reported **12 of 15 passed**. The baseline suite passed 64 automated tests on the unchanged M1.4 checkpoint. In a synthetic Esports Lab, long titles and mapped labels were clipped by fixed tracks, the caption toggle exposed generated Signal Labels, and a fixed 1,650 ms pulse had no trail and recreated its animation when geometry changed. See [baseline reproduction](../app/evidence/m1-4-1/baseline-repro.json).

| Area reviewed | Owner result in M1.4 | M1.4.1 engineering verification |
|---|---|---|
| Node readability, correct column order, all Full ports and adaptive node dimensions | 4 passed | Full inventory and port order retained. Adjustable sizes, wrapped rows and column bounds tested. |
| Text and column overlap | Failed | Long names, aliases, Signal Labels and direct references in adversarial layouts fit their columns in Chrome. |
| Anchor alignment, editable Signal Labels, direct propagation, Port Notes and header colors | 5 passed | Regression suite and live screen-space endpoint inspection passed. |
| Cable caption visibility | Failed | Custom cable names and labels show or hide with the toggle. Signal Labels stay in their fields and never generate a canvas caption. |
| Click to Locate | Passed | Locate, narrower view and route focus were tested. |
| Cable glow and pulse smoothness | Failed | Length-paced core and trail, restrained glow, endpoint halos, path continuity, animation timing under resize and Reduced Motion passed engineering checks. Visual acceptance is for the owner. |
| Mode switching and reopening a saved project | 2 passed | Connections and IDs survived. Dimensions survived save, export, mode changes and isolated Chrome restart. |

## Automated and application checks

| Check | M1.4 baseline | M1.4.1 |
|---|---:|---:|
| Unit tests | 37 passed | 39 passed |
| Desktop Chrome browser tests | 27 passed | 30 passed |
| Total | 64 passed | 69 passed, zero failed |
| Lockfile restore, typecheck and production build | Passed | Passed with the original lockfile |
| Official Windows launcher and controlled loopback | Verified at :4317 | Verified at :4317 |
| Storage compatibility | Historical M1.3 to M1.4 evidence | Isolated actual M1.4 to M1.4.1 replay at an unchanged origin |

Two new unit and three new browser cases cover minimum dimensions, older data, live port anchor coordinates at non-unit zoom, one Undo step, Escape, Reset Size, mode switches, export/import, Chrome reopening, long content and representative hardware (ATEM, Videohub, workstation with two DeckLinks, converter, distributor and an 80-signal-port custom router). Existing caption expectations were updated only for the authorized custom-only policy. The motion test reads the actual length-based duration and compares the position against the rendered SVG path. The isolated migration kept 11 devices, 10 cables, exact IDs, world positions and viewport, a port alias, My Equipment, theme and the caption visibility preference. It recorded zero external origins. No lint script is configured.

## Comparable performance from the production builds

Windows 11 Pro, Ryzen 7 5700X, 16 GiB RAM, Chrome 158 headless at 1440×900. The latest paired run used identical synthetic diagrams and a fresh Chrome context per workload. Import includes file decode, initial rendering and Playwright observation. Frame p95 is the 95th-percentile interval across 20 controlled frames per action. Typical median frame intervals for the stress workload were 6.9–7.0 ms on this machine.

| Devices / cables | Import ms | Pan p95 ms | Zoom p95 ms | Drag p95 ms | Selected pulse p95 ms | M1.4.1 resize p95 ms |
|---|---:|---:|---:|---:|---:|---:|
| 10 / 10 | 274.3 → 178.8 | 7.3 → 7.0 | 7.0 → 7.0 | 7.1 → 17.9 | 7.0 → 7.0 | 7.0 |
| 50 / 100 | 353.2 → 377.6 | 14.0 → 13.8 | 7.1 → 7.2 | 20.9 → 13.9 | 13.8 → 7.0 | 7.0 |
| 100 / 200 | 558.1 → 566.4 | 13.9 → 14.0 | 7.0 → 7.0 | 41.6 → 34.6 | 27.7 → 20.8 | 7.0 |
| 200 / 400 | 1191.9 → 1117.7 | 27.7 → 27.8 | 13.9 → 7.0 | 62.4 → 41.6 | 55.5 → 7.0 | 7.1 |

At 200 devices, selecting a cable took 336.5 → 292.5 ms. The longest selected-frame interval was 62.5 → 41.7 ms. The smaller diagram drag outlier did not repeat in the preceding pair (7.0 → 7.0 ms at 10 devices). The 50/100 import also changed direction in the preceding pair. Stress import improved in both pairs (1089.8 → 1055.0 ms in the preceding pair). Transient JS heap rose 35.0 → 52.5 MiB at the sampled step, while after Chrome collected garbage it was 27.9 → 28.0 MiB. Long tasks over the workload changed 57 → 56 at stress scale, with the longest 643 → 626 ms. React render counts and long-session memory were outside these measurements. The dataset supports improved tail times for pulse and drag in this stress test. Interactive responsiveness still varies by scale, hardware and scheduling.

[Raw paired runs and verification](../app/evidence/m1-4-1/) · [Rendering and motion decisions](50_M1_4_1_CANVAS_MOTION.md)

### Reproduce

Run the original and updated production builds on separate loopback ports. In `app/`, set `PLAY_ROUTE_TEST_URL`, `PLAY_ROUTE_BENCH_RELEASE` (M1.4 or M1.4.1) and `PLAY_ROUTE_BENCH_OUT`. Run `node scripts/benchmark-m14.mjs` sequentially for each build. The M1.4.1 run additionally measures resize. Use a short Playwright output directory on Windows so the temporary persistent Chrome profile can open IndexedDB.

To capture the running application, use `node scripts/capture-m141.mjs` with `PLAY_ROUTE_TEST_URL`, `PLAY_ROUTE_SCREENSHOT_DIR` and `PLAY_ROUTE_VIDEO_DIR`. The Playwright FFmpeg helper is needed only to record. The owner delivery contains ten screenshots and four actual recordings. The first screenshot is the M1.4 reproduction.

## Known limitations and owner checklist

- In a large existing layout, two separate devices may overlap when one grows. Moving or zooming the canvas still uses the existing workflow.
- Cable captions display where there is room. Names or labels remain in Inspector when a caption is shortened or omitted. Review PNG or MP4 evidence alongside live interaction if the path is short.
- Very dense diagrams still have occasional slow frames and the initial import may exceed one second on this test computer. The test scope is Windows Chrome.
- Advanced routing, internal ATEM/Videohub assignments, PWA and desktop installation remain future work.

- [ ] Open Esports Lab, select a graphics workstation, and drag the right-edge and bottom-right handles. Try Undo, Redo and Reset Size in Inspector.
- [ ] Narrow a node with long labels. Check that the rows wrap, the ports still align, and Full displays its complete inventory including the extra interfaces.
- [ ] Select a cable. Confirm that Signal Labels stay in the source and direct mapping, while a custom Cable label obeys the bottom-bar toggle.
- [ ] Use Click to Locate, drag an endpoint device, then reselect the cable. Check that the pulse follows the actual line, ends glow briefly, and Reduced preserves only static emphasis.
- [ ] Reopen a saved test project and confirm node size, view and connections. Export/import a copy if you want to verify portability.
