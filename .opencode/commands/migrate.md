---
description: Plan and execute a Tier 4 database or schema migration using Expand-Migrate-Switch-Contract with rollback safety
agent: architect-orchestrator
---

Execute a **Tier 4 Zero-Downtime Database Migration** for:

$ARGUMENTS

Follow these mandatory steps:
1. Assign Risk Tier `Tier 4` (Critical Data/Storage Change).
2. Convene **`war-room-council`** and **`polyglot-data-architect`** (loading `polyglot-db-selector`) to design the 4-phase zero-downtime migration:
   - **Phase 1 (Expand):** Add new columns/tables/indexes without removing or modifying existing structures. Write dual-write or forward-compatible adapters.
   - **Phase 2 (Migrate):** Backfill existing historical records in bounded, idempotent batches.
   - **Phase 3 (Switch):** Switch application reads and primary writes to the new schema.
   - **Phase 4 (Contract):** Deprecate and safely remove legacy columns/tables only after verification.
3. Author the migration plan and explicit rollback script in `.orchestrator/plans/migrate-<name>.md`.
4. Obtain explicit User approval before executing any destructive step or running production migrations.
5. Direct **`worker-executor` ("The Worker")** to implement the migration files, models, and adapters.
6. Dispatch **`qa-test-assurance`** to test forward and backward compatibility, and **`secops-auditor`** to verify data integrity and tenant isolation.
7. Conclude with the mandatory 5-bullet Strict Final Report.

