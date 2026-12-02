# OpenCode Project-Ready Configuration Package (v3.2 — Dual-Mode Hybrid/Cloud & Fast-QA Factory)

Copy **`opencode.json`**, **`AGENTS.md`**, and **`.opencode/`** into the root of the target project. Do not copy this `README.md`, `.git/`, `.gitignore`, or `.gitattributes` (unless you also want LF normalization in the target repo). The tree below matches the files in this repository. OpenCode then runs the **Contract-Driven Autonomous Software Factory** across **Web + Windows + Linux + Android + Apple (iOS/macOS)**, with one-command switching between **Home Hybrid (`Ollama` + Cloud)** and **Away-from-Home (`100% Cloud`)**.

---

## 1. Ready-to-Copy Directory Structure (Project-Local)

Simply copy **`opencode.json`**, **`AGENTS.md`**, and the **`.opencode/`** folder from here and paste them directly into the root directory of your target project (e.g., `D:\MyProject\`):

```text
<Your-Project-Root>/
├── opencode.json                        # default_agent, instructions: [], Ollama provider, explicit built-in models, policies, global permissions
├── AGENTS.md                            # Project Constitution, Three Ledgers, Dual-Mode & Fast-QA Packet (v3.2)
└── .opencode/                           # Hidden OpenCode project folder containing profiles, scripts, agents, skills, commands, and rules
    ├── profiles.json                    # Dual-Mode model map (cloud default vs hybrid Home Ollama + RTX 4070 embeddings)
    ├── scripts/
    │   ├── factory-mode.mjs             # Profile switcher & Ollama probe: auto | hybrid | cloud | status
    │   └── factory-gate.mjs             # Deterministic Git Gate (snapshot, verify), Calibrated Router (route), Map (map), Impact (impact), & Fast-QA Runner (qa-run)
    ├── rules/
    │   ├── 01-clean-code-policy.md          # Clean Code & Hexagonal Architecture Policy (compiled into Worker & SecOps bodies)
    │   ├── 02-cross-platform-security-policy.md # Cross-Platform Security Policy (compiled into Worker & SecOps bodies)
    │   ├── 03-functional-test-assurance-policy.md # Isolated Functional QA Policy (15 Sections + JSON Schema 1.0 + 8 States, synced with qa-run)
    │   └── 04-universal-seo-ai-search-policy.md # Universal SEO, AI Search (GEO), MCP/WebMCP & App Store (ASO) Policy
    ├── agents/                          # 10 Custom Factory Agents (Alongside OpenCode's 4 Built-In Default Agents)
    │   ├── architect-orchestrator.md        # (Primary — Pro Tier) Chief Orchestrator O0 + A1 + A2 + A12
    │   ├── worker-executor.md               # (Subagent — Cloud Flash) "The Worker": Sole production file writer
    │   ├── war-room-council.md              # (Subagent — Pro Tier) 5-Persona Adversarial Red-Team Council
    │   ├── polyglot-data-architect.md       # (Subagent — Cloud Flash, Read-Only Planner) Data & Contracts Architect A3 + A4
    │   ├── core-backend-fintech.md          # (Subagent — Pro Tier, Read-Only Planner) Backend, Concurrency & FinTech Ledger Architect A6
    │   ├── cross-platform-ui.md             # (Subagent — Cloud Flash, Read-Only Planner) 5-Platform UI/UX Architect A5 + A7
    │   ├── mcp-seo-geo-agent.md             # (Subagent — Cloud Flash, Read-Only Planner) MCP/WebMCP & SEO/GEO/ASO Specialist
    │   ├── devops-k8s-cloudflare-sre.md     # (Subagent — Cloud Flash, Read-Only Planner) DevOps, K8s & Multi-OS CI/CD Architect A10 + A11
    │   ├── qa-test-assurance.md             # (Subagent — Cloud Flash, Test-Only Writer, Compiled QA Policy) Isolated QA Verifier A9 via qa-run
    │   └── secops-auditor.md                # (Subagent — Pro Tier, Read-Only Auditor) AppSec & Clean Code Gatekeeper A8
    ├── skills/                          # Specialized Agent Skills (Loaded dynamically on demand)
    │   ├── stack-pattern-negotiator/SKILL.md
    │   ├── war-room-debate/SKILL.md
    │   ├── polyglot-db-selector/SKILL.md
    │   ├── clean-hexagonal-enforcer/SKILL.md
    │   ├── docker-k8s-cicd-blueprint/SKILL.md
    │   ├── ui-sdk-primitives-and-agent/SKILL.md   # Optional opt-in: UI SDK (@ui-sdk/*) behaviors, agent bridge security, testing
    │   ├── ui-craft-and-anti-slop/
    │   │   ├── SKILL.md
    │   │   └── references/
    │   │       ├── craft-floor.md
    │   │       └── native-android-ios.md
    │   └── deep-security-hunting/
    │       ├── SKILL.md
    │       └── references/
    │           ├── desktop-mobile-ipc-attacks.md
    │           └── ai-and-tenant-isolation.md
    └── commands/                        # 11 Custom Slash Commands inside OpenCode TUI
        ├── adopt.md                         # /adopt       (Mode 0: Adopt existing brownfield repository)
        ├── new-project.md                   # /new-project (Mode A: Greenfield project build)
        ├── feature.md                       # /feature     (Mode B: Contract-delta feature evolution)
        ├── fix.md                           # /fix         (Mode C: 4-stage surgical TDD bug fix)
        ├── ui-polish.md                     # /ui-polish   (Eliminate AI-slop, enforce WCAG & native craft)
        ├── refactor.md                      # /refactor    (Behavior-preserving clean-code refactoring)
        ├── migrate.md                       # /migrate     (Tier 4 zero-downtime DB migration)
        ├── audit.md                         # /audit       (Full QA & AppSec Red-Team audit gate)
        ├── release.md                       # /release     (Pre-flight verification & release packaging)
        ├── resume.md                        # /resume      (Resume in-progress or interrupted plan)
        └── war-room.md                      # /war-room    (child session: agent war-room-council, subagent: true)
```

### Keeping Agent Configs & Generated Files Out of Git (Team Stealth Mode)
When working inside a **team repository** and you want **zero footprint** in `git status`, commits, or `.gitignore` (neither the factory configs nor the governance/report files it generates), run the built-in local Git excluder:

```bash
node .opencode/scripts/factory-mode.mjs git-hide              # Hides factory + all generated root docs & reports in .git/info/exclude
# Or combine with startup auto-mode:
node .opencode/scripts/factory-mode.mjs auto --hide-git
```

- Uses Git's local-only `.git/info/exclude` (never touches the team's `.gitignore` and never gets pushed).
- Ownership enforcement in `factory-gate.mjs` (`snapshot` / `verify`) still monitors excluded governance files so `worker-executor` cannot tamper with them.
- Optional flags: pass `--keep-docs` if you want generated project docs (`ARCHITECTURE_LOCK.md`, `DESIGN.md`, etc.) to remain visible to Git; run `git-unhide` to remove the managed block cleanly.

This repository's `.gitignore` excludes only local runtime state (`.orchestrator/`, `artifacts/`, `.worktrees/`). If you prefer adding rules manually to a target project's `.gitignore` or `.git/info/exclude`, use the full block below:

```gitignore
# OpenCode Local Agent Factory, Generated Governance & Orchestrator Artifacts
/.opencode/
/.orchestrator/
/.worktrees/
/opencode.json
/AGENTS.md
/artifacts/qa-reports/
/artifacts/secops-reports/
/ARCHITECTURE_LOCK.md
/STACK_AND_PATTERNS_MATRIX.md
/DATA_TOPOLOGY.md
/DESIGN.md
/PRODUCT.md
/SECURITY_EVIDENCE_MATRIX.md
/docs/handover.md
/docs/adr/
```

`.worktrees/` is created by the orchestrator's worktree protocol (`git worktree add .worktrees/<task>-<agent> HEAD`). `.orchestrator/` already covers plans (`.orchestrator/plans/`) and repair counters (`.orchestrator/state/<lineage>.json`).

---

## 2. System Architecture & Topology

The Factory implements the **Consensus-Driven Master Plan & Single-Writer Principle**. All domain specialists read and propose architecture in parallel, but **only `worker-executor` writes production code** inside the factory flow, strictly guided by an approved master plan. Switching to the built-in `build` agent with `Tab` is an explicit escape hatch and is outside that rule.

```mermaid
flowchart TD
    User(["👤 USER (Natural Language / Prompt)"])

    subgraph OrchestrationLayer ["1. Strategic Orchestration & User Interface"]
        Manager["🧠 architect-orchestrator (Primary — Pro Tier)<br>• O0 Orchestration & Consensus Director<br>• A1 Requirements & A2 Architecture Lock<br>• Sole Interface to User (question: allow)<br>• A12 Handover & Documentation"]
        WarRoom["⚔️ war-room-council (Subagent — Pro Tier)<br>• 5 Adversarial Personas<br>• Pre-Lock Stress Testing Gate"]
    end

    subgraph SpecialistsLayer ["2. Read-Only Domain Specialists (Proposals & Confidence Sign-Off)"]
        direction TB
        DB["💾 polyglot-data-architect (Cloud Flash)<br>• A3 PostgreSQL / Redis / BullMQ / Vector<br>• A4 API Contracts & Zod Schemas"]
        Backend["⚡ core-backend-fintech (Pro Tier)<br>• A6 Hexagonal Domain Logic & APIs<br>• Concurrency Locks & Stripe/Ledger"]
        UI["🎨 cross-platform-ui (Cloud Flash)<br>• A5 UX/Accessibility & A7 Front-End<br>• Web + Win/Linux + Android/Apple"]
        MCP["🌐 mcp-seo-geo-agent (Cloud Flash)<br>• MCP/WebMCP Server Protocols<br>• Technical SEO / GEO / ASO"]
        DevOps["🚀 devops-k8s-cloudflare-sre (Cloud Flash)<br>• A10 Docker / K8s / Multi-OS CI/CD<br>• A11 Cloudflare Zero-Trust & SRE"]
    end

    subgraph PlanFolder ["3. Central Plan of Record"]
        PlanDoc["📋 .orchestrator/plans/name.md<br>• Status APPROVED_FOR_EXECUTION<br>• Sign-off, file manifest, phases, Live Plan Revision Log"]
    end

    subgraph ExecutionLayer ["4. Single-Writer Execution (The Worker)"]
        Worker["🔨 worker-executor (Sole Production Writer — Cloud Flash)<br>• Executes instructed Phase N (or single-session Tier 0–2)<br>• Preflight: typecheck, Biome/Oxlint/ESLint, Ruff/ty/Pyright, cargo clippy/check, incremental build"]
    end

    subgraph VerificationLayer ["5. Isolated Quality & Security Gates"]
        QA["🧪 qa-test-assurance (Test-Only Writer — Cloud Flash)<br>• Test-file allowlist in section 3.1<br>• Executes via factory-gate.mjs qa-run (auto STALE + raw.log + report.json)<br>• 8 statuses: STALE through PASS"]
        SecOps["🛡️ secops-auditor (Read-Only Auditor — Pro Tier)<br>• Audits against rules 01 and 02<br>• Verdicts: confirmed, needs_validation, rejected, hardening_note<br>• Maintains SECURITY_EVIDENCE_MATRIX.md"]
    end

    User <-->|"Natural dialogue, Clarifications & Approval"| Manager
    Manager <-->|"Pre-Lock Adversarial Challenge"| WarRoom
    Manager <-->|"Deliberation & Sign-Off (CONFIDENCE: APPROVED)"| SpecialistsLayer
    Manager -->|"Writes Master Phased Plan"| PlanDoc
    Manager -->|"Directs Phase by Phase"| Worker
    PlanDoc -.->|"Guides file edits"| Worker
    Worker -->|"Build artifacts & code changes"| VerificationLayer
    VerificationLayer -->|"Pass / Fail Reports"| Manager
    QA -.->|"Reports defects to"| Manager
    SecOps -.->|"Reports vulnerabilities to"| Manager
```

---

## 3. Permission & Responsibility Matrix

Rights are composed by OpenCode V2, not by a single table inside one file. Last matching **permission** rule wins. **Policies** run after permissions and saved approvals and can only tighten access.

Composition order for this package:

1. Shipped agent base policy (every agent starts with `* / * allow`, plus `.env` read `ask`, plus the extra shipped rules for `build`, `plan`, `general`, and `explore`).
2. Global `permissions` in `opencode.json` (appended next).
3. Agent rules, appended last: frontmatter in `.opencode/agents/*.md` for the 10 factory agents, and `agents.<id>.permissions` in `opencode.json` for the 4 built-ins. A later agent `allow` overrides an earlier global permission `deny`.
4. Top-level `policies` (`tool.use`) hard-deny after that. A later policy `allow` only lifts an earlier policy `deny`. It does not grant access by itself. An agent `allow` cannot override a policy `deny`.

`opencode.json` sets `"instructions": []` so `@explore`, `@general`, `war-room-council`, and `architect-orchestrator` do not pay a 45 KB static token tax on every turn. Instead, universal architectural, financial, Redis, migration, and security invariants live in `AGENTS.md` (v3.2), while the detailed enforcement clauses of `.opencode/rules/01-clean-code-policy.md`, `.opencode/rules/02-cross-platform-security-policy.md`, and `.opencode/rules/03-functional-test-assurance-policy.md` are compiled directly into the prompt bodies of `worker-executor.md`, `secops-auditor.md`, and `qa-test-assurance.md` (and domain slices into each specialist's prompt body). Rule `04` is cited in `mcp-seo-geo-agent.md`.

`default_agent` is `architect-orchestrator`. No top-level `model` is set. `opencode.json` defines `provider.ollama` (`@ai-sdk/openai-compatible` at `http://127.0.0.1:11434/v1`) and pins explicit `model` keys on all 4 built-in agents (`build`, `plan`, `general`, `explore`) so `@explore` and `@general` never silently inherit `Pro` from `architect-orchestrator`. Shipped defaults use the `cloud` profile; `.opencode/scripts/factory-mode.mjs` toggles cleanly between `hybrid` and `cloud`.

### 3.0 Shared denies (exact resources in `opencode.json`)

Global `permissions` (overridable by a later agent rule):

- `external_directory` `*` = `ask` for every agent. No agent frontmatter overrides this.
- Read deny: `*.env`, `*.env.*`, `*.envrc`, `*.pem`, `*.key`, `*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.pfx`, `*.mobileprovision`, `*id_rsa*`, `*id_ed25519*`, `*.npmrc`, `*secrets/*`. Later allows: `*.env.example`, `*.env.template`, `*.env.sample`, and typed source/test modules (`*.env.ts`, `*.env.tsx`, `*.env.js`, `*.env.jsx`, `*.env.mjs`, `*.env.cjs`, `*.env.d.ts`, `*.env.test.*`, `*.env.spec.*`).
- Edit deny: `*.env`, `*.env.*`, `*.envrc`, `*.pem`, `*.key`, `*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.pfx`, `*.mobileprovision`, `*id_rsa*`, `*id_ed25519*`, `*.npmrc`, `*secrets/*`, `*.ssh/*`, `*.aws/*`, `.opencode/*`, `opencode.json`, `AGENTS.md`. There is no global permission allow for `.env.example` edits.
- Shell deny: `git reset --hard*`, `git checkout -- *`, `git clean*`, `git stash drop*`, `git stash clear*`, `git push*--force*`, `git push* -f*`, `rm -rf /*`, `rm -rf ~*`.
- `subagent` `worker-executor` = `deny`. Only an agent rule that matches later can lift this. In this package, only `architect-orchestrator`'s `subagent: * allow` does that.

`policies` (not overridable by agent rules). These patterns are written as `tool.use` resources `action:value`:

- Shell hard-deny: the permission shell set above, plus `git restore*`, `git checkout -f*`, `git checkout *--force*`, `git switch --discard-changes*`, `git switch *-f*`.
- Read hard-deny: `*.env`, `*.env.*`, `*.envrc` (then `*.env.example`, `*.env.template`, `*.env.sample`, and typed source/test `*.env.ts`/`*.env.js`/`*.env.d.ts`/`*.env.test.*`/`*.env.spec.*` lift that policy deny only), `*.pem`, `*.key`, `*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.pfx`, `*.mobileprovision`, `*id_rsa*`, `*id_ed25519*`, `*.npmrc`, `*secrets/*`, `*.ssh/*`, `*.aws/*`.
- Edit hard-deny: `*.env`, `*.env.*`, `*.envrc` (then `*.env.example`, `*.env.template`, `*.env.sample`, and typed source/test `*.env.ts`/`*.env.js`/`*.env.d.ts`/`*.env.test.*`/`*.env.spec.*` lift that policy deny only), `*.pem`, `*.key`, `*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.pfx`, `*.mobileprovision`, `*id_rsa*`, `*id_ed25519*`, `*.npmrc`, `*secrets/*`, `*.ssh/*`, `*.aws/*`, `.opencode/*`, `opencode.json`, `AGENTS.md`.

Each custom agent also repeats the secret **read** deny list in its own frontmatter, then allows `*.env.example`, `*.env.template`, `*.env.sample`, and typed `*.env.*` code/test extensions.

### 3.1 Per-agent deltas

| Agent | Mode | Edit (frontmatter / package override, last match) | Shell (effective) | Subagent, question, web |
| :--- | :---: | :--- | :--- | :--- |
| **`architect-orchestrator`** | `primary` (default) | `edit *` deny, then allow only `.orchestrator/*`, `ARCHITECTURE_LOCK.md`, `STACK_AND_PATTERNS_MATRIX.md`, `DATA_TOPOLOGY.md`, `DESIGN.md`, `PRODUCT.md`, `docs/adr/*`, `docs/handover.md`. Later denies: `.opencode/*`, `opencode.json`, `AGENTS.md`, `*.env*`. Cannot edit `README.md` or production code. | `shell *` allow, then frontmatter deny of the destructive set (including `git restore*`, `git checkout -f*`, `git switch --discard-changes*`, `git switch *-f*`) and `ask` on `git commit*`, `git push*`, `kubectl *`, `helm *`, `terraform *`, `wrangler *`, `ssh *`, `scp *`, `rsync *`, `alembic *`, `flyway *`, `prisma migrate deploy*`, `gh release *`. Policies still hard-deny destructive Git. | `subagent *` allow. This is the only agent whose rules lift the global `worker-executor` deny. `question *` allow. Web tools stay at the base allow. |
| **`war-room-council`** | `subagent` | `edit *` deny | `shell *` deny | `subagent` deny, `question` deny. Web tools stay at the base allow. |
| **Five planners** (`polyglot-data-architect`, `core-backend-fintech`, `cross-platform-ui`, `mcp-seo-geo-agent`, `devops-k8s-cloudflare-sre`) | `subagent` | Identical frontmatter: `edit *` deny, then `.orchestrator/proposals/*` allow, then deny `.opencode/*`, `opencode.json`, `AGENTS.md`, `*.env*`. | `shell *` allow. That later rule overrides the global **permission** denies for destructive Git. The hard stop is `policies`, not the agent file. | `subagent` deny, `question` deny. Web tools stay at the base allow. |
| **`worker-executor`** | `subagent` | `edit *` allow, then deny secrets, governance (`.orchestrator/*`, the five root governance files, `docs/adr/*`, `docs/handover.md`, `.opencode/*`, `opencode.json`, `AGENTS.md`), `SECURITY_EVIDENCE_MATRIX.md`, `artifacts/secops-reports/*`, `artifacts/qa-reports/*`, and the test globs below. Later allows: `*.env.example`, `*.env.template`. `README.md` is not denied. | `shell *` allow, then frontmatter deny of `git reset --hard*`, `git checkout -- *`, `git clean*`, force-push, stash drop/clear, and `rm -rf`. `ask` on `git commit*`, `git push*`, `kubectl *`, `helm *`, `terraform *`, `wrangler *`, `docker push*`, `prisma migrate deploy*`. No frontmatter ask for `ssh`, `scp`, `rsync`, `alembic`, `flyway`, or `gh release`. `git restore*` / `git switch --discard-changes*` are policy-denied only. | `subagent` deny, `question` deny. `webfetch *` and `websearch *` are `ask`. |
| **`qa-test-assurance`** | `subagent` | `edit *` deny, then allow the test globs below and `artifacts/qa-reports/*`. Later denies: `.opencode/*`, `opencode.json`, `AGENTS.md`, `*.env*`. The agent prompt is narrower than this allowlist: it names `*.test.*`, `*.spec.*`, `tests/`, `__tests__/`, `e2e/`, fixtures, and QA reports only. | `shell *` allow. No destructive-Git denies in the agent file. Policies are the hard stop. | `subagent` deny, `question` deny. `webfetch *` and `websearch *` are `ask`. |
| **`secops-auditor`** | `subagent` | `edit *` deny, then allow `SECURITY_EVIDENCE_MATRIX.md` and `artifacts/secops-reports/*`. Later denies: `.opencode/*`, `opencode.json`, `AGENTS.md`, `*.env*`. | `shell *` allow. No scanner allowlist is pinned in the agent file or in `opencode.json`. `release.md` asks for `pnpm audit`, `cargo audit`, and the 7-day cooldown check. Rule `02` section I2 names Gitleaks and Trivy as supply-chain controls, not as permission resources. | `subagent` deny, `question` deny. Web tools stay at the base allow. Loads `deep-security-hunting` and `clean-hexagonal-enforcer` from the prompt, not from a permission rule. |
| **Built-in `plan`** | `primary` (Tab) | This package adds no edit rules. Shipped plan policy denies project edits except files under `~/.opencode/plan`. | Shipped shell rules, minus global permission denies and policy hard-denies. | Pinned to `Pro`. Cannot launch `worker-executor` (global deny, not overridden). Shipped policy allows questions. |
| **Built-in `build`** | `primary` (Tab) | Escape hatch for ordinary project files, including tests and `README.md`. This package only adds edit allows for `*.env.example` and `*.env.template`. Still cannot edit `.opencode/*`, `opencode.json`, `AGENTS.md`, or the secret patterns (global permission + policy). | Shipped shell allow, minus global permission denies and policy hard-denies. | Pinned to `Cloud Flash`. Cannot launch `worker-executor`. Can still launch other subagents. Shipped policy allows questions. |
| **Built-in `general`** | `subagent` | This package: `edit *` deny. | This package: `shell *` deny. | Adaptive (`ollama/mimo-v2.6:latest` in `hybrid`, `Cloud Flash` in `cloud`). Shipped policy denies questions and launching subagents. Global `worker-executor` deny also applies. |
| **Built-in `explore`** | `subagent` | This package: `edit *` deny (also denied by the shipped explore policy). | This package: `shell *` deny. That overrides the shipped explore policy, which otherwise allows shell. | Adaptive (`ollama/mimo-v2.6:latest` in `hybrid`, `Cloud Flash` in `cloud`). Shipped explore denies every action except shell, read, glob, grep, webfetch, websearch, and `external_directory`. This package removes shell. Question and subagent stay denied. |

QA permission allowlist, which `worker-executor` denies as a matching set: `*.test.ts`, `*.test.tsx`, `*.test.js`, `*.test.jsx`, `*.spec.ts`, `*.spec.tsx`, `*.spec.js`, `*.spec.jsx`, `*_test.go`, `*_test.py`, `*_test.dart`, `*_test.exs`, `*_test.rs`, `*Test.kt`, `*Tests.kt`, `*Test.java`, `*Tests.java`, `*Tests.swift`, `test_*.py`, `*/test_*.py`, `conftest.py`, `*/conftest.py`, `tests/*`, `*/tests/*`, `__tests__/*`, `*/__tests__/*`, `e2e/*`, `*/e2e/*`, `src/test/*`, `*/src/test/*`, `src/androidTest/*`, `*/src/androidTest/*`, `*Tests/*`, `*UITests/*`, `vitest.config.*`, `*/vitest.config.*`, `playwright.config.*`, `*/playwright.config.*`, `jest.config.*`, `*/jest.config.*`, `jest.setup.*`, `*/jest.setup.*`, `__snapshots__/*`, `*/__snapshots__/*`, `*.snap`, `fixtures/*`, `*/fixtures/*`.

`build` and `plan` are not inside the Single-Writer flow. Switching to `build` with `Tab` is an explicit escape hatch. It does not lift policy denies on factory governance files or secrets.

### 3.2 The Three Ledgers, Scripted Git/QA Engine (`factory-gate.mjs`) & Dual-Mode Switcher (`factory-mode.mjs`)

To eliminate redundant token billing and parent context bloat while keeping 100% of quality and security gates, `AGENTS.md` and `architect-orchestrator.md` enforce **Three Ledgers** backed by `.opencode/scripts/factory-gate.mjs` (6 subcommands) and `.opencode/scripts/factory-mode.mjs`:

1. **The Context Ledger (Pointer-Only IPC & Impact Scoping):**
   - `node .opencode/scripts/factory-gate.mjs map` generates `.orchestrator/REPO_MAP.md` from workspace manifests and checks whether any active agent is pinned to `ollama/*` while Ollama is offline (`runtimeWarning: HYBRID_OLLAMA_OFFLINE`).
   - `node .opencode/scripts/factory-gate.mjs impact <files-or-terms...>` locates impacted source and test files (`<= 15` each) without scanning unrelated directories—using batched `/api/embed` with local `embeddinggemma-2:latest` (cached in `.orchestrator/state/semantic-index.json` across bounded monorepo candidates) in `hybrid` mode and falling back seamlessly in `<= 800ms` to deterministic lexical + import-graph scoring in `cloud` mode or when Ollama is unreachable.
   - `architect-orchestrator` dispatches subagents with a **Compact Task Card (`<= 10 lines`)** pointing to `.orchestrator/REPO_MAP.md` and target files on disk—never pasting policies, plans, or proposals into prompts.
   - Subagents write full proposals/reports to disk (`.orchestrator/proposals/<prefix>-*.md` or `artifacts/*`) and return a **Strict Receipt (`<= 8 lines`)** (`CONFIDENCE`, `ARTIFACT`, `OWNED_PATHS`, `CONTRACTS_CHANGED`, `CONFLICTS`, `OPEN_QUESTIONS`).
2. **The Decision Ledger (Dual-Mode Switching, Team Stealth Exclude, Mechanical Floor, Model Ceiling):**
   - `node .opencode/scripts/factory-mode.mjs <auto|hybrid|cloud|status|git-hide|git-unhide>` switches adaptive agents (`@explore`, `@general`) and semantic mode between Home `Ollama` (`hybrid`) and Away-from-Home `Cloud` (`cloud`) using `.opencode/profiles.json` and persists `.orchestrator/state/mode-state.json`, and supports `--hide-git` / `git-hide` (with optional `--keep-docs`) to exclude all factory and generated artifacts locally via `.git/info/exclude`.
   - `node .opencode/scripts/factory-gate.mjs route <files...>` computes the mandatory **Risk-Tier Floor (`Tier 0–4`)**, **`SPECIALISTS:`**, `secopsRequired`, `warRoomRequired`, and `seoRegressionCheck`. Pure UI presentation paths (`components/`, `views/`, `screens/`, `pages/`, `widgets/`, `layouts/`, `ui/`) without backend/IPC folders or hard security/ledger symbols do not falsely escalate to `Tier 3` on display words like `balance` or `tax`; ordinary public render paths raise `seoRegressionCheck: true` without invoking a specialist, while SEO metadata/routing controls invoke `mcp-seo-geo-agent` and `mcp/`/`webmcp/` surfaces escalate to `Tier 3 + secops`.
   - **Direct-to-Plan (`SPECIALISTS: NONE`):** In `Tier 0–1`, and in `Tier 2` when the script returns `"SPECIALISTS": "NONE"` (`directPlanAllowed: true`), `architect-orchestrator` (`Pro`) authors `.orchestrator/plans/<name>.md` directly and invokes `worker-executor`.
   - **Parallel Round 1 & Conditional Round 2:** When `SPECIALISTS` is non-empty, specialists run in parallel in the main workspace using deterministic prefixes (`a3-`, `a6-`, `a5-`, `mcp-`, `a10-`). Round 2 is forbidden when all receipts return `CONFIDENCE: APPROVED` and `CONFLICTS: NONE`; it runs only for conflicting/disputing specialists (reusing `sessionID`).
   - **Adversarial War-Room Memo:** `war-room-council` returns a compact memo (`<= 350 words`) that is invalid unless it documents at least **3 falsifiable objections** (data loss, privilege/tenant break, or cost/latency blowup).
3. **The Verification Ledger, Deterministic `qa-run` & Scripted Git State Acceptance Gate:**
   - **Deterministic QA Runner (`factory-gate.mjs qa-run`):** `qa-test-assurance` runs dynamic tests via `node .opencode/scripts/factory-gate.mjs qa-run --task <task-id> --tier <0-4> --cmd "<concise-test-cmd>"`. It computes pre/post non-secret source/test Git fingerprints (`STALE` detection, excluding parallel SecOps reports and `SECURITY_EVIDENCE_MATRIX.md`), enforces the zero-test guard on `Tier >= 2` (`FAIL` / `PARTIAL` unless `--allow-zero-tests` is passed for non-test static commands), archives full stdout/stderr to `artifacts/qa-reports/<task-id>/<run-id>/raw.log`, writes `report.json` (`schema_version: "1.0"`, `compact` mode for `Tier 0–2`, `full` for `Tier 3–4`), and returns a `<= 40`-line compressed summary so verbose test logs never bloat LLM context.
   - **Pre-Turn Baseline Snapshot:** `node .opencode/scripts/factory-gate.mjs snapshot [--reset-diff]` (captures `PRE_HEAD=$(git rev-parse HEAD)`, SHA-256 of working + staged `PRE_PATCH=$(git diff HEAD)` per dirty file, and `PRE_UNTRACKED=$(git ls-files --others --exclude-standard)` in `.orchestrator/state/gate-latest.json`, while excluding heavy build directories from ignored-secret scans via Git pathspecs).
   - **Post-Turn Verification (Content Delta Calculation):** `node .opencode/scripts/factory-gate.mjs verify <agent-id[,agent-id2...]>` (accepts comma-separated IDs such as `qa-test-assurance,secops-auditor` after a parallel `Tier 1–2` verification turn)
     - **Silent Commit Detection:** Confirms `POST_HEAD == PRE_HEAD`. Any silent commit rejects the phase immediately (`SILENT_COMMIT_DETECTED`).
     - **Content-Based Delta Calculation:** Computes `DELTA_CHANGES` = every file path whose diff hunk in `git diff HEAD` changed from `PRE_PATCH` (including pre-dirty files whose content changed or was wiped), plus any path in `git ls-files --others --exclude-standard` not present in `PRE_UNTRACKED`. A pre-existing modified or untracked file is ignored by the gate ONLY if its diff hunk remains completely unchanged; any modification to its content during the turn immediately pulls it into `DELTA_CHANGES` and subjects it to ownership validation.
     - **Ownership Evaluation (Synced Across `AGENTS.md`, `architect-orchestrator.md`, and `factory-gate.mjs`):**
       - Specialists: `.orchestrator/proposals/<prefix>-*` (`a3-`, `a6-`, `a5-`, `mcp-`, `a10-`) only.
       - Worker (`worker-executor`): Production code (including typed `*.env.ts` / `*.env.d.ts` schemas) and `.env.example`/`.env.template`/`.env.sample` only (zero tests, zero test-runner configs, zero governance). Also accumulates active-plan changes into `.orchestrator/state/last-diff.patch` on `PASS` across multi-phase milestones and self-healing retries (auto-resetting on a new plan file, new commit, or `snapshot --reset-diff`).
       - QA (`qa-test-assurance`): Full test allowlist (section 3.1) and `artifacts/qa-reports/*`.
       - SecOps (`secops-auditor`): `SECURITY_EVIDENCE_MATRIX.md` and `artifacts/secops-reports/*`.
       - Orchestrator (`architect-orchestrator`): `.orchestrator/*`, governance (`ARCHITECTURE_LOCK.md`, `STACK_AND_PATTERNS_MATRIX.md`, `DATA_TOPOLOGY.md`, `DESIGN.md`, `PRODUCT.md`), and ADRs (`docs/adr/*`, `docs/handover.md`).
       - War-room, `@explore`, and `@general`: **None** (zero file modifications).
     - Any unowned modification in `DELTA_CHANGES` halts the phase. Untracked unexpected files are purged by name; modified tracked files are presented to the user for decision (never blindly reverted with `git checkout` or `git reset`).
   - **Worktree Isolation (Write-Producing Shell Experiments Only):** Read-only planning and search run in the main tree. If an isolated worktree (`.worktrees/<task>-<agent>`) is created for experimental builds, verify `PRE_WT_HEAD`, promote accepted files, purge build dirs (`target/`, `.gradle/`, `build/`, `node_modules/`), verify process exit, and remove via `git worktree remove` without `--force`.
4. **Honest Scope & Escape Hatch:** The gate validates tracked/untracked repository changes and prevents silent commits; it does not sandbox the shell process or uncommitted gitignored files. Zero production secrets in development environments is a strict prerequisite. Note: The Single-Writer principle does not apply if the user switches to the built-in `build` agent via `Tab` (`build` still cannot edit `.opencode/*`, `opencode.json`, `AGENTS.md`, or secret patterns due to global permissions and policies).

---

## 4. Master Use-Case & Slash Command Matrix

The factory organizes all SDLC workflows into 11 Markdown commands in `.opencode/commands/`. Ten of them set `agent: architect-orchestrator` and omit `subagent`, so OpenCode switches the **current session** to that primary agent and uses its pinned model (`xiaomi-token-plan-ams/mimo-v2.6-pro`). `/war-room` is the exception: `agent: war-room-council` and `subagent: true`, so it runs in a background child and does not switch the parent session or its model.

| Workflow Intent | Slash Command | Orchestrator Mode | Primary Plan / Artifact | Key Gates & Verification |
| :--- | :--- | :---: | :--- | :--- |
| **Brownfield Project Adoption** | `/adopt` | **Mode 0** | `STACK_AND_PATTERNS_MATRIX.md`<br>`DATA_TOPOLOGY.md`<br>`DESIGN.md`<br>`ARCHITECTURE_LOCK.md` | `@explore` scans existing repo -> user approval locks `LOCKED (ADOPTED)`. Unlocks `/feature`, `/fix`, `/refactor`, `/ui-polish`, `/migrate`, `/audit`, and `/release`. |
| **Greenfield Project Build** | `/new-project <vision>` | **Mode A** | `ARCHITECTURE_LOCK.md`<br>`.orchestrator/plans/<project>.md` | Stage 1A Negotiation -> Stage 1B War-Room -> Consensus Sign-Off -> Phase-Gated Worker -> 2 Milestone QA (`qa-run`) + SecOps Gates |
| **Feature Evolution / Upgrade** | `/feature <description>` | **Mode B** | `.orchestrator/plans/feature-<name>.md` | 5-Platform Risk Tier (Tier 0–4) -> War-Room (if Tier 3/4) -> Specialist Sign-Off -> Worker -> QA/SecOps Gates |
| **Bug Fixing & Triage** | `/fix <issue/symptoms>` | **Mode C** | `.orchestrator/plans/fix-<name>.md` | 4-Stage Isolated TDD: Multi-symptom triage -> Failing Reproduction Test First -> Single-Writer Fix -> QA PASS |
| **UI Polish & Anti-Slop** | `/ui-polish <target>` | **UI Craft Gate** | `.orchestrator/plans/ui-polish-<name>.md` | Tier 1 by default -> WCAG 2.2 AA, RTL, Anti-Slop, native craft -> QA. Escalate to Tier 3 + `secops-auditor` if money, permissions, or auth display changes |
| **Clean-Code Refactoring** | `/refactor <scope>` | **Refactor Gate** | `.orchestrator/plans/refactor-<name>.md` | Characterization tests pass first -> Clean-Hexagonal refactoring via Worker -> Zero behavioral drift check |
| **Tier 4 DB Migration** | `/migrate <description>` | **Migration Gate** | `.orchestrator/plans/migrate-<name>.md` | Tier 4 design of all four phases. Worker executes **Expand + dual-write only**. Migrate and Switch are later plans. Contract is a subsequent release. User approval before any backfill, switch, or drop |
| **QA & Security Audit** | `/audit [scope]` | **Audit Gate** | `artifacts/qa-reports/<task-id>/<run-id>/report.json`<br>`SECURITY_EVIDENCE_MATRIX.md` | QA + SecOps. If defects are found, `audit.md` writes `.orchestrator/plans/fix-audit-<date>.md` for a later `/fix`. |
| **Release Preparation** | `/release <version>` | **Release Gate** | Release manifest & changelog | QA full suite + SecOps (`pnpm audit`, `cargo audit`, 7-day cooldown). Consult `mcp-seo-geo-agent` and `devops-k8s-cloudflare-sre`. `PLATFORM_REQUIRED` workflow is written by the Worker. User sign-off before version bump, tag, or publish. After that, `ask` still applies to `git commit`, `git push`, and `gh release`. |
| **Resume Interrupted Plan** | `/resume [plan-name]` | **Resume Engine** | Active `.orchestrator/plans/<name>.md` | No argument: newest plan in `.orchestrator/plans/`. Reads `[x]` / `[ ]` and `## 4. Live Plan Revision Log`. Preflight is `git status -s` plus typecheck/build, then Worker resumes the first incomplete step. |
| **Adversarial Critique** | `/war-room <decision>` | **Stage 1B Gate** | War-room child transcript (no plan file is required by `war-room.md`) | Runs `war-room-council` as a child (`subagent: true`). Five personas: Engineer, Devil's Advocate, Cynical User, Domain Expert, Maestro. Does not switch the parent to the orchestrator. |

### Command and lock rules that the files actually state

- **Architecture lock gate** (`architect-orchestrator.md` preflight): if `ARCHITECTURE_LOCK.md` is absent or `STATUS: DRAFT`, production-code plans for Mode B, `/refactor`, `/migrate`, `/ui-polish`, and `/release` are not authored. Route to Mode 0 or Mode A Stage 1A first. Mode C (`/fix`) and `/audit` may proceed on an unlocked repository only with explicit user confirmation recorded in the plan metadata.
- **Specialist scaling** (same prompt): Tier 0–1 fast-track; Tier 2 affected specialists; Tier 3–4 full roster plus `war-room-council`. Deliberation is capped at 2 rounds. A second round must reuse the same subagent `sessionID`.
- **Plan file contract** (same prompt). Every plan the orchestrator writes has:
  1. `# Plan: <Title>` and metadata: Mode (`A` / `B` / `C` in the prompt text), Risk Tier (`Tier 0–4`), Status `APPROVED_FOR_EXECUTION`.
  2. `## 1. Specialist Confidence Sign-Off & User Decisions`
  3. `## 2. Exact Target File Manifest` (`CREATE` / `MODIFY` / `RENAME` / `DELETE`)
  4. `## 3. Phases & Exhaustive Atomic Steps` (`### [ ] Phase N`, `Step N.M`)
  5. `## 4. Live Plan Revision Log`
- **Repair counters:** `.orchestrator/state/<lineage>.json`. Maximum 3 attempts per failure signature per cycle, and 6 per lineage after one orchestrator-authorized revised cycle.
- **Greenfield phase names** in the orchestrator prompt, not a universal schema: Phase 1 Contracts & DB Migrations, Phase 2 Core Domain & Backend, Phase 3 Cross-Platform UI, Phase 4 MCP/SEO/GEO & DevOps.
- **`/fix` vs Mode C:** `fix.md` submits four steps (consensus, write plan, failing test, worker fix plus re-verify). The standing Mode C prompt folds plan-writing into stage 1 and keeps verify as stage 4. Both require a failing reproduction test before the worker edits production code, then `qa-test-assurance` `PASS` and a `secops-auditor` diff review.
- **SecOps verdicts** (agent prompt, not a permission): `confirmed`, `needs_validation`, `rejected`, and non-blocking `hardening_note`.
- **QA primary statuses** (rule `03` and the QA prompt), in precedence order: `STALE`, `FAIL`, `FLAKY`, `TIMEOUT`, `PLATFORM_REQUIRED`, `BLOCKED`, `PARTIAL`, `PASS`. Schema version is `1.0`.

---

## 5. End-to-End Workflow Lifecycles

### 5.1 Case 0: Brownfield Project Adoption (`Mode 0` / `/adopt`)

Used when copying this agent package into an **existing, established codebase** without rebuilding from scratch:

```mermaid
flowchart TD
    Start(["/adopt"]) --> ScanRepo["1. Deep Exploration via @explore<br>• Scan package.json, Cargo.toml, go.mod, pyproject.toml<br>• Discover existing database schemas & migrations<br>• Identify platform clients (Web, Desktop, Mobile)<br>• Inspect CI/CD workflows & environment templates"]
    
    ScanRepo --> Synthesize["2. Synthesize Governance Artifacts<br>• STACK_AND_PATTERNS_MATRIX.md (Detected stack & toolchain)<br>• DATA_TOPOLOGY.md (Detected databases, caches & sync)<br>• DESIGN.md (Detected styling, tokens & component libraries)"]
    
    Synthesize --> ReviewUser["3. Review Baseline with User<br>Present discovered architecture & request adoption approval"]
    
    ReviewUser --> LockAdopted["4. Lock Architecture Baseline<br>Create ARCHITECTURE_LOCK.md with STATUS: LOCKED (ADOPTED)"]
    
    LockAdopted --> Unlocked["5. Factory unlocked for<br>/feature, /fix, /refactor, /ui-polish,<br>/migrate, /audit, and /release"]
```

---

### 5.2 Case 1: Greenfield Project Build (`Mode A` / `/new-project`)

Used when creating a new application, service, or multi-platform client from scratch:

```mermaid
sequenceDiagram
    autonumber
    actor User as 👤 USER
    participant Arch as 🧠 architect-orchestrator
    participant War as ⚔️ war-room-council
    participant Specs as 📚 Read-Only Specialists
    participant Worker as 🔨 worker-executor
    participant QA as 🧪 qa-test-assurance
    participant Sec as 🛡️ secops-auditor

    Note over User, Arch: STAGE 1A: Discovery & Stack Negotiation
    User->>Arch: /new-project or project description
    Arch->>Arch: Load stack-pattern-negotiator, polyglot-db-selector, and ui-craft-and-anti-slop
    Arch->>User: Propose STACK_AND_PATTERNS_MATRIX.md, DATA_TOPOLOGY.md, DESIGN.md, and PRODUCT.md

    Note over Arch, War: STAGE 1B: Adversarial War-Room Council
    Arch->>War: Convene 5 personas to stress-test stack, scale, latency & costs
    War-->>Arch: Unvarnished critique & Maestro binding verdict
    Arch->>User: Present resolved architecture & ask for approval
    User-->>Arch: Final Approval -> STATUS: LOCKED in ARCHITECTURE_LOCK.md

    Note over Arch, Specs: STAGE 2: Autonomous Factory Implementation
    Arch->>Specs: Deliberate on shared-contracts, DB schemas, APIs, UI shells, CI/CD
    Specs-->>Arch: CONFIDENCE: APPROVED (All specialists agree)
    opt If Ambiguity or Inter-Specialist Dispute Arises
        Arch->>User: Pause and ask User with Options + Manager's Recommendation
        User-->>Arch: User Decision
    end
    Arch->>Arch: Write exhaustive master plan in .orchestrator/plans/<project>.md

    rect rgb(245, 248, 255)
        Note over Arch, Sec: Milestone 1: Phase 1 (Contracts & DB) + Phase 2 (Core Domain & Backend)
        Arch->>Worker: Phase 1 & Phase 2 + static preflight (typecheck/lint/build)
        Worker-->>Arch: Milestone 1 Code Ready [x]
        Arch->>QA: Milestone 1 QA via factory-gate.mjs qa-run
        QA-->>Arch: Compact QA receipt (PASS / FAIL)
        Arch->>Sec: Milestone 1 AppSec & Clean Code verification
        Sec-->>Arch: Update SECURITY_EVIDENCE_MATRIX.md
    end

    rect rgb(245, 255, 248)
        Note over Arch, Sec: Milestone 2: Phase 3 (Cross-Platform UI) + Phase 4 (MCP/SEO & DevOps)
        Arch->>Worker: Phase 3 & Phase 4 + static preflight (typecheck/lint/build)
        Worker-->>Arch: Milestone 2 Code Ready [x]
        Arch->>QA: Milestone 2 Integration QA via factory-gate.mjs qa-run
        QA-->>Arch: Compact QA receipt (PASS / FAIL)
        Arch->>Sec: Milestone 2 Final AppSec & Clean Code audit
        Sec-->>Arch: Update SECURITY_EVIDENCE_MATRIX.md
    end

    opt Bounded Self-Healing (3 per cycle, 6 per lineage in .orchestrator/state)
        Arch->>Worker: Dispatch diagnosis and fix failure
    end

    Arch->>User: Delivery Summary (Strict 5-Bullet Final Report)
```

---

### 5.3 Case 2: Feature Evolution or Upgrade (`Mode B` / `/feature`)

Used when adding a new endpoint, screen, workflow, or third-party integration. Tier 0–1 is a fast-track; Tier 2 consults affected specialists; Tier 3–4 adds `war-room-council` and the full roster. Deliberation stops at 2 rounds:

```mermaid
flowchart TD
    Start(["/feature <description>"]) --> Impact["1. Platform Impact & Risk-Tiering (Tier 0 to Tier 4)<br>Web, Windows, Linux, Android, Apple"]
    Impact --> RiskCheck{"Risk Tier >= Tier 3?<br>(Auth, Payments, DB Migration, IPC)"}

    RiskCheck -- Yes --> WarRoom["⚔️ Invoke war-room-council<br>Attack design, second-order risks & data migration"]
    RiskCheck -- No --> ConsultSpecs

    WarRoom --> ConsultSpecs["2. Consult Affected Specialists (Read-Only)<br>polyglot-data-architect, core-backend, cross-platform-ui"]
    ConsultSpecs --> Deliberation{"All specialists confirm<br>CONFIDENCE: APPROVED?"}

    Deliberation -- No / Ambiguous --> UserEscalation["❓ Pause & Ask User<br>• Clear summary of options<br>• Manager's Explicit Recommendation"]
    UserEscalation --> ConsultSpecs

    Deliberation -- Yes --> AuthorPlan["3. Author Exhaustive Feature Plan<br>.orchestrator/plans/feature-<name>.md"]
    AuthorPlan --> WorkerExec["4. Direct worker-executor Phase by Phase<br>Sole Production Writer updates source code"]
    WorkerExec --> TestGate["5. Run qa-test-assurance<br>Unit, Integration & Contract tests"]
    TestGate --> SecOpsGate["6. Run secops-auditor<br>Diff audit, clean code & security checks"]
    SecOpsGate --> ReportDone["7. Mandatory Strict 5-Bullet Final Report"]
```

---

### 5.4 Case 3: Bug Fixing & Incident Resolution (`Mode C` / `/fix`)

Standing protocol in `architect-orchestrator.md` is four stages. `fix.md` submits the same work as four steps that split plan-writing out of stage 1 and fold verify into the last step. The diagram follows the agent prompt:

```mermaid
flowchart TD
    BugReport(["/fix or Mode C"]) --> Stage1["Stage 1: Reproduce, diagnose, consensus, write plan<br>• Consult relevant Read-Only specialists<br>• Check whether one root cause covers several symptoms<br>• Ask the user if behavior or the fix tradeoff is disputed<br>• Write .orchestrator/plans/fix-problem-name.md"]

    Stage1 --> Stage2["Stage 2: Failing test first<br>qa-test-assurance writes a deterministic reproduction<br>Outcome MUST be FAIL"]

    Stage2 --> Stage3["Stage 3: Surgical single-writer fix<br>worker-executor executes only the plan steps<br>Hexagonal boundaries, no unilateral deviation"]

    Stage3 --> Stage4["Stage 4: Verify<br>qa-test-assurance MUST be PASS<br>secops-auditor diffs the change<br>Mark the plan phase x"]
```

---

### 5.5 Case 4: UI/UX Enhancement & Anti-Slop Polish (`/ui-polish`)

Used to eliminate AI visual tropes, elevate aesthetic quality, and enforce platform craft standards:

```mermaid
flowchart TD
    UIPolish(["/ui-polish <target screen/component>"]) --> LoadSkill["1. Load ui-craft-and-anti-slop Skill<br>Read craft-floor.md & native-android-ios.md"]
    
    LoadSkill --> ReviewAudit["2. Visual Review<br>• Default Tier 1<br>• Escalate to Tier 3 + secops-auditor<br>if money, permissions, or auth display changes<br>• WCAG 2.2 AA Contrast (>= 4.5:1)<br>• RTL Survival and tabular numbers"]
    
    ReviewAudit --> SlopScan["3. AI-Slop Checklist Scan<br>❌ Nested cards inside cards<br>❌ Generic purple/blue AI gradients<br>❌ Low-contrast gray-on-gray text<br>❌ Redundant decorative eyebrow pills<br>❌ Unstyled browser focus rings/scrollbars"]
    
    SlopScan --> PlatformCheck{"Target Platform?"}
    PlatformCheck -- "Android" --> M3Check["Android Material 3 Slop Test<br>Dynamic Color, Edge-to-Edge, 1.3x font scaling"]
    PlatformCheck -- "Apple iOS/macOS" --> HIGCheck["Apple HIG Slop Test<br>SF Pro, Dynamic Type, Safe Areas, System Haptics"]
    PlatformCheck -- "Web / Desktop" --> FluidCheck["Responsive & Window Breakpoint Test<br>Custom scrollbars, selection styling, keyboard nav"]

    M3Check --> WriteUIPlan["4. Write UI Polish Plan<br>.orchestrator/plans/ui-polish-<name>.md"]
    HIGCheck --> WriteUIPlan
    FluidCheck --> WriteUIPlan

    WriteUIPlan --> ExecUI["5. Direct worker-executor<br>Apply styles, typography, layouts & assets"]
    ExecUI --> VerifyQA["6. Verify via qa-test-assurance<br>Visual, accessibility and RTL<br>Plus secops-auditor when Tier 3"]
```

---

### 5.6 Case 5: Tier 4 Zero-Downtime Database Migration (`/migrate`)

Used for safe, zero-downtime relational or vector database migrations. The first `/migrate` execution implements Expand and dual-write only. Migrate and Switch are later plans. Contract is a subsequent release after old clients retire:

```mermaid
flowchart LR
    subgraph P1 ["Phase 1: Expand"]
        E1["Add new column/table<br>Nullable or default value"]
        E2["Deploy dual-write adapter"]
    end

    subgraph P2 ["Phase 2: Migrate — later plan"]
        M1["Backfill historical records<br>Bounded idempotent batches"]
        M2["Verify backfill consistency"]
    end

    subgraph P3 ["Phase 3: Switch — later plan"]
        S1["Switch reads to new schema"]
        S2["Switch primary writes to new schema"]
    end

    subgraph P4 ["Phase 4: Contract — later release"]
        C1["Deprecate legacy adapter"]
        C2["Drop old column/table<br>later release only"]
    end

    P1 --> P2 --> P3 --> P4
```

---

## 6. Dual-Mode Model Tier Matrix (`CLOUD` Default vs. `HYBRID` Home Ollama)

The factory separates **reasoning-critical agents** (always kept on Cloud `Pro` / `Cloud Flash` to guarantee zero accuracy drop) from **adaptive helper agents** (`@explore`, `@general`) and **semantic impact indexing** (`embeddinggemma-2:latest`), which switch cleanly between `HYBRID` (at home with a local GPU like RTX 4070) and `CLOUD` (away from home, default shipped state) via `.opencode/profiles.json` and `.opencode/scripts/factory-mode.mjs`:

| Agent / Built-In | `CLOUD` Mode (Shipped Default / Away) | `HYBRID` Mode (Home `Ollama` + Cloud) | Role & Accuracy Rationale |
| :--- | :--- | :--- | :--- |
| **`architect-orchestrator.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | `xiaomi-token-plan-ams/mimo-v2.6-pro` | Central brain (`Pro`): stack negotiation, dispute resolution, and `.orchestrator/plans/<name>.md`. |
| **`war-room-council.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | `xiaomi-token-plan-ams/mimo-v2.6-pro` | 5-persona adversarial debate (`Pro`) to expose fatal architectural flaws before locking. |
| **`core-backend-fintech.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | `xiaomi-token-plan-ams/mimo-v2.6-pro` | Distributed concurrency locks, fencing tokens, `BullMQ`, and `BigInt` Double-Entry ledgers (`Pro`). |
| **`secops-auditor.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | `xiaomi-token-plan-ams/mimo-v2.6-pro` | Multi-file AppSec hunting (`IDOR`, `IPC Escape`, `RLS`, `Clean Code`) with zero false positives (`Pro`). |
| **`worker-executor.md`** | `xiaomi-token-plan-ams/mimo-v2.6-flash` | `xiaomi-token-plan-ams/mimo-v2.6-flash` | Single-writer production executor (`Cloud Flash`): reliable tool calling + static preflight. |
| **`qa-test-assurance.md`** | `xiaomi-token-plan-ams/mimo-v2.6-flash` | `xiaomi-token-plan-ams/mimo-v2.6-flash` | Writes risk-tiered tests (`Cloud Flash`); execution/fingerprinting/summaries offloaded to `factory-gate.mjs qa-run`. |
| **`polyglot-data-architect.md`** | `xiaomi-token-plan-ams/mimo-v2.6-flash` | `xiaomi-token-plan-ams/mimo-v2.6-flash` | Designs `Zod`/`TypeBox` contracts, `PostgreSQL` RLS schemas, `Redis` patterns, and migrations. |
| **`cross-platform-ui.md`** | `xiaomi-token-plan-ams/mimo-v2.6-flash` | `xiaomi-token-plan-ams/mimo-v2.6-flash` | Designs 5-platform UI components, `WCAG 2.2 AA`, `RTL`, and `ui-craft-and-anti-slop`. |
| **`devops-k8s-cloudflare-sre.md`** | `xiaomi-token-plan-ams/mimo-v2.6-flash` | `xiaomi-token-plan-ams/mimo-v2.6-flash` | Produces `Dockerfile`, `Kubernetes/Helm`, `OpenTelemetry`, and Multi-OS `GitHub Actions` specs. |
| **`mcp-seo-geo-agent.md`** | `xiaomi-token-plan-ams/mimo-v2.6-flash` | `xiaomi-token-plan-ams/mimo-v2.6-flash` | Technical SEO, GEO, ASO, and MCP/WebMCP contract design (`Cloud Flash`; MCP auth verified by `secops-auditor` on `Pro`). |
| **Built-In `plan`** (`opencode.json`) | `xiaomi-token-plan-ams/mimo-v2.6-pro` | `xiaomi-token-plan-ams/mimo-v2.6-pro` | Read-only architectural exploration (`Tab`). |
| **Built-In `build`** (`opencode.json`) | `xiaomi-token-plan-ams/mimo-v2.6-flash` | `xiaomi-token-plan-ams/mimo-v2.6-flash` | Escape-hatch direct editor (`Tab`). |
| **Built-In `@general`** (`opencode.json`) | `xiaomi-token-plan-ams/mimo-v2.6-flash` | **`ollama/mimo-v2.6:latest`** *(Local)* | Read-only background research (`edit`/`shell` denied); explicitly pinned to avoid `Pro` inheritance. |
| **Built-In `@explore`** (`opencode.json`) | `xiaomi-token-plan-ams/mimo-v2.6-flash` | **`ollama/mimo-v2.6:latest`** *(Local)* | Read-only codebase search (`edit`/`shell` denied); explicitly pinned to avoid `Pro` inheritance. |
| **`factory-gate.mjs impact`** | Lexical + Import-Graph | **`embeddinggemma-2:latest`** *(Local)* | Zero-cloud-token file & test impact scoping with automatic lexical fallback if Ollama is offline. |

### Recommended Local Ollama Tuning (12 GB VRAM e.g. RTX 4070)
When running `HYBRID` mode at home, set these environment variables for Ollama so `mimo-v2.6:latest` (`~6.6 GB`) and `embeddinggemma-2:latest` (`~1.3 GB`) stay co-resident in VRAM with fast KV cache and zero disk swapping:

```powershell
$env:OLLAMA_FLASH_ATTENTION="1"
$env:OLLAMA_KV_CACHE_TYPE="q8_0"
$env:OLLAMA_MAX_LOADED_MODELS="2"
$env:OLLAMA_NUM_PARALLEL="1"
```

---

## 7. How to Use: Cheat-Sheet & Daily Commands

### Starting OpenCode in Your Target Project
Once `opencode.json`, `AGENTS.md`, and `.opencode/` are in your project root, run the auto-switcher before launching OpenCode so it picks `hybrid` automatically at home (when Ollama is running) or `cloud` (`mimo-v2.6-flash`) when you are away (add `--hide-git` on team repos to keep all factory and generated files out of `git status` via `.git/info/exclude`):

```bash
node .opencode/scripts/factory-mode.mjs auto --hide-git
opencode
```

Manual mode & stealth Git commands (anytime):

```bash
node .opencode/scripts/factory-mode.mjs status      # Inspect active profile, models, Ollama, and .git/info/exclude state
node .opencode/scripts/factory-mode.mjs cloud       # Force 100% Cloud mode (optional: --flash <provider/model>)
node .opencode/scripts/factory-mode.mjs hybrid      # Force Home Hybrid mode (optional: --local ollama/<tag>)
node .opencode/scripts/factory-mode.mjs git-hide    # Hide factory + generated files locally via .git/info/exclude (add --keep-docs to keep docs visible)
node .opencode/scripts/factory-mode.mjs git-unhide  # Remove the managed block from .git/info/exclude
```
`default_agent` is `architect-orchestrator`, so a new session that has not selected an agent starts there. It does not replace the agent already stored on an existing session. The ten orchestrator slash commands switch the current session to `architect-orchestrator` and its pinned model. `/war-room` does not: it launches `war-room-council` in a child session and leaves the parent agent in place.

### Everyday Slash Commands
- **Adopt an existing project:**
  ```text
  /adopt Scan this existing repository and lock its architecture baseline.
  ```
- **Start a new greenfield project:**
  ```text
  /new-project Build a high-performance offline-first inventory management system for Web, Windows, and Android.
  ```
- **Add a new feature:**
  ```text
  /feature Add Stripe subscription billing with tier-based feature gating and BullMQ webhook retries.
  ```
- **Fix a reported bug or crash:**
  ```text
  /fix The Android checkout button crashes with a null pointer exception when network is disconnected.
  ```
- **Audit and polish UI screens:**
  ```text
  /ui-polish Review the dashboard cards and tables for RTL support, WCAG contrast, and Anti-AI Slop compliance.
  ```
- **Refactor messy code:**
  ```text
  /refactor Extract Hexagonal ports and adapters from the legacy monolithic payment handler.
  ```
- **Run zero-downtime DB migration:**
  ```text
  /migrate Migrate user profile metadata from PostgreSQL JSONB to dedicated columns with backward compatibility.
  ```
- **Run comprehensive QA & Security Audit:**
  ```text
  /audit Verify the entire codebase before release v1.2.0.
  ```
- **Prepare release:**
  ```text
  /release Prepare release v1.2.0 across Web, Windows, Linux, Android, and Apple clients.
  ```
- **Resume an interrupted session:**
  ```text
  /resume Continue the in-progress feature plan.
  ```
- **Convene the War-Room on a tough technical decision:**
  ```text
  /war-room Should we use Tauri v2 vs Electron for our multi-window desktop app, or use ElectricSQL vs PowerSync for local-first sync?
  ```

### Handling Orchestrator Escalations
When requirements are ambiguous or specialists debate a design trade-off, `architect-orchestrator` pauses and presents:
1. **Summary of the ambiguity or dispute.**
2. **Concrete Options (Option A, Option B, etc.).**
3. **Manager's Explicit Recommendation** (with technical rationale).

Simply reply with your preferred choice (e.g., *"Option A"* or *"Proceed with Manager's Recommendation"*), and the orchestrator immediately updates the master plan and resumes autonomous execution.
