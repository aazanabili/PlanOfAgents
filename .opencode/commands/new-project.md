---
description: Start a greenfield multi-platform project build (Stage 1A Stack Negotiation -> Stage 1B War-Room Critique -> Stage 2 Consensus Master Plan & Phase-Gated Execution)
agent: architect-orchestrator
---

Activate **Mode A (Greenfield Project Build)** for the following project:

$ARGUMENTS

Follow these mandatory steps:
1. Summarize the project vision and target platforms (Web, Windows, Linux, Android, Apple iOS/macOS) in the same language the user wrote in (or in English).
2. Begin **Stage 1A (Interactive Discovery & Stack Negotiation)** using `stack-pattern-negotiator`, `polyglot-db-selector`, and `ui-craft-and-anti-slop` skills to define the languages, Hexagonal Clean Architecture, per-route-class SSR/SSG/ISR rendering strategy (`STACK_AND_PATTERNS_MATRIX.md`), database topology (PostgreSQL + 6 Canonical Redis Patterns + BullMQ + Offline-First sync), visual system (`DESIGN.md`), **Search & AI Visibility Profile** (`PRODUCT.md`: target markets/locales, AI Crawler Matrix licensing, content pillars, entity `sameAs`, KPIs, and user-owned off-page/webmaster tasks), and Security Profile (Section A1).
3. In **Stage 1B**: invoke `war-room-council` (requiring the Compact Adversarial Memo with `>= 3` falsifiable objections). Resolve all fatal flaws and ask the user for approval before writing `ARCHITECTURE_LOCK.md` with `STATUS: LOCKED`.
4. In **Stage 2 (Milestone-Gated Execution)**: launch the Read-Only specialist agents in parallel in Round 1 using Compact Task Cards (`.orchestrator/proposals/<prefix>-*.md`). Run Round 2 only for specialists with a named conflict or `DISPUTE` (reusing `sessionID`). If anything is ambiguous or disputed, **ask the user with Options + Manager's Recommendation**, then write `.orchestrator/plans/<project-plan-name>.md` (assigning production manifests/configs to `worker-executor` and test-runner configs like `vitest.config.*`, `playwright.config.*`, `jest.config.*`, and `conftest.py` exclusively to `qa-test-assurance`). Before each phase-gated **`worker-executor`** turn, run `node .opencode/scripts/factory-gate.mjs snapshot`, and after the turn run `node .opencode/scripts/factory-gate.mjs verify worker-executor` (which accumulates active-plan changes in `.orchestrator/state/last-diff.patch` across phases). Run `worker-executor` static preflight (`typecheck`, lint, incremental `build`) after every phase, and execute **`qa-test-assurance`** (via `factory-gate.mjs qa-run`) + **`secops-auditor`** at the two strategic milestones: **Milestone 1** (after `Phase 1 + Phase 2` backend/contracts) and **Milestone 2** (after `Phase 3 + Phase 4` UI/MCP/DevOps integration).
