---
description: Run the comprehensive Quality, Cross-Platform Security, and Clean/Hexagonal Code Audit Gate
agent: architect-orchestrator
---

Run the **Full QA + SecOps + Clean Code Audit Gate** on the following scope (or on the current repository changes if no scope is specified):

$ARGUMENTS

1. Dispatch `qa-test-assurance` to execute risk-tiered verification tests and emit `artifacts/qa-reports/<task-id>/<run-id>/report.json`.
2. Dispatch `secops-auditor` to audit the codebase/diff against the Clean Code Policy (`.opencode/rules/01-clean-code-policy.md`) and Cross-Platform Security Policy (`.opencode/rules/02-cross-platform-security-policy.md`), updating `SECURITY_EVIDENCE_MATRIX.md`.
3. If any defects or security vulnerabilities are detected, automatically synthesize the findings into a structured remediation plan at `.orchestrator/plans/fix-audit-<date>.md` so they can be immediately fixed via `/fix`.
4. Conclude with the mandatory **5-bullet Strict Final Report**.
