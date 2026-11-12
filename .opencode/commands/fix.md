---
description: Fix a bug or resolve an incident via the 4-Stage Isolated Triage & TDD Loop (Mode C)
agent: architect-orchestrator
---

Activate **Mode C (4-Stage Isolated Bug Fix — `reproduce -> diagnose -> fix -> verify`)** to resolve the following issue:

$ARGUMENTS

Follow these mandatory steps:
1. **Isolated Reproduction, Diagnosis & Specialist Consensus (`reproduce, diagnose & consensus`):** Inspect logs and code paths, consulting the relevant Read-Only specialist(s) until all involved specialists grant full confidence in the root-cause diagnosis and fix plan (`CONFIDENCE: APPROVED`). If behavior is ambiguous or specialists disagree on the fix trade-off, **ask the user to settle the matter along with your explicit Manager recommendation**.
2. **Write the Exhaustive Bug-Fix Plan (`.orchestrator/plans/fix-<problem-name>.md`):** Write the complete phased bug-fix plan in `.orchestrator/plans/`.
3. **Failing Reproduction Test First (`qa-test-assurance`):** Dispatch `qa-test-assurance` to write or run a **failing reproduction test** that proves the defect exists.
4. **Surgical Single-Writer Fix (`worker-executor`):** Direct **`worker-executor` ("The Worker" — sole production file writer)** to execute the steps in `.orchestrator/plans/fix-<problem-name>.md` respecting Hexagonal Architecture boundaries, then re-run `qa-test-assurance` to confirm `PASS` and audit the diff via `secops-auditor`.
