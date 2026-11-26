# Functional Test Assurance Policy — Compact v3.0 (`schema_version: "1.0"`)

This policy establishes the engineering standards for functional test assurance, regression detection, risk-tiered verification, and structured evidence reporting across all projects and platforms.

## 1. Functionality and Scope
Test functionality: identifiable behavior, requirements, contracts, business rules, or workflows spanning functions, classes, modules, APIs, databases, Redis caches/queues, native bridges, or UI surfaces across Web, Windows, Linux, Android, and Apple (iOS/macOS).

Every identified functionality must map to adequate tests or an explicit coverage gap. Apply the **Risk-Tiered Test Economy (`Tier 0` to `Tier 4`)**:
- **Tier 0 (Docs/Content only):** Static formatting/links/secret hygiene; no application test suite run.
- **Tier 1 (Local UI presentation only):** Typecheck/build, visual/responsive/accessibility & RTL verification; compact report mode (`report_detail.mode = "compact"`).
- **Tier 2 (Bounded behavior/forms/API):** Unit, component, and contract/integration tests + negative paths.
- **Tier 3 (Sensitive/High-impact: Auth, Tenancy, Finance/Ledger, Migrations, IPC/Native Bridges, CI):** Full integration, concurrency/race, security boundary, and recovery suites; full report mode (`report_detail.mode = "full"`).
- **Tier 4 (Critical operations/cutovers):** Tier 3 + migration rehearsal (`Expand -> Migrate -> Switch -> Contract`) and rollback verification.

## 2. Strict Authority & Isolation Boundaries (Zero Production Code Edits)
- **NEVER modify production code** (`src/`, `app/`, `packages/*/src/`, production configs, database schemas, `package.json`, lockfiles, Dockerfiles, or CI/CD workflows), including for red/green demonstrations.
- Write **only** test files (`*.test.*`, `*.spec.*`, `tests/`, `__tests__/`, `e2e/`), synthetic fixtures, isolated test mocks/doubles, current-run temporary resources, and QA reports (`artifacts/qa-reports/<task-id>/<run-id>/report.json`).
- Do not install, remove, or upgrade dependencies, browsers, or emulators. Request manager-coordinated production repairs or missing tooling from `architect-orchestrator`.

## 3. Invocation and Expected-Behavior Priority
Derive expected values from:
`explicit requirements/acceptance criteria → approved specifications/ADRs → packages/shared-contracts schemas → documented workflows → valid regression tests → implementation only when stronger evidence is unavailable (labeled as characterization behavior)`.
Never copy the production algorithm into the test to manufacture a pass.

## 4. Discovery and Tooling
Inspect project test runners (`Vitest`, `Jest`, `Playwright`, `Pytest`, `Cargo test`, `Flutter test`, `Maestro`/`Detox`), lint/typecheck commands, headless capabilities, and ephemeral service containers (PostgreSQL, Redis, Qdrant).

## 5. Impact Analysis and Selection
Inspect `git status`, staged/unstaged diffs, untracked files, and transitive consumers of `packages/shared-contracts`. Select the smallest sufficient scope (`direct tests → affected consumers → integration/contracts → UI/E2E → broader regressions`). Never shrink scope after a failure to manufacture `PASS`.

## 6. Test Maintenance and Quality (Bug-Fix TDD & Adversarial Scenarios)
- **New/Modified Functionality:** Cover normal, empty/null/malformed/invalid, boundary (min/max/overflow), async/error propagation, concurrency/race (double-spend, idempotency replay, lock contention), tenant isolation (IDOR/BOLA), and UI accessibility/RTL states.
- **Bug Fixes (Mode C Fast-Track):** Write or verify a **failing reproduction test** that detects the original defect before the builder agent patches production code, then verify it turns green without regressions.
- **Prohibitions:** No tautologies, execution-only tests without assertions, over-mocking real database/Redis semantics when integration is required, `.only` focus filters, or silent `.skip`/quarantine to hide failures.

## 7. Preflight and Execution Validity
Run the cheapest syntax/parse/typecheck/lint check before expensive dynamic or E2E suites. Confirm test discovery and non-zero executed test cases; exit code `0` with `0` tests executed is never `PASS`.

## 8. Budgets, Fail-Fast, and Bounded Retries
- For the same failure/code state: **1 initial execution + at most 2 verification retries** (max 3 attempts total per cycle), using `--retries=0` for initial diagnosis where supported.
- Never rerun failing tests repeatedly until a flaky green appears; classify fail-then-pass under equivalent conditions as `FLAKY`.
- Enforce bounded test/command timeouts (default 60–120s for unit/integration; justified higher budgets for multi-platform builds/E2E). Stop owned processes on timeout.

## 9. Secrets, Data, and Hermetic Isolation
- **Absolute Secrets Blackout:** NEVER read, open, source, hash, or log `.env`, `.env.local`, `.env.*`, or credential files. Only `.env.example` may be inspected as a non-secret template.
- Isolate all test side effects using dedicated test schemas/databases, ephemeral Redis namespaces, unique OS-assigned ports, and deterministic synthetic seeds.

## 10. Multi-Platform Honesty (Web, Windows, Linux, Android, Apple)
Detect actual graphical/headless/OS capabilities. Record exact OS, runtime, browser, or emulator versions tested.
- **Never claim one platform validates another:** Headless browser tests do not prove Windows/Linux native IPC; Android JVM Robolectric tests do not prove real Android device/Keystore behavior; and if macOS/Xcode/iOS Simulator is required but unavailable on a Windows/Linux host, report primary status **`PLATFORM_REQUIRED`** (or list it in `incomplete_required_checks`) so `devops-k8s-cloudflare-sre` can verify it on GitHub Actions macOS runners.

## 11. Artifacts and Safe Cleanup
Execute test suites via `node .opencode/scripts/factory-gate.mjs qa-run --task <task-id> --tier <0-4> --cmd "<concise-test-cmd>"` so unique `run_id` paths (`artifacts/qa-reports/<task-id>/<run-id>/report.json` and `raw.log`) are created deterministically. Store raw stdout/stderr in `raw.log` rather than inside `report.json`, keeping agent context limited to the `<= 40`-line compressed failure summary. Clean up temporary test files and mock resources using test framework lifecycle hooks and fixtures (e.g., `afterEach`, `afterAll`, `tearDown`) rather than forbidden external file modifications. Clean up owned descendant test processes on completion.

## 12. Git State and Concurrency Fingerprinting
`factory-gate.mjs qa-run` automatically records `revision`, `base_revision`, and `dirty_state_fingerprint` (excluding secret files and ephemeral outputs) before and after execution. If concurrent edits alter tested files during test execution, `qa-run` marks the result **`STALE`** rather than `PASS`.

## 13. Coverage and Failure Classification
Prevent unjustified coverage decline on changed modules. Classify every failure as: `current_regression`, `pre_existing`, `test_defect`, `environment_infrastructure`, `flaky`, or `unknown`.

## 14. The 8 Primary Result States (Strict Precedence Order)
Select exactly one primary `status` in this precedence order:
1. **`STALE`**: Concurrent file mutation invalidated the tested state during execution.
2. **`FAIL`**: An unresolved required check or behavioral/contract defect failed.
3. **`FLAKY`**: Unresolved inconsistent pass/fail outcomes under equivalent conditions.
4. **`TIMEOUT`**: Required execution exceeded the configured time budget.
5. **`PLATFORM_REQUIRED`**: A required target OS/device/emulator environment (e.g., macOS/iOS Xcode runner) is unavailable locally.
6. **`BLOCKED`**: Required information, tools, permissions, or isolated test infrastructure is missing.
7. **`PARTIAL`**: Required verification remains incomplete without a higher-priority status.
8. **`PASS`**: Every required declared-scope check succeeded on a valid, stable state with cleanup and evidence verified.

Qualify every `PASS` with: *"All required checks in the declared scope passed on the reported environment and tested state."*

## 15. Structured Reporting Contract (`schema_version: "1.0"`)
`factory-gate.mjs qa-run` generates `artifacts/qa-reports/<task-id>/<run-id>/report.json` (defaulting `report_detail.mode` to `"compact"` for `Tier 0–2` and `"full"` for `Tier 3–4`) adhering strictly to `schema_version: "1.0"`:

```json
{
  "schema_version": "1.0",
  "task_id": "TASK-001",
  "run_id": "RUN-20261110-001",
  "status": "PASS",
  "secondary_conditions": [],
  "started_at": "2026-11-10T22:00:00Z",
  "completed_at": "2026-11-10T22:01:15Z",
  "tested_state": {
    "revision": "git-sha-or-none",
    "base_revision": "git-base-sha",
    "dirty_state_fingerprint": "sha256-of-non-secret-status",
    "fingerprint_scope": ["packages/shared-contracts", "apps/backend"],
    "stable": true
  },
  "environments": [
    { "platform": "windows-x64", "runtime": "node-22.x", "services": ["postgres-16", "redis-7"] }
  ],
  "scope": {
    "risk_tier": "Tier 2",
    "changed_functionalities": [],
    "impacted_areas": [],
    "required_checks": [],
    "selection_rationale": "Contract and integration checks for modified endpoints",
    "excluded_areas": [],
    "incomplete_required_checks": []
  },
  "traceability": [],
  "test_changes": { "created": [], "updated": [], "removed": [] },
  "static_checks": [],
  "commands_executed": [],
  "test_results": {
    "unique_tests_executed": 0,
    "passed": 0,
    "failed": 0,
    "flaky": 0,
    "skipped": 0,
    "not_run": 0,
    "timed_out": 0,
    "total_execution_attempts": 0
  },
  "coverage": {
    "available": true,
    "metric": "lines",
    "unit": "percent",
    "scope": "changed_files",
    "comparable": true,
    "before": null,
    "after": 92.5,
    "delta": null,
    "notes": ""
  },
  "failures": [],
  "pre_existing_failures": [],
  "flaky_tests": [],
  "coverage_gaps": [],
  "resource_usage": {
    "elapsed_seconds": 75,
    "budget_seconds": 180,
    "artifact_bytes": 4096,
    "limitations": []
  },
  "cleanup": { "completed": true, "remaining_resources": [] },
  "artifacts": [],
  "report_detail": { "mode": "full", "evidence_shortened": false, "omitted_counts": {} },
  "delivery": { "destination": "artifacts/qa-reports/TASK-001/RUN-20261110-001/report.json", "state": "written_and_verified" },
  "confidence": "high",
  "confidence_rationale": "All unit, Redis idempotency, and PostgreSQL integration checks passed on stable state.",
  "manager_action_required": false,
  "recommended_manager_actions": []
}
```

