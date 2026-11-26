# Frontend architecture observations

**OBSERVED.** The application presents a landing view and an editor at /app. A page strip and event title are above the desktop workspace. Left-side tabs expose devices and cloud library. The main workspace has a toolbar, an overlay for the empty state and a minimap. An inspector placeholder changes the expected working area on the right. Reports and auth open over the workspace. See E01, E02, E06, E08–E13.

**OBSERVED.** The empty `main` contains a positioned world element and an SVG with the same measured rectangle. The minimap has a separate SVG. The desktop world was 9600 × 7200 CSS pixels as measured on screen at the default 80% readout. These dimensions describe an empty-render snapshot. Inferring the reference coordinate limits, node renderer or edge implementation from that observation would require a populated test.

**INFERRED.** The page strip suggests page-scoped views and the two mode buttons suggest interaction policies. The state store, routing state, rendering order for real nodes and cables, lazy-loading boundaries and synchronization state machine remain unknown.

**PROPOSED.** Separate diagram commands, viewport state, transient pointer state, route caches, rendering and persistence behind typed boundaries. Route lookup and hit testing may work against immutable scene snapshots so overlay changes cannot trigger document commits. [Module and state diagrams](20_INDEPENDENT_ARCHITECTURE.md)
