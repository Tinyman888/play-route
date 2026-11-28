# Play Route agent instructions

Play Route by PlayMedia is a Professional & Technical broadcast engineering application. The UI stays English and owner-facing reports use simple Indonesian. The Windows workspace is `D:\Main Repo Folder\Play Route`. Resume from [project status](PROJECT_STATUS.md), the [verified checkpoint](AUDIT_STATE.json) and the [session handoff](docs/handoff/11_NEXT_TASK.md). Open [START HERE](docs/handoff/00_START_HERE.md) when historical context is needed.

Keep local-first editing, permanent guest use, offline operation where implemented, and user ownership of projects. Preserve the browser origin and storage schema compatibility. Keep stable identifiers, audited hardware profiles and explicit cable change review. Model only documented physical interfaces and accurately describe preview cables as planned connections. Follow the M1.4 invariants in [owner decisions](docs/handoff/10_OWNER_DECISIONS.md). Preserve the existing architecture and working interfaces. Historical reference extraction is closed. Work from the independent requirements, synthetic fixtures and permitted official manufacturer documentation.

Use Task → Inspect → Risk Gate → Execute → Test → Self-Audit → Fix → Retest → Report → Commit. Favor small root-cause changes and existing code. Avoid unnecessary dependencies and refactoring. Keep documentation, verification and Git checkpoints current. Keep the source, local data and rollback recoverable. Verify behavior at normal entry points. Use engineering verdicts PASS, PASS WITH NOTES, or FIX FIRST.

## Portable Development Handoff

- Authorized agents may start from the private GitHub checkout. Read the project status, audit, and compact handoff. Verify the remote, stable tag, full base SHA, and working tree before editing.
- Use an assigned feature branch with scoped, reviewable commits or a draft PR. Record the exact tested revision, checks, blockers, and next authorized action. Obtain explicit owner approval before merging.
- Keep credentials, personal projects, browser profiles, and recovery artifacts outside GitHub. Check outgoing changes before an authorized push and stop on divergence, conflicts, or security risks.
- Follow the [portable development guide](docs/handoff/14_PORTABLE_DEVELOPMENT.md) for Linux setup, verification, isolated previews, and local/cloud transfers.

## Development efficiency

Choose the lightest execution mode that covers the task and its risk. Escalate if the scope or impact grows.

- **LIGHT** for read-only work, documentation, or small low-risk changes. Inspect only affected files and verify the specific outcome.
- **STANDARD** for scoped fixes and features. Follow affected paths and run targeted checks, including Playwright when browser behavior changes.
- **FULL** for integration checkpoints, cross-module behavior changes, or high-risk work. Run full regression at release and integration checkpoints and whenever changes affect cross-module behavior. Apply any additional checks required by the risk and acceptance criteria.

Prefer terminal inspection and Playwright for browser automation. Use screenshot analysis when visual evidence is needed to diagnose or verify behavior. Limit screenshots, recordings, benchmarks, backups, and recovery tests to the evidence required by acceptance criteria and existing safety or release gates.

Reuse prior reads and successful verification while the relevant files, build, environment, and requirements still support the result. Read changed files or specific excerpts. Return exit status, test counts, and a short summary. Inspect relevant raw logs, JSON, or diffs on failure, and keep large outputs out of the conversation.

Keep all security, data integrity, regression, and Git safety rules in force. Never weaken tests or skip required verification to save tokens. Update [AUDIT_STATE.json](AUDIT_STATE.json) when a new implementation checkpoint is verified. Record evidence against the commit that was actually tested.

Owner approval is required for destructive data operations, significant architecture changes, security or authentication changes, external service costs, cloud infrastructure provisioning, public deployment, commercial policy changes, major scope expansion and milestone transitions. Routine safe decisions within authorized scope can be made autonomously.

Codex is active and Hermes onboarding is deferred. Owner UAT was M1.4 12/15 and M1.4.1 10/13. The owner approved the separate Motion Design Lab and the specified Cinematic configuration. The integrated local preview covers A.2 appearance and motion, M2.1 equipment and pages, M2.2 cable editing and M3.1 automatic routing. The owner accepted M3.1 at 26/26. M3.1.1 and M3.1.2 have local checkpoints on `feat/m311-m312`. The owner accepted Integrated M3.1.1–M3.1.3 UAT at 61/61. M3.1.4 is verified locally on `feat/m314-professional-routing` from the responsive hotfix `ad76fea`. M3.1.4–M3.1.4.1 Delta UAT was owner-approved at 26/26. See [M3.1.4 evidence](docs/74_M314_VERIFICATION.md) and [owner checklist](docs/75_M314_OWNER_CHECKLIST.md). The current M3.1.4.1 checkpoint is `m3.1.4.1-local` on `feat/m3141-visual-spectrum-equipment`. See the [verification](docs/81_M3141_VERIFICATION.md) and [official acceptance record](AUDIT_STATE.json). Keep verified connector roles and user-configured breakout choices separate from derived adapter needs. Keep manufacturer timing and optical pairing rules explicit, and keep converter or fiber insertion atomic. Keep the historical `m1.4-handoff` tag immutable. Push requires explicit owner authorization. Future infrastructure and commercial decisions keep their separate gates.

[Approved foundation](docs/35_PRODUCT_FOUNDATION.md) · [Independent requirements](data/product-requirements.json) · [M1.4 traceability](data/m1-4-traceability.json) · [M1.4.1 traceability](data/m1-4-1-traceability.json) · [Build plan](docs/33_PHASE_2_BUILD_PLAN.md)
