# Session handoff

Stage D.3 awaits owner UAT. The local branch is `feat/stage-d3-signal-processing`. Use the exact tested implementation in [AUDIT_STATE.json](../../AUDIT_STATE.json) and recovery tag `advanced-internal-routing-stage-d3-local`. Start review with the [focused UAT and hardware audit](../91_STAGE_D3_SIGNAL_PROCESSING.md). Preview uses loopback port 4328 and synthetic data. Daily storage stays on port 4317.

The private GitHub stable base remains D.2, `11ab7f851ca18d568b426939f4a3c9c28f5d4f8a`, tagged `advanced-internal-routing-stage-d2-stable`. Owner UAT is 239/239 through D.2. D.3 processing derives from existing hardware snapshots and adds no schema migration. Live state, unrecorded scaler modes and SDI output audio slots remain unknown.

Read [AGENTS.md](../../AGENTS.md), [project status](../../PROJECT_STATUS.md) and the [portable guide](14_PORTABLE_DEVELOPMENT.md). D.3 is a local checkpoint. On another machine, resume from stable D.2 until the owner authorizes transfer of D.3. Await owner review before moving the stable checkpoint or taking another assignment.
