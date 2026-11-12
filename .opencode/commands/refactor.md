---
description: Perform a behavior-preserving architectural or clean-code refactoring under strict pre/post test equivalence
agent: architect-orchestrator
---

Execute a **Behavior-Preserving Refactoring** on the following scope:

$ARGUMENTS

Follow these mandatory steps:
1. Assign Risk Tier (typically `Tier 2`). Ensure comprehensive regression tests exist for the target scope. If test coverage is insufficient, dispatch **`qa-test-assurance`** to write characterization tests BEFORE altering any production code.
2. Verify all characterization tests pass (`PASS`) to establish a verified behavioral baseline.
3. Consult the relevant specialist (`core-backend-fintech` or `cross-platform-ui`) to load `clean-hexagonal-enforcer` or `ui-craft-and-anti-slop` and prepare the refactoring proposal in `.orchestrator/proposals/`.
4. Author the refactoring plan in `.orchestrator/plans/refactor-<target>.md`.
5. Direct **`worker-executor` ("The Worker")** to execute the refactoring phase by phase (breaking large files >350 lines, reducing cognitive complexity, extracting Hexagonal adapters, eliminating dead code).
6. Dispatch **`qa-test-assurance`** to confirm 100% test pass rate with zero behavioral drift, and **`secops-auditor`** to verify clean code compliance.
7. Conclude with the mandatory 5-bullet Strict Final Report.

