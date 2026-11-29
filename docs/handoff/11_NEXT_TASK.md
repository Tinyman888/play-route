# Session handoff

Stage D.3 owner UAT passed 10/10, cumulative 249/249. Stable GitHub base is advanced-internal-routing-stage-d3-stable. Resolve the exact revision from the peeled tag. Tested implementation bde93df passed 114 Vitest and 87 Chrome tests, TypeScript and the production build. Token telemetry was unavailable. [D.3 verification and limitations](../91_STAGE_D3_SIGNAL_PROCESSING.md)

Read [AGENTS.md](../../AGENTS.md), [project status](../../PROJECT_STATUS.md), [audit](../../AUDIT_STATE.json) and the [portable guide](14_PORTABLE_DEVELOPMENT.md). D.3 processing derives from hardware snapshots without migration. Live input, SDI audio output slots and unrecorded scaler settings remain unknown. Use synthetic fixtures and a preview origin separate from port 4317.

Stage D.4 interactive tracing is authorized once the private remote main and stable tag are verified. Start a dedicated feature branch. Stop for owner review before any D.4 synchronization.
