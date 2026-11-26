# Play Route M1 application

Local-first browser preview of the M1 editor. The owner can run the supplied prebuilt Windows preview without installing development tools.

For engineering work, run:

```powershell
npm ci
npm run dev
npm test
npm run build
npm run test:e2e
```

Playwright uses installed Google Chrome. The project builds locally without accounts or external runtime requests. `PLAY_ROUTE_TEST_URL` allows testing the Windows preview on its fixed loopback address. Use the same address and browser profile for each local draft. `scripts/capture-preview.mjs` captures the four review images. The renderer comparison script uses Vite at port 4318 by default.

Graph types, topology validation, geometry and import live under `src/domain`. IndexedDB is isolated in `src/persistence.ts`. The React workspace and Zustand store keep temporary interaction separate from committed graph revisions. See the parent engineering documents for milestone scope and review status.

## M1 Upgrade

See the [test evidence](../docs/44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md), [hardware schema and catalog](../docs/42_M1_2_HARDWARE_AND_MAPPING.md), and [profile workflow](../docs/43_M1_3_DEVICE_BUILDER_AND_MIGRATION.md). The bundled preview uses the same app build with the repo-free Windows launcher. For reproducible development use Node 26, Chrome and the lockfile. The preview itself requires no Node installation.

## M1.4 patch table

Run `npm ci`, `npm test`, `npm run build` and `npm run test:e2e` from this directory. Set `PLAY_ROUTE_TEST_URL` to the extracted preview address to test the production build. See [M1.4 architecture and v4 migration](../docs/46_M1_4_PATCH_TABLE_AND_ANNOTATIONS.md), [acceptance](../docs/47_M1_4_OWNER_ACCEPTANCE.md), and [QA evidence](../docs/48_M1_4_QA_AND_PERFORMANCE.md). Older project files load in this build. Keep the published preview on the same local origin to retain the browser workspace.
