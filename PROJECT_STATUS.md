# Play Route by PlayMedia · Authoritative checkpoint

| Item | Status |
|---|---|
| Workspace | `D:\Main Repo Folder\Play Route` |
| Active agent | Codex. Hermes onboarding deferred. |
| Working stage | M3.1.4 Professional Cable Routing & Interaction Refinement · owner review |
| Active local branch | `feat/m314-professional-routing` |
| Local lab branch | `lab/m1.4.2-motion-design` |
| Normal editor | Local M3.1.4 preview. [Editor](http://127.0.0.1:4317/) |
| Separate lab preview | [Motion Design Lab](http://127.0.0.1:4341/) · [Source and startup](labs/motion-design/README.md) |
| Owner UAT | Cinematic Motion Design Lab configuration approved. M3.1 was owner-approved at 26/26. Integrated M3.1.1–M3.1.3 was owner-approved at 61/61. Overall disposition PASS WITH NOTES. Historical results were M1.4 12/15 and M1.4.1 10/13. |
| Verification | [M3.1.4 owner report](docs/76_M314_OWNER_REPORT.md) · [Verification](docs/74_M314_VERIFICATION.md) · [Delta checklist](docs/75_M314_OWNER_CHECKLIST.md) · [Requirements matrix](data/m314-traceability.json) |
| Remote | Private [Tinyman888/play-route](https://github.com/Tinyman888/play-route) preserves `m1.4-handoff` at `d83a7660742103829cbe1c4f0a8d7a1de767185d`. The integrated branch remains local and requires separate push authorization. |

The owner’s next step is to review the seven M3.1.4 refinements in the verified local build. [Protected baseline](docs/70_M314_BASELINE.md) Later product, infrastructure and commercial changes have separate approval gates.

## Archived project status

Updated 2026-11-26 (Asia/Bangkok). The owner authorized Phase 2 M1. The local Windows browser preview is delivered for review. M2 awaits the owner.

## M1 delivery

- The [source](app/) builds a local React/TypeScript editor with diagrams, typed port compatibility, simple preview wires, page views, IndexedDB and recovery JSON. The owner can open a prebuilt Windows launcher with no development tools. [Laporan M1](docs/39_M1_LAPORAN_PEMILIK.md)
- Verified typecheck, production build, 20 Vitest checks, 12 packaged Chrome checks, plus screenshots and an independent renderer comparison. [Coverage and evidence](docs/40_M1_ENGINEERING_AND_TESTS.md)
- Automatic obstacle clearance, full trace, reviewed manufacturer catalog, PWA and later collaboration/print capabilities remain future work. The requirement matrix and historical Phase 1 research are preserved.

## Owner-approved foundation

- Play Route by PlayMedia, internal ID `play-route`, English by default, global market. Future app URL `https://playroute.playmedia.my.id` on the existing Rumahweb domain. Tagline, logo, palette and `0.1.0-alpha` version naming are provisional. [Brand identity](docs/36_BRAND_IDENTITY.md) · [Product config](data/product-config.json)
- Freemium direction with permanent guest access and user control of local data. Free/Pro allocations are proposed. Billing, pricing, usage limits and commercial entitlements await separate owner approval. [Business model](docs/37_BUSINESS_MODEL.md)
- Web and installable PWA first, offline after installation/cache, with future Tauri/Rust Windows compatibility work. IndexedDB initially. Private GitHub, Vercel and Supabase recorded as preferred options, with verification and authorization required before use. [Infrastructure plan](docs/38_INFRASTRUCTURE_PLAN.md)
- The approved identity is applied to the M1 local preview and product configuration. The historical offline routing study remains research evidence.

## Phase 1.5 delivery

- Reviewed all 84 historical candidates. 83 carried into the product, 18 independently added and one consent banner excluded under the no-optional-analytics launch assumption. The [101 proposed requirements](docs/28_FINAL_FEATURE_REQUIREMENTS.md) are available in [JSON](data/product-requirements.json).
- [Routing](docs/29_ROUTING_ENGINE_SPECIFICATION.md) specifies off-grid anchors, obstacle clearance, lanes, manual constraints, worker revisions, diagnostics and comparative benchmarks. The existing offline geometry study passed all 23 checks again in scratch.
- [Stack decision](docs/31_TECH_STACK_DECISION.md) sets React/TypeScript/Vite, custom HTML/SVG with an XYFlow comparison, Zustand, IndexedDB and a routing worker. Supabase and Vercel are preferred for authorized service milestones.
- The [catalog strategy](docs/30_EQUIPMENT_DATABASE_STRATEGY.md) starts with official manufacturer sources, independent templates, a proposed 24-profile target and field-level port provenance.
- [Milestones](docs/33_PHASE_2_BUILD_PLAN.md) and [release gates](docs/34_TESTING_AND_RELEASE_GATES.md) cover storage, route correctness and performance, exports, editor usability and cloud authorization. Decisions remain for final design assets and version naming, catalog and pilot scope, provider selection and spend, cloud policy, commercial details and release.
- The owner subsequently released M1. Work is independent of the reference. The published Phase 1 evidence and verification labels remain historical.

## Historical Phase 1 record

- Public discovery completed before the Terms restriction was identified. The landing page, linked legal pages, guest editor at five viewport sizes, and guest panel entry points were sampled.
- Reference work stopped when section 4 of [Terms](https://broadcasttopology.com/terms) was read. Preserved screenshots support a limited set of UI observations. Intermediate tooling and raw captures are outside the delivery package.
- No authenticated session was used. An initial Library attempt remained in Loading and its request failed to resolve. A File control click timed out. Neither result establishes a product-wide limitation.
- The add form opened. No reference diagram with nodes or cables was created. Routing, persistence, export, sharing and library internals remain unresolved.
- The offline routing study completed 23 geometry checks on hand-authored data, with extra sparse workloads through 200 obstacles. See [routing results](research/experiments/routing-results.json).
- Architecture, data shapes, API, acceptance criteria and phased roadmap are proposals. No production scaffold, database or deployment was created.
- The [historical handoff](docs/26_PHASE_2_HANDOFF.md) records the Phase 1 decision. Phase 1.5 fulfills the owner's move to an independent product brief.

## Status terbaru · M1.1–M1.3

Preview lokal M1 Upgrade disiapkan untuk penilaian owner. Fitur gerak, katalog pabrikan yang ditinjau, Workstation Builder, Live I/O Mapping, Device Builder, My Equipment dan tinjauan perubahan kabel tersedia di build. Status rinci dan cakupan aktual ada di [matrix](data/m1-upgrade-traceability.json), [bukti dan acceptance](docs/44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md), dan [laporan owner](docs/45_M1_UPGRADE_LAPORAN_PEMILIK.md). Status Phase 1 dan Phase 1.5 di atas tetap menjadi catatan historis.

Gate berikutnya menunggu kalimat owner `M1 UPGRADE APPROVED. BEGIN M2.` Infrastruktur, DNS, deployment, instalasi PWA dan komersialisasi mengikuti persetujuan terpisah.

## Status terbaru · M1.4

Instruksi owner menyatakan UAT M1.1–M1.3 14/14. M1.4 menambahkan patch table, Full I/O, Signal Label dan Port Notes, caption, warna header dan preferensi tampilan. Preview Windows tersedia untuk penilaian pemilik di alamat yang sama. [Laporan pemilik](docs/49_M1_4_LAPORAN_PEMILIK.md) · [Uji lokal dan kinerja](docs/48_M1_4_QA_AND_PERFORMANCE.md)

Hasil UAT pemilik untuk M1.4 tercatat 12/15. [Hasil lengkap dan keputusan M1.4.1](docs/51_M1_4_1_QA_AND_ACCEPTANCE.md).
