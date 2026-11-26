# Play Route technical stack decision

## Decision for the first authorized build

| Boundary | Choice | Why and what would overturn it |
| --- | --- | --- |
| Language and build | Strict TypeScript, React and Vite SPA. Portable static bundle and typed workers | Familiar maintenance and reusable UI primitives. Required entry budget ≤350 KiB compressed route JS before worker/catalog, p95 cold guest interactive ≤2.5 s on the baseline, no auth network dependency. Server-rendering the editor adds no launch capability |
| Renderer | Custom HTML device cards and SVG wire/annotation layers with shared world geometry. DOM overlays for focus and handles. Small-scene SVG minimap | Direct control of orthogonal stubs, lane bundles, pin interactions, viewport and export. Compare against XYFlow in isolated M1 spikes. If XYFlow meets the same acceptance and reduces maintained interaction code materially without dual geometry/state, reconsider with an ADR |
| Graph and UI state | Pure validated project commands and immutable normalized model. Zustand selector subscriptions for view/model bindings, per-gesture refs/local state for pointer moves | One graph authority, fewer broad React renders. Use a small dedicated event/selector store if Zustand adds unnecessary coupling. Renderer-state coupling is a benchmark rejection |
| Design system | Tailwind CSS for authored token-based styles and selectively adopted shadcn/ui primitives for menus/dialogs/forms. Original theme and components for diagram surfaces | Rapid accessible UI baseline with controllable local source. Audit Radix/Base or any transitive primitive actually selected. Keyboard focus, reduced motion and contrast tested after styling |
| Routing | Dedicated module Web Worker with in-house grid baseline and sparse visibility-graph candidate, exact small-scene oracle. No WASM dependency in initial candidate | Avoid main-thread stalls, preserve pin/corridor semantics, use measured thresholds and transparent search diagnostics. Alternative library subject to quality and license gates |
| Local storage | IndexedDB native transactional adapter and versioned offline app/catalog cache. BroadcastChannel for notifications, transaction for correctness | Guest recoverability, cross-tab compare-and-swap, 20 MiB file path and queue. Per-browser quota and eviction require recovery download |
| Cloud later | Own API boundary backed by Supabase Postgres/Auth and private Storage as optional managed-service recommendation | Transactional revision checks, identity and role policies, reduced maintenance. Keep local model independent and prove portability. Revisit managed vs self-hosted PostgreSQL/OIDC when budget, data region or policy differs |
| Distribution | Vercel is preferred static/preview host after authorization. Keep Vite `dist` artifacts provider-neutral, API thin Node adapter or alternative compatible endpoint | Static/PWA app, user-authenticated metadata API and download/links. Keep ≤2 MiB API chunks and direct scoped uploads for large payload. No private document content at the CDN edge cache |
| Test | Vitest for deterministic unit/integration, Playwright for cross-browser full flows and measured performance. Real Chromium/Firefox/WebKit plus iOS/Android smoke | Test pure commands and route/collision kernels cheap, then actual input, IndexedDB and export behavior. Check browser test runner/binary licensing separately |
| Files | DOM-independent vector scene, Canvas or OffscreenCanvas for PNG, evaluate pdf-lib for vector PDF, plain stream writer for CSV. Standard escaped standalone SVG | Retain exact anchors, label placement and immutable revision. Validate embedded licensed font and text extraction; swap PDF backend if shaping, pagination or memory gates fail |

[XYFlow custom edges](https://reactflow.dev/examples/edges/custom-edges) · [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) · [Browser storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) · [Vite hosting](https://vercel.com/docs/frameworks/frontend/vite) · [Vercel request limits](https://vercel.com/docs/functions/limitations)

### XYFlow versus custom renderer check

Use identical world model and routes in both thin M1 experiments. Compare (1) hit target and port precision ≤1 CSS px at all zoom/DPR combinations; (2) exact pins/stubs and lane transitions using custom edge renderer; (3) gestures and accessible focus with low-motion modes; (4) frame timing/heap at 100/150 and 250/400; (5) app JS budget and (6) maintenance and duplicative state. Build two high-risk port/cable interactions and a marquee. A renderer that requires syncing independent selection or geometry authorities or loses exact pins fails. Choose custom HTML/SVG as the default. Keep adapter contracts stable so a tested alternative remains possible.

## Module and trust boundaries

```text
Editor / Viewer shell → interaction controller → command bus → graph + history
          ↓                                      ↓                    ↓
  preferences and viewport                 compatibility & trace   local transaction/outbox
          ↓                                      ↓                    ↓ optional
     scene projection                    route worker/cache       API → Postgres/Auth/Storage
          ↓                                      ↓                    ↓
HTML/SVG layers and hit targets       frozen export/report scene   scoped viewer manifest
```

- Domain owns UUIDs and validation. Neither renderer implementation nor graph library commits changes directly. Derived selectors read normalized state. Pointer operations send one committed command after preview and use no remote calls.
- Worker protocol has versioned DTOs, no DOM objects, route kernel deterministic for identical input, job cancellation and measured resource budgets. Rebuild on schema or worker capability drift. Export reads immutable graph + route state and reads no editor visual overlays.
- Local store uses scoped transactional checkpoint, ops, templates and preferences. Network failures stay independently recoverable. No provider key or share token in portable files.
- Cloud auth and membership enforce ownership in server commands and RLS for exposed tables. Prefer least-privilege authenticated operations and protected server secrets. Ensure any exposed table has RLS and grants allow only actual roles. Verify storage paths, upload digest, idempotency and compare-and-swap under transaction. Validate public viewer scope for every chunk, including report capability and cross-page references. No analytics in default production app. [Supabase auth architecture](https://supabase.com/docs/guides/auth/architecture) · [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage policies](https://supabase.com/docs/guides/storage/security/access-control)
- Vercel hosts static assets and narrow service endpoints. Portable fallback is any compatible static host plus own API/managed PostgreSQL. Plan to stable limits and keep large uploads in private storage. Validate regional residency, quotas, backups, restore and operating cost before committing spend.

## Play Route foundation decisions

- **ADR-07 Shared core with platform adapters.** Browser and installable PWA share command validation, graph and equipment data, trace, routing and reporting. Use IndexedDB for initial persistence. Define a host-independent storage and file I/O interface where implementations differ. A future Tauri/Rust Windows wrapper validates WebView, workers and offline startup, then compares browser-backed persistence, SQLite and filesystem adapters against the same portable format and durability criteria.
- **ADR-08 Separate local capabilities, authorization and future entitlements.** Local core actions depend on the document and local storage. Cloud operations rely on existing project roles and share scope. A later commercial adapter may evaluate separately approved optional capabilities. Account loss, subscription expiry or billing unavailability leaves local creation, editing, saves, recovery, import and basic export accessible.
- **ADR-09 Product metadata and provider boundaries.** Drive application naming and language from [product config](../data/product-config.json). The preferred source repository is private GitHub. Vercel and Supabase are preferred for authorized service milestones. Document plan eligibility, quotas, cost and region before committing. The approved app subdomain uses the existing Rumahweb domain; preserve unrelated DNS. [Infrastructure plan](38_INFRASTRUCTURE_PLAN.md)

## License and distribution

Upstream distribution positions reviewed as of 2026-11-26. Recheck exact resolved versions, license notices, fonts, generated UI source, test binaries and transitive dependencies when locking packages. Store SBOM and licenses with release artifacts. Maintainers own the inventory and disposition of unreviewed packages.

| Component | Upstream license / obligation to check |
| --- | --- |
| React, Vite, Zustand | MIT for upstream projects. Preserve copyright and license notices. [React](https://github.com/facebook/react/blob/main/LICENSE) · [Vite](https://github.com/vitejs/vite/blob/main/LICENSE) · [Zustand](https://github.com/pmndrs/zustand/blob/main/LICENSE) |
| TypeScript, Playwright | Apache-2.0. Preserve applicable notices and license conditions for shipped tooling or artifacts. Browser binaries are separately licensed. [TypeScript](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) · [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) |
| XYFlow, Tailwind, shadcn/ui, Vitest | MIT upstream. Verify component/registry dependencies separately when copying shadcn source and inventory optional tooling. [XYFlow](https://github.com/xyflow/xyflow/blob/main/README.md) · [Tailwind](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE) · [shadcn/ui](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md) · [Vitest](https://github.com/vitest-dev/vitest/blob/main/LICENSE) |
| Supabase JS, pdf-lib | MIT upstream. Managed Supabase and Vercel services have separate terms and costs. PDF fonts/embedding have independent terms. [Supabase JS](https://github.com/supabase/supabase-js/blob/master/LICENSE) · [pdf-lib](https://github.com/Hopding/pdf-lib/blob/master/LICENSE.md) |
| libavoid, elkjs | Candidate experiments only. libavoid router sources identify LGPL-2.1-or-later, with separate commercial terms where available. Review selected library/bindings and distribution before adopting. elkjs EPL-2.0 requires notice and covered source handling where applicable. [libavoid file header](https://github.com/mjwybrow/adaptagrams/blob/master/cola/libavoid/router.cpp) · [elkjs](https://github.com/kieler/elkjs/blob/master/LICENSE.md) |

No manufacturer SDK is required to describe its protocol in the catalog. Company names and trademarks are descriptive and software behavior cited, with separate permission for any bundled brand assets. Release gate includes approval for non-permissive packages, service terms, publication region and data retention. [Routing analysis](29_ROUTING_ENGINE_SPECIFICATION.md) · [Testing and gates](34_TESTING_AND_RELEASE_GATES.md)
