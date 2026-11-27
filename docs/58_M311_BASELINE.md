# M3.1.1 baseline checkpoint

The owner reported M3.1 acceptance at 26/26. Motion and navigation 5/5, appearance and settings 5/5, equipment and page workflow 6/6, cable editing and routing 6/6, final regression 4/4. The approved Cinematic values and editor visuals carry forward.

The clean starting commit was 0fd9ba23036bd77f72fc585353331f752fe75a24. The production launcher identified the normal preview. A fresh run of the starting source passed 51 logic and 42 Chrome tests, and type checking passed. Baseline captures include the Settings, port locate behavior, theme previews and color wheel. Fresh performance measurement uses the existing separated rack-lane workload and the original production build.

A cable stores its own ID and exact device/port pairs. Ports have unique per-instance IDs and reviewed hardware profiles retain their separate physical keys. The authoritative validator uses physical role, mode, connector, overlapping capabilities, occupancy, shared channels and loopback checks. Mapping and its inherited Signal Label are derived from current endpoints. Routing is a disposable cache that updates for endpoint, lane and rectangle changes. Undo/Redo operates on project snapshots through the existing command store.

The old clipboard uses a structured clone of the selected instance and copies Signal Labels and Port Notes with its hardware. Presets already share the local My Equipment store and are versioned independently of placed devices. The Software Systems shelf exposes two zero-port assignment placeholders, vMix and OBS Studio. Both have no patchable logical interface. Hide their placement shelf and retain old project decoding and workstation software assignments.

The gear catalog stores reviewed manufacturer source URLs and physical sockets. Existing HDMI/SDI converters use the same ordinary device snapshots. No explicit optical SDI transport or module states exist in the baseline. Project documents are v4, IndexedDB remains play-route.local.v1 and the preview origin remains http://127.0.0.1:4317/.
