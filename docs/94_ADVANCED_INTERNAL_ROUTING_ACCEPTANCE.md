# Advanced Internal Routing Stage D acceptance

**PASS WITH NOTES.** Owner accepted D.5 at 17/17 with no additional feedback, bringing cumulative UAT to 282/282. The application is unchanged from 1dab7908b328e9a90edd442b13eff43c6ee850b6. Existing automated regression remains 213 passing checks (122 Vitest and 91 Chrome), plus passing TypeScript and build evidence. The integration gate adds one focused Chrome check against that D.5 production build. The full suite was not repeated.

## Integrated broadcast scenario

The [reproducible test](../app/tests/browser/stage-d-integration.spec.ts) runs a synthetic 13-device, 14-cable schema v6 project. Two cameras feed Videohub crosspoints and fan-out. ATEM Program and Preview feed AUX outputs. A primary and alternate SDI feed join external audio at an embedder. Its output goes through active distribution and SDI-to-HDMI conversion to a streaming input, with a second branch to regional production. A separate ATEM AUX receives a scaler whose configuration is unmodeled.

- All 14 physical cables route on canvas. Zoom, Fit and multi-node selection operate on the same diagram.
- Upstream tracing from the stream output identifies the conversion, distinct audio contribution and conditional video branches. Downstream tracing follows the correct camera through regional and streaming paths. Program and Videohub changes update the highlights. Separate Undo/Redo operations restore those changes.
- Diagnostics distinguish partial ATEM composition, redundant candidates and unsupported scaler processing. Trace navigation follows the scaler branch without implying its unknown upstream route or live state.
- The persisted IndexedDB project record and exported JSON remain identical before and after trace and diagnostics. Revision and Undo availability are unchanged. Routing edits then survive reload and export/import with cables, equipment groups and hardware configuration preserved. Import creates a separate project and leaves the original record intact.

Run the focused gate from app with the D.5 production preview running on port 4330. In PowerShell set PLAY_ROUTE_TEST_URL to http://127.0.0.1:4330/ and run npm run test:e2e -- tests/browser/stage-d-integration.spec.ts. The test uses an isolated Chrome context. Daily project storage on port 4317 is outside the gate.

## Limits and next milestone

These checks verify a planned topology. Live hardware, complete ATEM composition and unrecorded converter settings remain outside the model. Performance depends on topology and machine. Earlier synthetic 200-device/400-cable measurements recorded D.4 trace first click at 380.4 ms and warm p95 at 297.5 ms. D.5 Diagnostics opens at 58.5 ms cold and 14.9 ms warm p95. Those measures end at the committed DOM and exclude paint. Dense-canvas interaction limits remain recorded in the audit.

The separate hardware backlog entries for legacy ATEM Production Studio 4K and generic 8x8 matrix routing remain open. Token telemetry was unavailable. M4 requires a separate owner assignment.
