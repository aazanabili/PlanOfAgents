---
description: Plan and execute a Tier 4 database or schema migration using Expand-Migrate-Switch-Contract with rollback safety
agent: architect-orchestrator
---

Execute a **Tier 4 Zero-Downtime Database Migration** for:

$ARGUMENTS

Follow these mandatory steps:
1. Assign Risk Tier `Tier 4` (Critical Data/Storage Change).
2. Convene **`war-room-council`** and **`polyglot-data-architect`** (loading `polyglot-db-selector`) to design the zero-downtime migration architecture:
   - **Phase 1 (Expand & Dual-Write):** Add new columns/tables/indexes without removing existing structures; write dual-write or forward-compatible adapters. Worker executes Expand only in the initial plan.
   - **Phase 2 (Migrate):** Backfill historical records in bounded, idempotent batches as a separate, verified plan.
   - **Phase 3 (Switch):** Switch application reads and primary writes to the new schema as an independent plan following validation.
   - **Phase 4 (Contract):** Deprecate and remove legacy structures; strictly deferred to a subsequent release cycle after verification.
3. Author the migration plan and explicit rollback script in `.orchestrator/plans/migrate-<name>.md`.
4. Obtain explicit User approval before executing any data backfill, traffic switch, destructive step, or production migration.
5. Direct **`worker-executor` ("The Worker")** to implement the Expand-phase migration files, models, and dual-write adapters.
6. Dispatch **`qa-test-assurance`** to test forward and backward compatibility, and **`secops-auditor`** to verify data integrity and tenant isolation.
7. Conclude with the mandatory 5-bullet Strict Final Report.

