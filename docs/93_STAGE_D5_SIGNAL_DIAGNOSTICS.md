# Stage D.5 Signal Diagnostics

## Workflow

1. Open **Diagnostics** in the Inspector header. Findings cover the current page.
2. Filter **All**, **Error**, **Warning** or **Information**. Counts cover the entire page. The list opens with 24 findings and offers **Show more**.
3. Choose a finding to locate the cable, port or device. Read the evidence and suggested correction. Use **Trace finding** to open the existing two-direction Signal Trace from the relevant cable or port.
4. Use the **Diagnostics** toggle or Escape to return to the Inspector.

The panel and trace are session state. Edits, undo and redo refresh findings after topology or configuration changes. Geometry-only changes reuse both the signal index and the diagnostic results. The panel does not write project data or make repairs. Schema v6 is unchanged.

## Evidence and false-positive safeguards

| Severity | Reports |
| --- | --- |
| Error | Missing physical endpoints and proven conflicts in the recorded connection, signal, format or supported processing path. Configured Videohub pass-through also reports incompatible planned input and output declarations. |
| Warning | Connected output missing a required feed or routing assignment, unknown cable signal, unverified cable compatibility, or embedded SDI output without a compatible planned video feed. |
| Information | Unmodeled source or hardware processing, partial ATEM composition, conditional passive HDMI assembly, configured redundant candidates and modeled feedback that may be intentional. |

The engine starts at connected outputs, follows indexed upstream dependencies, and does not require unused ports, optional audio inputs or an unused backup feed. An output-only source can be a planned boundary. A mixed-input device with no documented path is reported as unverified where relevant. Multiple outputs that share a missing input produce one finding, and a modeled feedback component produces one informational finding. Invalid physical connections are diagnosed where they occur. Proved incompatible crosspoints are excluded from diagnostic feedback traversal. ATEM composition, analog levels, exact live failover, unknown modes and out-of-model hardware remain unverified. Cable geometry routing and signal reachability are separate.

## Focused owner UAT

1. Open the [isolated preview](http://127.0.0.1:4330/) and **Open Control Room sample**. Open Diagnostics. Filter by severity, select a finding and check the canvas location and suggested action. Open **Trace finding**, then clear it.
2. From the sample, plan an assignment for an unconfigured connected ATEM or Videohub output. Confirm its finding changes. Undo and redo, then verify the updated counts and findings. A configured ATEM bus should still indicate partial provenance where applicable.
3. Open **Arena Signal Rehearsal**, then **Camera, Audio & Spectrum Workshop**. In a synthetic copy, remove the embedder's only compatible planned video feed and check its incomplete video warning. Reconnect it and check that unused audio and spare sockets do not create warnings.
4. Drag a device and check that findings stay consistent. Confirm opening the panel, filtering and tracing create no Undo entries.

The legacy ATEM Production Studio 4K and generic 8x8 matrix remain separate entries in the [hardware backlog](92_STAGE_D4_INTERACTIVE_TRACE.md#hardware-backlog).

If the preview stops, run npm exec -- vite preview --host 127.0.0.1 --port 4330 --strictPort from app after building. Keep the daily project origin on port 4317 separate.

## Verification and performance

Tested implementation 1dab7908b328e9a90edd442b13eff43c6ee850b6 passed 27 targeted Vitest checks and one targeted Chrome check. Final regression passed 122 Vitest and 91 Chrome tests, TypeScript and the production build. Build retained its bundle size and dependency directive warnings.

The 200-device, 400-cable synthetic fixture intentionally included mismatched pass-through rates and connected unassigned outputs. It reported 32 errors · 41 warnings · 0 info. First open, including the signal index and findings, took 58.5 ms. Across 24 warm reopens, median was 11.2 ms, p95 14.9 ms and max 20.8 ms. Headless Chrome 158.0.8127.88 with Reduced Motion. The measurement covers action to committed counts DOM and excludes import and paint. Run node scripts/benchmark-signal-trace.mjs --diagnostics in app while the isolated production preview is running.

## Owner acceptance

D.5 passed 17/17 with no additional feedback. Cumulative owner UAT reached 282/282. The focused Stage D integration gate passed against the verified D.5 production build. [Integration evidence](94_ADVANCED_INTERNAL_ROUTING_ACCEPTANCE.md)
