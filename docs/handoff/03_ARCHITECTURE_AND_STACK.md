# Architecture and stack

Vite builds a static React + TypeScript app. The editor uses HTML equipment nodes and SVG cables. Zustand handles editor state, history and preferences. IndexedDB stores projects, viewport preferences and My Equipment. Tailwind's Vite integration and app CSS supply styling. Lucide provides icons. All core editing is local. XYFlow is an evaluation dependency confined to the renderer experiment.

1. Graph writes enter through `applyCommand` in `app/src/domain/commands.ts`, return a new revision, and queue through `app/src/store.ts`.
2. Device identities, port IDs, cable IDs and page IDs remain stable across reads. Snapshot versions remain bound to instances. Hardware replacement is previewed and requires an explicit resolution for invalid cables.
3. `patch-layout.ts` derives geometry from the raw graph and view mode. `geometry.ts` shares anchors across hit tests, rendering and interactive routes. Automatic obstacle-aware routing uses the existing HTML/SVG scene. The pulse and hit area share the same rounded SVG path. Motion for React handles settings and endpoint emphasis.
4. `portable.ts` reads project v1–v4. v4 writes current instance annotations, cable color overrides and placement defaults. Schema definitions live in `data/schemas/`. Immediate mapping is derived from cable endpoints. Hardware internals and logical trace remain deferred.
5. Browser persistence uses loopback origin `http://127.0.0.1:4317/` and database `play-route.local.v1`. Keep them stable. Theme and motion preferences use local storage. The normal preview serves `app/dist` relative to the PowerShell script.

[Architecture and stack decisions](../31_TECH_STACK_DECISION.md) · [Independent routing proposal](../29_ROUTING_ENGINE_SPECIFICATION.md) · [M1.4 ADRs](../46_M1_4_PATCH_TABLE_AND_ANNOTATIONS.md) · [Codebase map](12_CODEBASE_MAP.md) · [M3.1 decision](../56_STAGE_D_INTELLIGENT_ROUTING.md)
