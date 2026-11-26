---
description: Add a new feature or upgrade an existing system via the Contract-Delta Pipeline (Mode B)
agent: architect-orchestrator
---

Activate **Mode B (Feature Evolution / Upgrade)** to implement the following feature:

$ARGUMENTS

Follow these mandatory steps:
1. Ensure `.orchestrator/REPO_MAP.md` is current (`node .opencode/scripts/factory-gate.mjs map`), run `node .opencode/scripts/factory-gate.mjs impact <target-files...>` to scope affected modules/tests, and run `node .opencode/scripts/factory-gate.mjs route <target-files...>` to determine the calibrated Risk-Tier Floor (`Tier 0–4`), required `SPECIALISTS:`, and `secopsRequired` / `warRoomRequired` flags.
2. If `Tier 0–1` or (`Tier 2` with `"SPECIALISTS": "NONE"`), author `.orchestrator/plans/feature-<feature-name>.md` directly. Otherwise, launch all required Read-Only specialists in parallel in Round 1 using Compact Task Cards (and invoke `war-room-council` on irreversible `Tier 3–4` decisions). Run Round 2 only for specialists with a named conflict or `DISPUTE` (reusing `sessionID`). If requirements are ambiguous or disputed, **ask the user with Options + Manager's Recommendation**.
3. Write `.orchestrator/plans/feature-<feature-name>.md` once.
4. Run `factory-gate.mjs snapshot`, direct **`worker-executor` ("The Worker")** (in a single session for bounded `Tier 0–2` plans without intermediate verification dependencies, or phase-by-phase for `Tier 3–4`), and run `factory-gate.mjs verify worker-executor`.
5. Verify via `qa-test-assurance` (executing tests through `factory-gate.mjs qa-run`) and (when `secopsRequired: true` or `Tier >= 3`) `secops-auditor`—launched in parallel for `Tier 1–2` and sequentially for `Tier 3–4`—and conclude with the mandatory 5-bullet Strict Final Report.
