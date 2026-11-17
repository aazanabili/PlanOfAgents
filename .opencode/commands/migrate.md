---
description: Plan and execute a Tier 4 database or schema migration using Expand-Migrate-Switch-Contract with rollback safety
agent: architect-orchestrator
---

Execute a **Tier 4 Zero-Downtime Database Migration** for:

$ARGUMENTS

Follow these mandatory steps:
1. Run `node .opencode/scripts/factory-gate.mjs route <target-files...>` (which enforces Risk Tier `Tier 4`, `warRoomRequired: true`, and `secopsRequired: true`).
2. Convene **`war-room-council`** (requiring the Compact Adversarial Memo with `>= 3` falsifiable objections) and **`polyglot-data-architect`** (via a Compact Task Card writing to `.orchestrator/proposals/a3-migrate-<name>.md` and returning the 6-line receipt) to design the zero-downtime migration architecture:
   - **Phase 1 (Expand & Dual-Write):** Add new columns/tables/indexes without removing existing structures; write dual-write or forward-compatible adapters. Worker executes Expand only in the initial plan.
   - **Phase 2 (Migrate):** Backfill historical records in bounded, idempotent batches as a separate, verified plan.
   - **Phase 3 (Switch):** Switch application reads and primary writes to the new schema as an independent plan following validation.
   - **Phase 4 (Contract):** Deprecate and remove legacy structures; strictly deferred to a subsequent release cycle after verification.
3. Author the migration plan and explicit rollback script in `.orchestrator/plans/migrate-<name>.md`.
4. Obtain explicit User approval before executing any data backfill, traffic switch, destructive step, or production migration.
5. Run `node .opencode/scripts/factory-gate.mjs snapshot`, direct **`worker-executor` ("The Worker")** to implement the Expand-phase migration files, models, and dual-write adapters, and verify with `node .opencode/scripts/factory-gate.mjs verify worker-executor`.
6. Sequentially dispatch **`qa-test-assurance`** and **`secops-auditor`** (reading `.orchestrator/state/last-diff.patch` + enforcement boundaries, running `node .opencode/scripts/factory-gate.mjs snapshot` before each subagent turn and `node .opencode/scripts/factory-gate.mjs verify <agent-id>` after each turn).
7. Conclude with the mandatory 5-bullet Strict Final Report.

