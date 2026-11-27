# Play Route by PlayMedia

The normal editor runs the integrated **M3.1.4.1** local preview. The approved [Motion Design Lab](labs/motion-design/README.md) remains a separate development preview. Work in `D:\Main Repo Folder\Play Route`. The private remote [Tinyman888/play-route](https://github.com/Tinyman888/play-route) preserves the M1.4 handoff. The new checkpoint is local. [Laporan pemilik](docs/83_M3141_OWNER_REPORT.md) · [Checklist M3.1.4 dan M3.1.4.1](docs/82_M3141_OWNER_CHECKLIST.md) · [Integrated UAT sebelumnya](docs/68_M313_INTEGRATED_OWNER_UAT.md)

From `app/`, run `npm ci` and `npm run build`. On Windows open [Buka Play Route.cmd](Buka%20Play%20Route.cmd) from the root. The app opens at [127.0.0.1:4317](http://127.0.0.1:4317/).

- Open **Arena Signal Rehearsal** in the editor home screen. Use **Camera, Audio & Spectrum Workshop** for the new equipment and motion examples, **Professional Routing Workshop** for the independent broadcast example and **Interaction Refinement** for the port and layout exercises.
- [M3.1.4.1 verification](docs/81_M3141_VERIFICATION.md) · [M3.1.4.1 traceability](data/m3141-traceability.json) · [M3.1.4 traceability](data/m314-traceability.json) · [Panduan preview dan pemulihan](docs/BACA_PREVIEW_M3_1_4_WINDOWS.md)
- [Start here](docs/handoff/00_START_HERE.md)
- [Startup and tests](docs/handoff/05_DEVELOPMENT_WORKFLOW.md)
- [Home-directory-independent recovery and personal data backup](docs/handoff/13_RECOVERY_GUIDE.md)

## Archived project background

Play Route is a web-first, offline-first professional broadcast engineering workspace with permanent guest access. Its internal identifier is `play-route`. The approved future application address is `https://playroute.playmedia.my.id`. M1 is delivered for owner review. The engineering baseline contains 101 requirements.

## M1 local preview

- [Cara buka dan laporan untuk pemilik](docs/39_M1_LAPORAN_PEMILIK.md)
- [Source and developer instructions](app/README.md)
- [Implementation coverage, automated tests and limitations](docs/40_M1_ENGINEERING_AND_TESTS.md)

## Owner-approved product foundation

- [Product foundation](docs/35_PRODUCT_FOUNDATION.md), [brand identity and metadata](docs/36_BRAND_IDENTITY.md) and [machine-readable product configuration](data/product-config.json)
- [Freemium and guest access policy](docs/37_BUSINESS_MODEL.md)
- [Web, PWA, future Windows and infrastructure plan](docs/38_INFRASTRUCTURE_PLAN.md)

## Independent planning baseline

- [Product scope and workflows](docs/27_INDEPENDENT_PRODUCT_SPECIFICATION.md)
- [101 proposed requirements](docs/28_FINAL_FEATURE_REQUIREMENTS.md) and [machine-readable requirements matrix](data/product-requirements.json)
- [Routing specification](docs/29_ROUTING_ENGINE_SPECIFICATION.md) and [equipment catalog strategy](docs/30_EQUIPMENT_DATABASE_STRATEGY.md)
- [Technical stack](docs/31_TECH_STACK_DECISION.md) and [UI and UX requirements](docs/32_UI_UX_PRODUCT_REQUIREMENTS.md)
- [Phase 2 milestones and owner decisions](docs/33_PHASE_2_BUILD_PLAN.md) and [testing and release gates](docs/34_TESTING_AND_RELEASE_GATES.md)
- [Current project status](PROJECT_STATUS.md)

## Historical Phase 1 package

Phase 1 handoff, dated 2026-11-26. This investigation sampled the public product and guest editor, then stopped reference testing after reading section 4 of the site's Terms. The independent engineering proposal and synthetic experiments can be reviewed now. Full reference parity remains unresolved.

- [Executive report and readiness decision](docs/00_EXECUTIVE_SUMMARY.md)
- [Project status](PROJECT_STATUS.md) and [investigation checklist](PHASE_1_CHECKLIST.md)
- [Feature inventory](docs/02_FEATURE_INVENTORY.md) and parity matrix in [Markdown](docs/21_FEATURE_PARITY_MATRIX.md), [CSV](data/feature-parity.csv) and [JSON](data/feature-parity.json)
- [Evidence index](docs/25_EVIDENCE_INDEX.md) and [research log](research/evidence/research-log.md)
- [Independent architecture](docs/20_INDEPENDENT_ARCHITECTURE.md), [roadmap](docs/22_IMPLEMENTATION_ROADMAP.md), [acceptance criteria](docs/23_ACCEPTANCE_CRITERIA.md) and [handoff](docs/26_PHASE_2_HANDOFF.md)

To rerun the offline geometry experiment, copy the study script and routing fixture into a scratch tree with the same folder layout, then run `python scripts/validation/routing-study.py` in that tree with Python 3.10 or later. It reads only the synthetic geometry fixture. Its result writes to `research/experiments/routing-results.json` in that tree. Preserve the historical output in this package. [Source terms](https://broadcasttopology.com/terms)

## Preview M1.1–M1.3

Gunakan launcher Windows dalam paket Preview. Untuk pengembangan, jalankan `npm ci`, `npm test`, `npm run build` dan `npm run test:e2e` dari app. Browser Chrome diperlukan untuk uji browser. Variabel `PLAY_ROUTE_TEST_URL` menerima alamat preview terpaket. Uji kinerja berpasangan memerlukan dua preview yang sedang berjalan dan dijelaskan di [laporan uji](docs/44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md).

- [Laporan pemilik](docs/45_M1_UPGRADE_LAPORAN_PEMILIK.md)
- [M1.1 Motion](docs/41_M1_1_MOTION.md)
- [M1.2 Hardware dan Mapping](docs/42_M1_2_HARDWARE_AND_MAPPING.md)
- [M1.3 Builder, penyimpanan dan migrasi](docs/43_M1_3_DEVICE_BUILDER_AND_MIGRATION.md)
- [Traceability](data/m1-upgrade-traceability.json) dan [sumber katalog](data/equipment/manufacturer-source-register.json)

## M1.4

Buka preview pada alamat 4317 dan coba **Open Esports Lab sample**. Baca [panduan UI](docs/BACA_PREVIEW_M1_4_WINDOWS.md), [arsitektur dan format data](docs/46_M1_4_PATCH_TABLE_AND_ANNOTATIONS.md), dan [checklist owner](docs/47_M1_4_OWNER_ACCEPTANCE.md). Bukti teknis dan status persyaratan berada di [laporan uji](docs/48_M1_4_QA_AND_PERFORMANCE.md) dan [matrix M1.4](data/m1-4-traceability.json).
