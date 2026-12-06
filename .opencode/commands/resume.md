---
description: Resume an in-progress or interrupted master plan from .orchestrator/plans/
agent: architect-orchestrator
---

Resume the execution of the following master plan:

$ARGUMENTS

Follow these mandatory steps:
1. Locate the active or specified plan file in `.orchestrator/plans/` (e.g. `.orchestrator/plans/<name>.md`). If no argument is provided, inspect the newest plan in `.orchestrator/plans/`.
2. Parse the plan phases and atomic steps to identify:
   - Already completed phases marked with `[x]`.
   - The first uncompleted phase marked with `[ ]`.
   - Any locked user decisions in `## 1`, notes in the `Live Plan Revision Log`, and deterministic retry state via `node .opencode/scripts/factory-gate.mjs attempt --lineage <plan-slug> --status`.
3. Verify repository integrity via `git status -s` and run a quick compiler preflight (`typecheck` / `build`) to establish baseline health.
4. Run `node .opencode/scripts/factory-gate.mjs snapshot`, direct **`worker-executor` ("The Worker")** to resume execution from the first incomplete step (in a single session if remaining phases have no intermediate verification dependency, or phase-by-phase for `Tier 3–4`), and run `node .opencode/scripts/factory-gate.mjs verify worker-executor`.
5. Run the verification gates (`qa-test-assurance` and `secops-auditor` when required), update `[x]` marks in the plan file as each phase passes verification, and proceed until all planned phases are verified (or report any `BLOCKED` / `PLATFORM_REQUIRED` state honestly).
6. Conclude with the mandatory 5-bullet Strict Final Report.

