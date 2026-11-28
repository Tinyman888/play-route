# Session handoff

Start from the private [Tinyman888/play-route repository](https://github.com/Tinyman888/play-route). The existing Windows checkout is `D:\Main Repo Folder\Play Route`. Any authorized clean clone can resume. Read [AGENTS.md](../../AGENTS.md), [project status](../../PROJECT_STATUS.md), and [AUDIT_STATE.json](../../AUDIT_STATE.json). Verify the remote, clean working tree, and `git rev-parse 'advanced-internal-routing-stage-d2-stable^{commit}'`.

Stage D.2 passed 20/20 owner UAT, cumulative 239/239. GitHub `main` and `feat/stage-d2-atem-routing` carry stable tag `advanced-internal-routing-stage-d2-stable`. Tested implementation `4a9c001` passed 109 Vitest and 87 Chrome tests, TypeScript, and the production build on Windows. [D.2 verification](../90_STAGE_D2_ATEM_ROUTING.md)

Use `app/`, Node 26.8.1, npm 11.19.0, and Chrome. [Linux setup, verification, and local/cloud handoff](14_PORTABLE_DEVELOPMENT.md). Linux execution remains unverified. ATEM assignments require v6. Keep daily Windows storage on `127.0.0.1:4317` separate from review previews and use synthetic data.

Await the next owner assignment. Create a scoped feature branch only for authorized work. Obtain owner approval before merging.
