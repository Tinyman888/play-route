# Stage D.4 Interactive Signal Tracing

## Workflow

- Select a cable and choose **Trace Signal** in Inspector, or use its context menu.
- Select a device, expand or search its port list, and choose **Trace Signal** on one physical port. Port rows and visible port handles on the canvas also offer the action in their context menu.
- The default is **Both directions**. Choose **Upstream** or **Downstream** in the trace panel. A cable origin follows upstream from the source socket and downstream from the destination socket. A port origin starts at that exact socket.
- The canvas retains cable colors and route diagnostics. Trace emphasizes reachable cables and sockets, and dims unrelated unselected devices and cables while leaving their controls usable. Traced cables are temporarily visible even if their signal category is filtered. The filter setting is preserved.
- The Inspector lists the origin, terminal endpoints, processing and assignments, unknown or conditional states, and feedback cycles. An uncabled port can be a terminal of a planned internal path. The listed endpoints represent graph reachability.
- Use **Clear Trace** or Escape. Escape closes an open context menu or cancels an in-progress editing gesture first. Removing the origin or switching pages clears the trace. Undo can restore an origin's graph object without resuming the cleared trace.

## Semantics and scope

The trace uses indexed signal traversal. It distinguishes configured Videohub and AUX assignments, partial ATEM Program/Preview composition, conditional primary/backup video sources, and separate audio contributions. Feedback edges are reported and traversal terminates. Unknown states identify gaps in the plan. The physical route status remains independent of signal reachability.

Trace consumes the current project page and reacts to changes and Undo/Redo. State is held in the editor session. It does not create a project revision, history entry or schema migration. Node moves and resizes reuse the signal index. The trace does not add animation or affect the existing primary cable pulse and Reduced Motion behavior. The model still cannot confirm live signals, scaler settings or a full Program composition. Closed sections render their details only when opened.

## Hardware backlog

- **Legacy ATEM Production Studio 4K.** Verify the exact chassis and documented routing capabilities before creating a dedicated profile or adding its routing adapter.
- **Generic 8×8 matrix.** Define explicit supported transports, ports and independent output assignments. Avoid inferring a matrix from port count.

## Focused owner UAT

1. Open http://127.0.0.1:4329/ and use **Open Control Room sample**. Select a cable and use **Trace Signal** in the Inspector. Change direction and confirm dimmed elements remain selectable. Inspect the endpoints and clear with Escape.
2. Find an ATEM or Videohub physical port under **Ports**, then trace it. Apply a planned assignment and inspect the updated path, including ATEM's partial provenance. Undo and redo the assignment while the trace remains active.
3. In a disposable synthetic project, delete a traced cable away from the origin and observe the update. Delete the origin and confirm the panel closes. Verify the ordinary cable selection pulse still respects Reduced Motion.
4. Reopen the synthetic diagram and confirm the former trace is absent. Compare the saved project with the intended graph edits only.

For local restart, run npm exec -- vite preview --host 127.0.0.1 --port 4329 --strictPort from app after building. Use only synthetic projects on this separate origin.

## Verification

Implementation 1d3a801cf255d528554b6357831a96b98fce1f76 passed 23 targeted Vitest checks, 3 targeted Chrome checks, 116 full Vitest checks, 90 full Chrome checks against production preview, TypeScript and production build. Build reported existing bundle size and dependency directive warnings.

The benchmark highlighted all 400 cables on a synthetic 200-device diagram. First click to committed trace status was 380.4 ms. Across 24 warm switches to the 400-cable downstream trace, median was 195.2 ms, p95 297.5 ms and max 322.7 ms. Measurement excludes import and paint, uses headless Chrome 158.0.8127.88 and Reduced Motion, and is specific to this fixture and machine. Run node scripts/benchmark-signal-trace.mjs from app while the isolated preview is running.

## Owner acceptance

The owner explicitly confirmed “all pass”. All 16 items were accepted by manual override. The raw checklist had 16 unmarked items. Cumulative owner UAT is 265/265. Automated regression passed 206 checks. Session token telemetry was unavailable.
