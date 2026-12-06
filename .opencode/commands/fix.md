---
description: Fix a bug or resolve an incident via the 4-Stage Isolated Triage & TDD Loop (Mode C)
agent: architect-orchestrator
---

Activate **Mode C (4-Stage Isolated Bug Fix — `reproduce -> diagnose -> fix -> verify`)** to resolve the following issue:

$ARGUMENTS

Follow these mandatory steps:
1. **Reproduction, Diagnosis & Plan (`reproduce -> diagnose`):** Run `node .opencode/scripts/factory-gate.mjs impact <affected-files...>` and `node .opencode/scripts/factory-gate.mjs route <affected-files...>`. Inspect logs and code paths (consulting affected Read-Only specialists in parallel only if triggered by the router or required for cross-domain root-cause analysis). If `ARCHITECTURE_LOCK.md` is absent, confirm explicitly with the user before proceeding and record that confirmation in the plan metadata. If expected behavior is ambiguous or a fix trade-off is disputed, **ask the user with Options + Manager's Recommendation**. Write `.orchestrator/plans/fix-<problem-name>.md`.
2. **Failing Reproduction Test First (`qa-test-assurance`):** Run `node .opencode/scripts/factory-gate.mjs snapshot`, dispatch `qa-test-assurance` to write/run a deterministic **failing reproduction test** via `factory-gate.mjs qa-run` (`MUST be FAIL`), wait for `<subagent>` completion, and run `node .opencode/scripts/factory-gate.mjs verify qa-test-assurance`.
3. **Single-Session Surgical Fix (`worker-executor`):** Run `node .opencode/scripts/factory-gate.mjs snapshot`, direct **`worker-executor` ("The Worker")** to execute the fix steps in a single session respecting Hexagonal boundaries, wait for `<subagent>` completion, and run `node .opencode/scripts/factory-gate.mjs verify worker-executor --strict-scope` (enforcing zero out-of-manifest scope creep).
4. **Verify (`verify`):** Run `qa-test-assurance` (via `factory-gate.mjs qa-run`, `MUST be PASS`); run `secops-auditor` diff audit **only when `secopsRequired: true` or `Tier >= 3`** (in parallel with QA for `Tier 1–2` when required, or sequentially with individual `snapshot` -> wait -> `verify` for `Tier 3–4`). Wait for all `<subagent>` completions, run `factory-gate.mjs verify`, mark `[x]` in `.orchestrator/plans/fix-<problem-name>.md`, and conclude with the mandatory 5-bullet Strict Final Report.
