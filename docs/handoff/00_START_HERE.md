# Start here · Play Route by PlayMedia

> For active development, see [project status](../../PROJECT_STATUS.md) and the [Motion Design Lab decision](../52_M1_4_2_MOTION_DESIGN_LAB.md). Codex is active. Hermes onboarding is deferred. The table records the immutable M1.4 handoff. The Cinematic motion gate passed. M3.1.4 awaits [owner review](../75_M314_OWNER_CHECKLIST.md).

Play Route is a local-first signal-planning workspace for broadcast engineers. Its internal ID is `play-route`. The app uses English and follows the owner-approved Professional & Technical direction. The historical M1.4 engineering handoff verdict was **PASS WITH NOTES**. Subsequent M1.4 owner UAT was 12/15.

| Field | Checkpoint |
|---|---|
| Authoritative workspace | `D:\Main Repo Folder\Play Route` |
| Source backup | [Tinyman888/play-route](https://github.com/Tinyman888/play-route), private |
| Default branch | `main` |
| Latest verified implementation commit | `33002c0bb6e3c22dea976f5fc0b8659f1d9bc44b` |
| Handoff metadata and code together | Annotated tag `m1.4-handoff` |
| Exact handoff commit | Run `git rev-parse 'm1.4-handoff^{commit}'`. The final owner report records the resolved SHA. |
| Application | `app/` |
| Normal preview | [Loopback preview](http://127.0.0.1:4317/) |

The tag resolves the immutable delivery commit. The implementation SHA above identifies the verified source and migrated layout. Recording the handoff tag in the repository avoids a metadata file trying to embed its own commit ID.

## Read in order

1. [Agent rules](../../AGENTS.md) and [project status](../../PROJECT_STATUS.md).
2. [Machine-readable checkpoint](handoff-manifest.json), [implemented scope](04_CURRENT_IMPLEMENTATION.md) and [owner decisions](10_OWNER_DECISIONS.md).
3. [Startup](05_DEVELOPMENT_WORKFLOW.md), [testing](06_TESTING_AND_QA.md) and [known issues](07_KNOWN_ISSUES.md).
4. [Requirements and brought-forward work](02_PRODUCT_REQUIREMENTS.md), [architecture](03_ARCHITECTURE_AND_STACK.md) and [code map](12_CODEBASE_MAP.md) if onboarding needs implementation context.
5. [Next authorized action](11_NEXT_TASK.md) and [recovery guide](13_RECOVERY_GUIDE.md).

## Run and verify

From `app/` run `npm.cmd ci`, `npm.cmd run typecheck`, `npm.cmd test`, and `npm.cmd run build`. Double-click `Buka Play Route.cmd` from the repository root. Set `PLAY_ROUTE_TEST_URL=http://127.0.0.1:4317` in the shell and run `npm.cmd run test:e2e` from `app/`. Chrome is required for browser tests. Launch Arena Signal Rehearsal for Professional Routing Workshop and Interaction Refinement.

Large diagrams can take longer to import and occasionally stutter. Full can overlap neighboring devices. In dense layouts a cable caption may be omitted, with full detail in Inspector. Automatic route geometry is derived locally and project data stays in the selected browser profile. [Known issues](07_KNOWN_ISSUES.md)

See the active project status for the current agent and gate. Scope affecting security, cost, production infrastructure, commercial policy or data deletion needs distinct authorization.
