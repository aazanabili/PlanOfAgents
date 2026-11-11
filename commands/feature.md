---
description: Add a new feature or upgrade an existing system via the Contract-Delta Pipeline (Mode B)
agent: architect-orchestrator
---

Activate **Mode B (Feature Evolution / Upgrade)** to implement the following feature:

$ARGUMENTS

Follow these mandatory steps:
1. Analyze the feature's impact across all 5 target platforms (Web, Windows, Linux, Android, Apple) and assign a Risk Tier (`Tier 0` to `Tier 4`).
2. If the feature is `Tier 3` or `Tier 4`, invoke `war-room-council` first to challenge the design.
3. Deliberate with `polyglot-data-architect` and the affected Read-Only specialists until every involved specialist grants full confidence in the completeness of the plan (`CONFIDENCE: APPROVED`). If any requirement is unclear or disputed among specialists, **ask the user to settle the matter along with your explicit Manager recommendation**.
4. Write the complete plan divided into sequential phases and exhaustive atomic steps in `.orchestrator/plans/feature-<feature-name>.md`, then direct **`worker-executor` ("The Worker" — sole production file writer)** phase by phase, and verify the result through `qa-test-assurance` and `secops-auditor`.
