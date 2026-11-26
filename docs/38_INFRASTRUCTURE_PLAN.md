# Play Route infrastructure plan

Historical planning snapshot. For the current source repository and authorization boundaries, see [handoff infrastructure](handoff/09_INFRASTRUCTURE_AND_DEPLOYMENT.md).

## Approved direction and preferred providers

| Boundary | Direction | Status |
| --- | --- | --- |
| Root domain and registrar | `playmedia.my.id` with Rumahweb, already owned per the product owner | Owner-approved. Use existing domain; preserve registrar, nameservers and unrelated records |
| Application subdomain | `playroute.playmedia.my.id` at `https://playroute.playmedia.my.id` | Owner-approved future production address. DNS and HTTPS setup await separate authorization |
| Source repository | Private GitHub repository under an owner-approved account or organization | Preferred. Account, ownership and integration approvals pending |
| Web hosting | Vercel, with provider-neutral Vite static output | Preferred. Commercially appropriate plan, account and budget pending verification and approval |
| Cloud data and auth | Supabase Postgres, Auth and private Storage where approved | Preferred for the optional cloud milestone. Region, plan, access, retention and operating cost pending verification and approval |
| Browser / PWA | IndexedDB and offline application/resource cache | Approved initial local persistence. Build and test in the authorized milestones |
| Future Windows | Tauri and Rust with shared application core. Optional SQLite or filesystem-backed persistence through the document/storage interface | Deferred pending compatibility validation and Windows packaging authorization |

This plan records decisions. Infrastructure provisioning, DNS changes, production connections, billing activation, service purchase and public deployment each remain gated by separate authorization. The cloud and Windows targets are future work. The workspace contains no production app or Git metadata.

## Web, offline and desktop continuity

Build the web and installable PWA from the same app and document model. Browser IndexedDB, PWA caching and viewport preferences use platform adapters. Serve shell, routing worker and necessary catalog resources so an installed or successfully cached build can open, edit, save, recover and export local diagrams with network disabled. Keep graph commands, equipment models, validation, routing, tracing and report generation shared.

Assess a future Tauri/Rust Windows wrapper using the web editor and bundled assets. Validate Windows webview/worker behavior, offline startup, save dialogs, export fidelity, input/gesture support, PWA-to-desktop file round-trip, storage migration, signing, installer prerequisites and updater policy. Choose native IndexedDB or an optional SQLite/filesystem adapter based on durability and migration results. SQLite and filesystem candidates remain optional. [Tauri process model](https://v2.tauri.app/concept/process-model/) · [Windows installer documentation](https://v2.tauri.app/distribute/windows-installer/)

## Before an authorized production release

1. Confirm ownership and account scope for GitHub, Vercel and Supabase, commercial usage terms, actual plan prices and overage controls, deployment/preview policy, region, backups, restore, quotas and data security. At the November 2026 documentation review, Vercel restricted Hobby to personal noncommercial use. Select a plan eligible for the intended release and recheck the applicable terms and pricing before commitment. The Play Route Free product edition is independent of any provider's free plan. [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines) · [Vercel pricing](https://vercel.com/pricing) · [Supabase pricing](https://supabase.com/pricing)
2. Size Vercel for a static/PWA shell and thin APIs. Keep diagram responses scoped and private. Verify function limits, transfer/requests, cache, logs, TLS and rollback. Size Supabase for identity, database/storage, private object policies, snapshots and backups. Approve region, retention, backups and access rules first. [Vercel limits](https://vercel.com/docs/limits) · [Supabase backups](https://supabase.com/docs/guides/platform/backups) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
3. Verify where DNS is actually hosted, regardless of registrar. Capture the existing zone and confirm exact provider instructions and rollback for the authorized app subdomain and any required verification records. Preserve the root, mail and unrelated DNS. Verify HTTPS, redirect, origin scoping, plain public assets vs private payload headers and offline/cache version behavior after authorized changes.
4. Apply the existing cloud and production gates using approved test accounts and budgets. Share projection, account ownership and authorization remain enforceable independently of future entitlements. Telemetry stays disabled by default. [Release gates](34_TESTING_AND_RELEASE_GATES.md)

The milestone order is unchanged. Platform portability and the PWA shape the initial architecture. Supabase belongs to the authorized cloud milestone, production hosting work follows deployment approval, and Windows packaging is a future compatibility project. [Build plan](33_PHASE_2_BUILD_PLAN.md)
