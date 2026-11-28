# Portable development handoff

This guide starts from the private [Tinyman888/play-route repository](https://github.com/Tinyman888/play-route). The application is in `app/`. Read [AGENTS.md](../../AGENTS.md), [PROJECT_STATUS.md](../../PROJECT_STATUS.md), [AUDIT_STATE.json](../../AUDIT_STATE.json), and the [compact handoff](11_NEXT_TASK.md). The audit identifies the tested source, the stable tag and the next owner gate. The stable tag resolves the exact handoff commit. A previous conversation is unnecessary.

## Linux environment

Use Ubuntu 24.04 LTS x86-64 with glibc, Bash, Git, Node **26.8.1**, npm **11.19.0**, and Google Chrome stable with its OS libraries for browser tests. The Node and npm pins match the Windows reference. The lockfile includes the Linux x64 GNU variants of Rolldown, Tailwind Oxide, and Lightning CSS. Install dependencies inside the Linux checkout. Use approved GitHub access and allow the npm registry or configured mirror. Chrome and OS package downloads are needed only for initial browser provisioning. Guest runtime needs no application credentials. [Playwright system requirements](https://playwright.dev/docs/intro#system-requirements) · [Playwright browsers](https://playwright.dev/docs/browsers#google-chrome--microsoft-edge)

In a fresh task workspace, attach the private repository through the authorized provider connection or clone using an existing credential helper. Verify the remote and checkout before editing. This example starts a new task from the stable D.2 handoff. Use the checkpoint and feature branch assigned by the owner.

```sh
git clone https://github.com/Tinyman888/play-route.git
cd play-route
git remote get-url origin
git status --short --branch
git fetch --tags origin
git rev-parse 'advanced-internal-routing-stage-d2-stable^{commit}'
git merge-base --is-ancestor 'advanced-internal-routing-stage-d2-stable^{commit}' origin/main
# After checking that the workspace is clean and the ancestry check succeeded:
git switch -c feat/owner-assigned-task 'advanced-internal-routing-stage-d2-stable^{commit}'
```

For an attached checkout, start at the verification steps. Use a separate checkout or worktree if the current workspace contains edits. If the handoff names a feature branch and commit, resume there after verifying its ancestry and scope.

## Install, verify, and preview

Run from the repository root with the pinned runtime. Use the image's Node provisioner or an installed Node version manager for the pins. Restore from the lockfile on each OS. Include optional native packages and the development dependencies.

```sh
cd app
node --version
npm --version
npm ci
npm run typecheck
npm test
npm run build
```

`npm run build` includes typechecking. Run the checks required by the task and reuse matching evidence for an unchanged checkpoint. For browser tests, use preinstalled Chrome with its libraries. On an authorized disposable Ubuntu image that still needs them, provision as follows.

```sh
npx playwright install-deps chromium
npx playwright install chrome
google-chrome --version
```

Installing Chrome modifies the image's global browser installation. In managed clouds with restricted package installation, use an approved image with Chrome and its libraries preinstalled. Keep the committed Playwright `channel: 'chrome'` for regression tests. The default Chromium download alone cannot satisfy that channel. If Chrome or package access is unavailable, record the browser check as blocked and report the checks actually run.

```sh
npm run test:e2e
# For a scoped browser check:
npm run test:e2e -- tests/browser/atem-routing.spec.ts
```

The default test runner starts Vite on `127.0.0.1:4319`. To verify the built bundle, keep this loopback server open in a separate terminal from `app/`.

```sh
npm exec -- vite preview --host 127.0.0.1 --port 4327 --strictPort
```

```sh
PLAY_ROUTE_TEST_URL=http://127.0.0.1:4327 npm run test:e2e
```

Use an approved private preview or tunnel only if remote viewing is needed. Keep the Windows daily origin `127.0.0.1:4317` and the user's browser profile separate. Use built-in or synthetic fixtures and isolated browser storage. D.2 reads v1–v6, and ATEM assignments require v6. See the [persistence notes](../90_STAGE_D2_ATEM_ROUTING.md).

## Windows boundaries

- `Buka Play Route.cmd`, `Serve-Play-Route.ps1`, and the Motion Design Lab `.cmd` launcher are Windows entry points. The core app has a Vite preview on Linux. The lab is a separate workspace under `labs/motion-design/`. Verify it only when in scope with `npm ci`, `npm run build`, and `npm test`, using the same Chrome channel. Its Node preview runs on port 4341.
- `app/scripts/verify-local-upgrade.mjs` and `verify-master-migration.mjs` are Windows-oriented PowerShell launcher checks. Keep that verification on Windows when relevant. Core Vitest and Playwright cover portable fixtures and IndexedDB behavior.
- Treat Windows timing and screenshots as platform-specific evidence. Record the OS, browser version, and environment when measuring. A first Linux run is still pending. D.2's recorded 109 Vitest and 87 Chrome checks are Windows evidence.

## Local ↔ cloud

1. **Local to cloud.** Start from a clean checked-out base or record remaining edits in a local feature-branch commit. Review the full outgoing range and file list for credentials, personal URLs or paths, real projects, browser profiles, private recovery copies, and generated outputs. Push the assigned feature branch only when authorized. Include the exact base, branch and head SHA, next task, allowed scope, check results and blockers in the handoff or draft PR.
2. **Cloud work.** Use a feature branch and make narrowly scoped, reviewable commits. Update the audit when verification changes and tie results to the tested commit. Use synthetic data. Use the configured GitHub connection for any authorized branch push or PR. Preserve the lockfile unless the task calls for a dependency change. Stop on conflicts, divergence, or security risks.
3. **Cloud to local.** With a clean local workspace, fetch the returned branch and verify its SHA, ancestry, and diff against the agreed base. Inspect the PR or commits and run only additional checks required for Windows or affected code. Switch to the fetched branch in an isolated worktree or fast-forward the same local feature branch if it is behind. Keep existing local edits intact. Keep `main` and release tags behind explicit owner approval and the existing security and ancestry gates. Merge only after owner approval. Keep personal exports, browser data, credentials, dependencies, and builds outside GitHub.

For a returned feature branch, substitute the exact base and branch from the handoff. Compare the resolved branch SHA with the delivered head SHA before reviewing or creating a worktree.

```sh
branch=feat/owner-assigned-task
base=$(git rev-parse 'advanced-internal-routing-stage-d2-stable^{commit}')
git fetch origin
git rev-parse "origin/$branch"
git merge-base --is-ancestor "$base" "origin/$branch"
git diff --stat "$base...origin/$branch"
git diff "$base...origin/$branch"
# After checking the exact SHA, ancestry, and scope:
git worktree add --detach ../play-route-review "origin/$branch"
```

Use branch commits, the audit, and the handoff as the source of truth. Transfer code through Git and keep user data in its approved local storage or backup channel.
