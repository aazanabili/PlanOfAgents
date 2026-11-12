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
   - Any notes in the `Live Plan Revision Log`.
3. Verify repository integrity via `git status -s` and run a quick compiler preflight (`typecheck` / `build`) to establish baseline health.
4. Direct **`worker-executor` ("The Worker")** to resume execution starting from the first incomplete step of that phase.
5. Re-engage the verification gates (`qa-test-assurance` and `secops-auditor`) upon phase completion, update `[x]` marks in the plan file, and proceed until the plan is `100% COMPLETED`.
6. Conclude with the mandatory 5-bullet Strict Final Report.

