# Development and startup

For a GitHub checkout on Linux or a transfer between local and cloud workspaces, use the [portable development guide](14_PORTABLE_DEVELOPMENT.md).

Tested runtime on Windows 11 is Node v26.8.1, npm 11.19.0 and desktop Chrome. Current Vite/Vitest dependencies also define engine restrictions in the committed lockfile. Use Node 26 for a like-for-like run. The current package manager is npm. Preserve `app/package-lock.json`.

From the repository root in PowerShell:

```powershell
Set-Location 'D:\Main Repo Folder\Play Route'
Set-Location app
npm.cmd ci
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
Set-Location ..
& '.\Buka Play Route.cmd'
```

If using PowerShell call syntax, run `& '.\Buka Play Route.cmd'` from the repository root, or double-click the file in Explorer. The launcher serves the existing production build. It resolves `app/dist` relative to itself, opens `http://127.0.0.1:4317/`, and explains missing build steps. Stop it with Ctrl+C in the server window. It does not install software. Dev mode from `app` is `npm.cmd run dev -- --port 4317` when the local preview is stopped. Keep the exact browser origin if working on the normal stored projects.

For full browser QA against a running preview:

```powershell
$env:PLAY_ROUTE_TEST_URL='http://127.0.0.1:4317'
npm.cmd run test:e2e
```

Run the tests from `app/`. Bash shells may use `npm` without the `.cmd` suffix. The guest runtime needs no environment secrets. Optional tool variables are described in [app/.env.example](../../app/.env.example). Prefer an isolated browser profile or the built-in fixtures for testing. Follow Task → Inspect → Risk Gate → Execute → Test → Self-Audit → Fix → Retest → Report → Commit.

[Testing details](06_TESTING_AND_QA.md) · [Backup and restore](13_RECOVERY_GUIDE.md)
