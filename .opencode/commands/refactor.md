---
description: Perform a behavior-preserving architectural or clean-code refactoring under strict pre/post test equivalence
agent: architect-orchestrator
---

Execute a **Behavior-Preserving Refactoring** on the following scope:

$ARGUMENTS

Follow these mandatory steps:
1. Run `node .opencode/scripts/factory-gate.mjs route <target-files...>`. Ensure regression/characterization tests exist for the target scope; if coverage is insufficient, dispatch **`qa-test-assurance`** to write characterization tests and confirm `PASS` BEFORE altering production code.
2. If the router outputs `"SPECIALISTS": "NONE"`, author `.orchestrator/plans/refactor-<target>.md` directly; otherwise consult the triggered specialist(s) via Compact Task Cards.
3. Run `factory-gate.mjs snapshot`, direct **`worker-executor` ("The Worker")** to execute the refactoring (in a single session for `Tier 1–2` scopes, breaking files `> 350` lines, reducing complexity `<= 10`, extracting Hexagonal adapters, and eliminating dead code), and run `factory-gate.mjs verify worker-executor --strict-scope`.
4. Dispatch **`qa-test-assurance`** to confirm 100% test pass rate with zero behavioral drift (and **`secops-auditor`** when `secopsRequired: true` or `Tier >= 3`).
5. Conclude with the mandatory 5-bullet Strict Final Report.

