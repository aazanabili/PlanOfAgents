---
description: Run the comprehensive Quality, Cross-Platform Security, and Clean/Hexagonal Code Audit Gate
agent: architect-orchestrator
---

Run the **Full QA + SecOps + Clean Code Audit Gate** on the following scope (or on the current repository changes if no scope is specified):

$ARGUMENTS

1. Run `node .opencode/scripts/factory-gate.mjs map` and `node .opencode/scripts/factory-gate.mjs snapshot`.
2. Dispatch `qa-test-assurance` (to execute risk-tiered verification tests via `factory-gate.mjs qa-run`, generating `artifacts/qa-reports/<task-id>/<run-id>/report.json` + `raw.log`, and returning the compact receipt) and `secops-auditor` (to audit the diff/scope and its enforcement boundaries against the compiled Clean Code and Cross-Platform Security rules, update `SECURITY_EVIDENCE_MATRIX.md`, and return the compact receipt). If the audit scope mentions SEO, GEO, AI visibility, or MCP/WebMCP, also consult `mcp-seo-geo-agent` in parallel via a Compact Task Card. Run `factory-gate.mjs verify` after each subagent turn.
3. If any defects or security vulnerabilities are detected, synthesize the findings into a structured remediation plan at `.orchestrator/plans/fix-audit-<date>.md` so they can be fixed via `/fix`.
4. Conclude with the mandatory **5-bullet Strict Final Report**.
