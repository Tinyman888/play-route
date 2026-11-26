# M1 implementation and test evidence

## Build and run

The source is in [app](../app/). The preview ZIP includes the prebuilt static application and a Windows launcher using the built-in Windows PowerShell runtime. Its HTTP listener binds only to `127.0.0.1:4317`. Keep the same host and port to reopen existing IndexedDB data. The engineering sources and test scripts are available independently of the launcher.

From the app directory with Node.js and npm installed, run `npm ci`, then `npm run dev`. Run `npm test` for Vitest, `npm run build` for strict typechecking and production build, and `npm run test:e2e` for Playwright with installed Chrome. Set `PLAY_ROUTE_TEST_URL` to the packaged loopback address to test the static preview. To rerun the renderer experiment, start Vite at port 4318, then run `npm run compare:renderers`. [Evidence files](../app/evidence/)

## Requirement coverage

The [101-requirement matrix](../data/product-requirements.json) and all milestone gates remain historical specification records. This table records M1 implementation status and boundaries alongside the original requirements.

| IDs | M1 result |
| --- | --- |
| UI-001, UI-003, UI-006–UI-010 | Home/Recent, local Help/Preview Terms/Privacy, theme, compact tablet/phone layouts, title action and native dialogs. Desktop keyboard and mobile simulation exercised. Theme follows OS in System; mobile labels typically require zoom |
| AUTH-001, PROJECT-001–PROJECT-003, PROJECT-005, PROJECT-009 | Guest local drafts, title validation, page creation and page-scoped views, File menu, local read-only mode, IndexedDB save with revision conflict fallback, recovery JSON. No authentication requests. Future cached PWA launch and full multi-tab reconciliation remain in later milestones |
| CANVAS-001–CANVAS-004, CANVAS-012 | Signed page-world, pan, pinch code path, wheel zoom, zoom clamp 10–400%, reset, fit, Select/Connect/Pan. Mouse and tablet touch-pan tested. Two-finger pinch and extreme layout fit have limited verification. Rendering clips to canvas; viewport culling is future work |
| NODE-002, PORT-001, PORT-003, PORT-005 | Place by click, drag/drop code path or centered keyboard action, stable move and cable endpoints, port picker, port geometry, direction and loopback/cycle diagnostics. Socket-specific direction applies to the actual link. Full internal signal tracing is M3 |
| SIGNAL-001, SIGNAL-003, SIGNAL-004, EDGE-001 | Signal filters and profiles independent of connectors, typed compatibility and inspector with cable endpoints. Generic connector matching and supported profile intersection cover M1 fixture set. Preview route has no clearance guarantee |

A limited JSON importer reads the Phase 1 v1 multicamera fixture and the M1 portable draft shape. It assigns an independent project ID on import. It is not a full v2 interchange implementation for unbuilt fields. Recovery inputs remain bounded to 20 MiB. Drafts save under IndexedDB compare-and-swap. Local settings and diagram revision are separate. Undo/Redo is in-memory, with up to 40 prior revisions per open app session and a new stored revision on replay. No platform-specific code enters the model or geometry.

## Results

| Check | Result |
| --- | --- |
| TypeScript and packaged build | Passed. Runtime scripts around 95.6 kB gzip. Vite logs an upstream Lucide client-directive warning in the SPA build |
| Vitest | 20 passed. Command revision, transform/property checks, fixture migration, connector/profile mismatch, capacity, loopbacks, removal and IndexedDB resume/conflict |
| Packaged preview in Chrome | 12 passed. Includes mixed HDMI/SDI, wrong cable, two independent projects and pages, recovery after blocked and failed saves, physical browser profile close/reopen, portable JSON, theme/focus, 390/768 touch layout and 768 touch-pan. No third-party request in the guest draw flow |
| Visual checks | Desktop dark/light and 390 px dark, viewport headless Chrome. No horizontal overflow or page errors in the capture checks |
| Device/profile coverage | Built app uses generic templates. Chrome tested on Windows. PWA-specific offline reload, actual phone/tablet hardware, larger browser matrix and full assistive-tech audit remain untested |

## Renderer comparison

The dev harness renders the same world geometry, cable points and four-sided equipment in custom HTML/SVG and XYFlow. On Chrome at DPR 1 and 2 and zoom 10%, 100% and 400%, maximum sampled anchor difference was 0.052 CSS px for custom and 0 CSS px (rounded) for the thin XYFlow spike. Both accepted keyboard endpoint and wire selection.

| Synthetic graph | Custom p95 | XYFlow p95 |
| --- | ---: | ---: |
| 100 devices, 150 edges | 12.0 ms | 10.1 ms |
| 250 devices, 400 edges | 18.7 ms | 7.0 ms |

There were 36 pointer samples per row. Timings approximate two animation-frame callbacks following a pan event in the dev harness. XYFlow was faster on these samples. Keep the custom renderer for M1 because it already gives the app one geometry authority and precise preview stubs, with no renderer library in the preview bundle. Revisit after equal-feature marquee, advanced lane routing, and validated production paint benchmarks. The experiment did not certify the later performance budgets. [Renderer evidence](../app/evidence/renderer-comparison.json)

## Known follow-up

Orthogonal previews may cross other cards or overlap each other. Very spread-out equipment cannot all fit at the 10% lower zoom bound. Browser data eviction, conflicting-tab recovery, and private mode are addressed by local recovery file, without automatic merge. A pointer path near an on-screen overlay may be easier to select from the inspector or port picker. Source and scripts retain the approved local-only milestone. M2 requires owner review.
