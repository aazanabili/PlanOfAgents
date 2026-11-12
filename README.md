# OpenCode Project-Ready Configuration Package (10 Custom Factory Agents + 4 Preserved Built-In Agents)

All files and folders in this repository are organized in the **exact Project-Local structure** so you can **select all and copy-paste them directly into the root folder of any specific project** where you want `opencode` to run the **Contract-Driven Autonomous Software Factory** across **Web + Windows + Linux + Android + Apple (iOS/macOS)**.

---

## 1. Ready-to-Copy Directory Structure (Project-Local)

Simply copy **`opencode.json`**, **`AGENTS.md`**, and the **`.opencode/`** folder from here and paste them directly into the root directory of your target project (e.g., `D:\MyProject\`):

```text
<Your-Project-Root>/
├── opencode.json                        # Project config, default_agent, preserved built-in agents (build, plan, general, explore), and V2 permissions
├── AGENTS.md                            # Project Constitution & Non-Compactable Policy Packet (v3.0)
└── .opencode/                           # Hidden OpenCode project folder containing all agents, skills, commands, and rules
    ├── rules/
    │   ├── 01-clean-code-policy.md          # Clean Code & Hexagonal Architecture Policy (22 Sections + 7-Day Dependency Cooldown)
    │   ├── 02-cross-platform-security-policy.md # Cross-Platform Security Policy (Web, API, Win, Linux, Android, Apple)
    │   ├── 03-functional-test-assurance-policy.md # Isolated Functional QA Policy (15 Sections + JSON Schema 1.0 + 8 States)
    │   └── 04-universal-seo-ai-search-policy.md # Universal SEO, AI Search (GEO), MCP/WebMCP & App Store (ASO) Policy
    ├── agents/                          # 10 Custom Factory Agents (Alongside OpenCode's 4 Built-In Default Agents)
    │   ├── architect-orchestrator.md        # (Primary — Pro Tier) Chief Orchestrator O0 + A1 + A2 + A12
    │   ├── worker-executor.md               # (Subagent — Flash Tier) "The Worker": Sole production file writer
    │   ├── war-room-council.md              # (Subagent — Pro Tier) 5-Persona Adversarial Red-Team Council
    │   ├── polyglot-data-architect.md       # (Subagent — Flash Tier, Read-Only Planner) Data & Contracts Architect A3 + A4
    │   ├── core-backend-fintech.md          # (Subagent — Pro Tier, Read-Only Planner) Backend, Concurrency & FinTech Ledger Architect A6
    │   ├── cross-platform-ui.md             # (Subagent — Flash Tier, Read-Only Planner) 5-Platform UI/UX Architect A5 + A7
    │   ├── mcp-seo-geo-agent.md             # (Subagent — Flash Lite Tier, Read-Only Planner) MCP/WebMCP & SEO/GEO/ASO Specialist
    │   ├── devops-k8s-cloudflare-sre.md     # (Subagent — Flash Tier, Read-Only Planner) DevOps, K8s & Multi-OS CI/CD Architect A10 + A11
    │   ├── qa-test-assurance.md             # (Subagent — Flash Tier, Test-Only Writer) Isolated QA Verifier A9
    │   └── secops-auditor.md                # (Subagent — Pro Tier, Read-Only Auditor) AppSec & Clean Code Gatekeeper A8
    ├── skills/                          # Specialized Agent Skills (Loaded dynamically on demand)
    │   ├── stack-pattern-negotiator/SKILL.md
    │   ├── war-room-debate/SKILL.md
    │   ├── polyglot-db-selector/SKILL.md
    │   ├── clean-hexagonal-enforcer/SKILL.md
    │   ├── docker-k8s-cicd-blueprint/SKILL.md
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
        └── war-room.md                      # /war-room    (5-persona adversarial decision battle)
```

### Keeping Agent Configs Out of Git (`.gitignore`)
If you want to use this agent system inside a project **without committing agent configuration files to that project's Git repository**, add these lines to your target project's `.gitignore` (or `.git/info/exclude`):

```gitignore
# OpenCode Local Agent Factory & Orchestrator Artifacts
.opencode/
.orchestrator/
opencode.json
AGENTS.md
artifacts/qa-reports/
artifacts/secops-reports/
```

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
        DB["💾 polyglot-data-architect (Flash Tier)<br>• A3 PostgreSQL / Redis / BullMQ / Vector<br>• A4 API Contracts & Zod Schemas"]
        Backend["⚡ core-backend-fintech (Pro Tier)<br>• A6 Hexagonal Domain Logic & APIs<br>• Concurrency Locks & Stripe/Ledger"]
        UI["🎨 cross-platform-ui (Flash Tier)<br>• A5 UX/Accessibility & A7 Front-End<br>• Web + Win/Linux + Android/Apple"]
        MCP["🌐 mcp-seo-geo-agent (Flash Lite Tier)<br>• MCP/WebMCP Server Protocols<br>• Technical SEO / GEO / ASO"]
        DevOps["🚀 devops-k8s-cloudflare-sre (Flash Tier)<br>• A10 Docker / K8s / Multi-OS CI/CD<br>• A11 Cloudflare Zero-Trust & SRE"]
    end

    subgraph PlanFolder ["3. Central Plan of Record"]
        PlanDoc["📋 .orchestrator/plans/<name>.md<br>• Specialist Confidence Matrix (CONFIDENCE: APPROVED)<br>• Phased & Atomic Steps [x]<br>• Explicit File Manifest"]
    end

    subgraph ExecutionLayer ["4. Single-Writer Execution (The Worker)"]
        Worker["🔨 worker-executor (Sole Production Writer — Flash Tier)<br>• Executes plan steps phase-by-phase<br>• Runs typecheck, lint, and build"]
    end

    subgraph VerificationLayer ["5. Isolated Quality & Security Gates"]
        QA["🧪 qa-test-assurance (Test-Only Writer — Flash Tier)<br>• Multi-platform tests (*.test.*, *_test.go, test_*.py, src/test/*)<br>• Emits artifacts/qa-reports/<task-id>/<run-id>/report.json"]
        SecOps["🛡️ secops-auditor (Read-Only Auditor — Pro Tier)<br>• Audits diffs against Clean Code & OWASP<br>• Maintains SECURITY_EVIDENCE_MATRIX.md"]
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

Every agent's file system, shell execution, subagent invocation, and user interaction rights are strictly bounded in `.opencode/agents/*.md` and enforced via `opencode.json` (OpenCode V2 last-matching-rule-wins). The config loads universal clean code and cross-platform security rules via `instructions` (`01` and `02`), while domain-specific policies (`03` and `04`) are scoped to their respective agents (`qa-test-assurance` and `mcp-seo-geo-agent`). A top-level `policies` block hard-denies destructive Git commands and read/edit of secrets after all agent rules. Shell is open for diagnosis and tests; writes are accepted only by the Content-Based Git Gate, not by shell string filters:

| Agent Name | OpenCode Mode | Read Scope | Edit / Write Scope | Shell Execution Capabilities | Subagent & Question Authority |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **`architect-orchestrator`** | `primary` (Default) | Full (Platform secrets denied) | Fixed governance allowlist (`ARCHITECTURE_LOCK.md`, `STACK_AND_PATTERNS_MATRIX.md`, `DATA_TOPOLOGY.md`, `DESIGN.md`, `PRODUCT.md`), `docs/adr/*`, `docs/handover.md`, `.orchestrator/*` | Full execution; `ask` on `git push`, `git commit`, `kubectl`, `helm`, `terraform`, `wrangler`, `ssh`, migrations/deploys; destructive Git denied | **`subagent: allow (*)`** (Sole invoker)<br>**`question: allow (*)`** (Sole communicator) |
| **`war-room-council`** | `subagent` | Full (Platform secrets denied) | **Denied (`*`)** — Zero file edits | **Denied (`*`)** — Zero shell commands | `subagent: deny`<br>`question: deny` |
| **`polyglot-data-architect`** | `subagent` | Full (Platform secrets denied) | Drafts only (`.orchestrator/proposals/*`) | Full diagnostic & test execution; destructive Git denied; changes checked by Content Gate | `subagent: deny`<br>`question: deny` |
| **`core-backend-fintech`** | `subagent` | Full (Platform secrets denied) | Drafts only (`.orchestrator/proposals/*`) | Full diagnostic & test execution; destructive Git denied; changes checked by Content Gate | `subagent: deny`<br>`question: deny` |
| **`cross-platform-ui`** | `subagent` | Full (Platform secrets denied) | Drafts only (`.orchestrator/proposals/*`) | Full diagnostic & test execution; destructive Git denied; changes checked by Content Gate | `subagent: deny`<br>`question: deny` |
| **`mcp-seo-geo-agent`** | `subagent` | Full (Platform secrets denied) | Drafts only (`.orchestrator/proposals/*`) | Full diagnostic & test execution; destructive Git denied; changes checked by Content Gate | `subagent: deny`<br>`question: deny` |
| **`devops-k8s-cloudflare-sre`** | `subagent` | Full (Platform secrets denied) | Drafts only (`.orchestrator/proposals/*`) | Full diagnostic & test execution; destructive Git denied; changes checked by Content Gate | `subagent: deny`<br>`question: deny` |
| **`worker-executor`** ("The Worker") | `subagent` | Full (Platform secrets denied) | **Sole Production Code Writer** (Production code + `.env.example`). Blocked from tests, plans, governance, and `.opencode/*` | Full build, compile & package execution (`pnpm`, `uv`, `cargo`). `ask` on `git commit`, `git push`, deploys, migrations. Destructive Git denied | `subagent: deny`<br>`question: deny` |
| **`qa-test-assurance`** | `subagent` | Full (Platform secrets denied) | **Test-Only Writer** across platforms (`*.test.*`, `*.spec.ts/js/tsx/jsx`, `*_test.go/py/dart/rs`, `*Test.kt/java`, `src/test/*`, `vitest.config.*`, `artifacts/qa-reports/*`). Blocked from production code | Full test runner & build execution (all platforms); destructive Git denied; changes checked by Content Gate | `subagent: deny`<br>`question: deny` |
| **`secops-auditor`** | `subagent` | Full (Platform secrets denied) | `SECURITY_EVIDENCE_MATRIX.md` & `artifacts/secops-reports/*`. Blocked from production code | Full audit & scan tool execution (`pnpm audit`, `cargo audit`, `pip-audit`, `trivy`, `semgrep`, `gitleaks`); destructive Git denied | `subagent: deny`<br>`question: deny` |
| **Built-In `plan`** | `primary` (Tab) | Full (Secrets denied via global rule) | Project files denied by the shipped plan policy | Standard OpenCode shell rules; destructive Git denied | Cannot invoke `worker-executor` (blocked globally) |
| **Built-In `build`** | `primary` (Tab) | Full (Secrets denied via global rule) | **Escape hatch.** Full project edits outside the Single-Writer flow | Full shell; destructive Git denied by policy | Cannot invoke `worker-executor` (blocked globally) |
| **Built-In `@general` / `@explore`** | `subagent` | Full (Secrets denied via global rule) | **Denied (`*`)** — zero file edits | **Denied (`*`)** — zero shell commands | Subagent nesting blocked by OpenCode |

### 3.1 The Ironclad Git State Acceptance Gate & Safe Worktree Promotion Protocol

Instead of fragile string regex pattern-matching on shell commands, the factory enforces the Single-Writer principle deterministically via a **Content-Based Pre/Post State Verification Gate** conducted by `architect-orchestrator`:
1. **Pre-Turn Baseline Snapshot:** Records `PRE_HEAD=$(git rev-parse HEAD)`, `PRE_PATCH=$(git diff HEAD)`, and `PRE_UNTRACKED=$(git ls-files --others --exclude-standard)`.
2. **Subagent Execution (Main Workspace or Worktree):**
   - Subagent performs its bounded task.
   - **Parallel Worktree Isolation & Safe Promotion Protocol:** When running concurrent specialist research or experiments, create an isolated worktree:
     `git worktree add .worktrees/<task>-<agent> HEAD`
     Record baseline worktree commit: `PRE_WT_HEAD=$(git -C .worktrees/<task>-<agent> rev-parse HEAD)`.
     Explicitly command the subagent to change directory (`cd .worktrees/<task>-<agent>`) before running commands.
     Post-turn verification inside worktree:
     - **Silent Commit Check:** Confirm `git -C .worktrees/<task>-<agent> rev-parse HEAD == PRE_WT_HEAD`. Any silent commit rejects the phase immediately.
     - **Inspect Both Trees:** Verify both the worktree and the main repository to ensure zero leaked side-effects.
     - **Calculate Worktree Delta:** Compute diff hunks in `git -C .worktrees/<task>-<agent> diff HEAD` against its baseline, plus new untracked files in the worktree.
     - **Ownership Evaluation:** Confirm that modified files match `.orchestrator/proposals/<prefix>-*` only.
     - **Safe Promotion:** Copy accepted proposal files from `.worktrees/<task>-<agent>/.orchestrator/proposals/<prefix>-*` into the main workspace `.orchestrator/proposals/`.
     - **Clean Heavy Build Artifacts:** Purge heavy local build directories (`CARGO_TARGET_DIR`/`target/`, `.gradle/`, `build/`, `node_modules/`).
     - **Process Exit Verification:** Verify no active descendant processes remain.
     - **Safe Worktree Removal:** Remove the worktree using `git worktree remove .worktrees/<task>-<agent>` (without `--force`). If Git rejects removal due to untracked remnants, halt and display the remnants to the user rather than forcing deletion.
3. **Post-Turn Verification (Content Delta Calculation):**
   - **Silent Commit Detection:** Confirms `POST_HEAD == PRE_HEAD`. Any silent commit rejects the phase immediately.
   - **Content-Based Delta Calculation:** Computes `DELTA_CHANGES` = every file path whose diff hunk in `git diff HEAD` changed from `PRE_PATCH` (including pre-dirty files whose content changed or was wiped), plus any path in `git ls-files --others --exclude-standard` not present in `PRE_UNTRACKED`. A pre-existing modified or untracked file is ignored by the gate ONLY if its diff hunk remains completely unchanged; any modification to its content during the turn immediately pulls it into `DELTA_CHANGES` and subjects it to ownership validation.
   - **Ownership Evaluation:** Validates `DELTA_CHANGES` strictly against the Acceptance Gate Ownership Matrix:
     - Specialists: `.orchestrator/proposals/<prefix>-*` only.
     - Worker: Production code and `.env.example`/`.env.template` only (zero tests, zero governance).
     - QA: Test files (`tests/*`, `*/tests/*`, `src/test/*`, `*.test.*`) and `artifacts/qa-reports/*`.
     - SecOps: `SECURITY_EVIDENCE_MATRIX.md` and `artifacts/secops-reports/*`.
     - Orchestrator: Plans (`.orchestrator/plans/*`), governance (`ARCHITECTURE_LOCK.md`, `STACK_AND_PATTERNS_MATRIX.md`, `DATA_TOPOLOGY.md`, `DESIGN.md`, `PRODUCT.md`), and ADRs (`docs/adr/*`, `docs/handover.md`).
     - War-Room & `@explore`: **None** (zero file modifications).
   - Any unowned modification in `DELTA_CHANGES` halts the phase. Untracked unexpected files are purged by name; modified tracked files are presented to the user for decision.
4. **Honest Scope & Escape Hatch:** The gate validates tracked repository changes and prevents silent commits; it does not sandbox the shell process or uncommitted gitignored files. Zero production secrets in development environments is a strict prerequisite. Note: The Single-Writer principle does not apply if the user switches to the built-in `build` agent via `Tab`.

---

## 4. Master Use-Case & Slash Command Matrix

The factory organizes all SDLC workflows into 11 standard operational commands triggered by prompts or slash commands:

| Workflow Intent | Slash Command | Orchestrator Mode | Primary Plan / Artifact | Key Gates & Verification |
| :--- | :--- | :---: | :--- | :--- |
| **Brownfield Project Adoption** | `/adopt` | **Mode 0** | `STACK_AND_PATTERNS_MATRIX.md`<br>`DATA_TOPOLOGY.md`<br>`ARCHITECTURE_LOCK.md` | `@explore` scans existing repo -> infers stack -> user approval locks `LOCKED (ADOPTED)` |
| **Greenfield Project Build** | `/new-project <vision>` | **Mode A** | `ARCHITECTURE_LOCK.md`<br>`.orchestrator/plans/<project>.md` | Stage 1A Negotiation -> Stage 1B War-Room -> Consensus Sign-Off -> Worker -> QA/SecOps Gates |
| **Feature Evolution / Upgrade** | `/feature <description>` | **Mode B** | `.orchestrator/plans/feature-<name>.md` | 5-Platform Risk Tier (Tier 0–4) -> War-Room (if Tier 3/4) -> Specialist Sign-Off -> Worker -> QA/SecOps Gates |
| **Bug Fixing & Triage** | `/fix <issue/symptoms>` | **Mode C** | `.orchestrator/plans/fix-<name>.md` | 4-Stage Isolated TDD: Multi-symptom triage -> Failing Reproduction Test First -> Single-Writer Fix -> QA PASS |
| **UI Polish & Anti-Slop** | `/ui-polish <target>` | **UI Craft Gate** | `.orchestrator/plans/ui-polish-<name>.md` | Tier 1 by default -> WCAG 2.2 AA, RTL, Anti-Slop, native craft -> QA. Escalate to Tier 3 + `secops-auditor` if money, permissions, or auth display changes |
| **Clean-Code Refactoring** | `/refactor <scope>` | **Refactor Gate** | `.orchestrator/plans/refactor-<name>.md` | Characterization tests pass first -> Clean-Hexagonal refactoring via Worker -> Zero behavioral drift check |
| **Tier 4 DB Migration** | `/migrate <description>` | **Migration Gate** | `.orchestrator/plans/migrate-<name>.md` | Tier 4 design of all four phases. Worker executes **Expand + dual-write only**. Migrate and Switch are later plans. Contract is a subsequent release. User approval before any backfill, switch, or drop |
| **QA & Security Audit** | `/audit [scope]` | **Audit Gate** | `artifacts/qa-reports/<task-id>/<run-id>/report.json`<br>`SECURITY_EVIDENCE_MATRIX.md` | Risk-Tiered QA (`qa-test-assurance`) + AppSec Red-Team (`secops-auditor`) -> auto-generates fix plan if defects found |
| **Release Preparation** | `/release <version>` | **Release Gate** | Release manifest & changelog | Pre-flight QA + SecOps. `PLATFORM_REQUIRED` workflow is written by the Worker, not the orchestrator. User sign-off before version bump, tag, or publish |
| **Resume Interrupted Plan** | `/resume [plan-name]` | **Resume Engine** | Active `.orchestrator/plans/<name>.md` | Locates first uncompleted phase `[ ]` -> verifies git status -> directs Worker to resume seamlessly |
| **Adversarial Critique** | `/war-room <decision>` | **Stage 1B Gate** | War-Room Closed Deliberation Log | 5 Personas (Engineer, Devil's Advocate, Cynical User, Domain Expert, Maestro) to destroy weak assumptions |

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
    
    LockAdopted --> Unlocked["5. Autonomous Factory Unlocked!<br>Immediately ready for /feature, /fix, /refactor, /ui-polish & /audit"]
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
    Arch->>Arch: Load stack-pattern-negotiator & polyglot-db-selector skills
    Arch->>User: Propose STACK_AND_PATTERNS_MATRIX.md, DATA_TOPOLOGY.md, and DESIGN.md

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

    loop Phase by Phase Execution
        Arch->>Worker: Command Worker to execute Phase N steps
        Worker->>Worker: Write production code & run typecheck/build
        Worker-->>Arch: Phase N complete [x]
        Arch->>QA: Execute Risk-Tiered QA test suite
        QA-->>Arch: QA report.json (PASS / FAIL)
        Arch->>Sec: Run AppSec & Clean Code verification
        Sec-->>Arch: Update SECURITY_EVIDENCE_MATRIX.md
        opt Bounded Self-Healing (Max 3 attempts/cycle)
            Arch->>Worker: Dispatch diagnosis & fix failure
        end
    end

    Arch->>User: Delivery Summary (Strict 5-Bullet Final Report)
```

---

### 5.3 Case 2: Feature Evolution or Upgrade (`Mode B` / `/feature`)

Used when adding a new endpoint, screen, workflow, or third-party integration:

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

Used to triage, reproduce, and surgically eliminate bugs using strict Test-Driven Development (TDD):

```mermaid
flowchart TD
    BugReport(["/fix <issue/symptoms>"]) --> Triage["Stage 1: Multi-Symptom Triage & Root Cause<br>• Read logs, stack traces & affected code<br>• Consult Read-Only specialists for root cause<br>• Detect if 1 root cause resolves multiple symptoms"]
    
    Triage --> Consensus{"Specialist diagnosis<br>CONFIDENCE: APPROVED?"}
    Consensus -- Ambiguous --> UserAsk["❓ Escalate to User with Manager's Recommendation"]
    UserAsk --> Triage
    Consensus -- Approved --> WritePlan["Stage 2: Write Surgical Bug-Fix Plan<br>.orchestrator/plans/fix-<problem-name>.md"]

    WritePlan --> TDDTest["Stage 3: Failing Reproduction Test First<br>qa-test-assurance writes a test that reliably reproduces the bug<br>Outcome MUST be: FAIL"]
    
    TDDTest --> WorkerFix["Stage 4: Surgical Single-Writer Fix<br>worker-executor modifies code strictly per plan<br>Adheres to Hexagonal layers & zero side effects"]
    
    WorkerFix --> RerunQA["Stage 5: Verification Gate<br>Re-run qa-test-assurance -> MUST be: PASS"]
    RerunQA --> SecDiff["Stage 6: SecOps Diff Review<br>secops-auditor verifies fix introduces no security regressions"]
    SecDiff --> FinalFix["Stage 7: Output Strict 5-Bullet Final Report"]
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

## 6. Recommended Model Tier Matrix (`Pro` vs. `Flash` vs. `Flash Lite`)

Because **deep architectural reasoning** (low token volume, high strategic risk) is strictly separated from **step-by-step code writing and testing** (high token volume, guided by `.orchestrator/plans/<name>.md`), assigning models across 3 tiers (`Pro`, `Flash`, `Flash Lite`) delivers **maximum quality while saving 70%–80% of total token cost**. The factory agents are pinned to the active provider catalog:
- **`Pro` Tier (`xiaomi-token-plan-ams/mimo-v2.6-pro`):** Orchestration, war-room adversarial debate, complex backend concurrency/fintech, and AppSec audits.
- **`Flash` Tier (`minimax/MiniMax-M3.1-Flash`):** Single-writer production code execution, schemas/data, UI/UX architecture, DevOps, and QA test suites.
- **`Flash Lite` Tier (`opencode/glm-5.3-flash-free`):** Protocol templates, SEO/GEO metadata, sitemaps, and robots.txt.

| Agent File (`.opencode/agents/`) | Active Pinned Model | Assigned Tier | Token Volume | Why This Tier Is Optimal |
| :--- | :--- | :---: | :---: | :--- |
| **`architect-orchestrator.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | **`Pro`** | Low – Medium | Central brain: negotiates stack, resolves inter-specialist disputes, provides Manager recommendations to the user, and authors the master blueprint in `.orchestrator/plans/<name>.md`. |
| **`war-room-council.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | **`Pro`** | Very Low (Rarely invoked) | Simulates 5 adversarial personas from First Principles to expose fatal flaws and second-order scaling/security disasters before locking architecture. |
| **`core-backend-fintech.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | **`Pro`** | Low (Read-Only Planner) | Designs distributed concurrency locks, fencing tokens, `BullMQ` workflows, and `BigInt` Double-Entry financial ledgers where a single logic flaw is catastrophic. |
| **`secops-auditor.md`** | `xiaomi-token-plan-ams/mimo-v2.6-pro` | **`Pro`** | Low – Medium | Hunts multi-file vulnerabilities (`IDOR`, `Tauri/Electron IPC Escape`, `Race Conditions`, `Tenant Isolation Leaks`) and eliminates false positives via adversarial disproval. |
| **`worker-executor.md`** ("The Worker") | `minimax/MiniMax-M3.1-Flash` | **`Flash`** | **Very High (60%+ of project)** | **Biggest Cost Saver:** Executes the already-written, step-by-step plan in `.orchestrator/plans/<name>.md` and runs `typecheck`/`lint`/`build`. Using `Flash` instead of `Pro` cuts 75% of coding cost while avoiding the syntax/edit failures of `Flash Lite`. |
| **`polyglot-data-architect.md`** | `minimax/MiniMax-M3.1-Flash` | **`Flash`** | Low | Designs structured `Zod`/`TypeBox` contracts, `PostgreSQL` schemas, `Redis` patterns, and `Expand -> Migrate -> Switch -> Contract` migrations governed by `polyglot-db-selector`. |
| **`cross-platform-ui.md`** | `minimax/MiniMax-M3.1-Flash` | **`Flash`** | Low – Medium | Designs 5-platform UI components, `WCAG 2.2 AA` contrast, `RTL` layouts, and enforces `DESIGN.md` + `ui-craft-and-anti-slop` (`Material 3` & `Apple HIG`). |
| **`devops-k8s-cloudflare-sre.md`** | `minimax/MiniMax-M3.1-Flash` | **`Flash`** | Low | Produces declarative `Dockerfile`, `Kubernetes/Helm`, `OpenTelemetry`, and Multi-OS `GitHub Actions` blueprints governed by `docker-k8s-cicd-blueprint`. |
| **`qa-test-assurance.md`** | `minimax/MiniMax-M3.1-Flash` | **`Flash`** | Medium – High | Writes and executes Unit, Integration, Concurrency, and E2E test suites rapidly across multi-platform test frameworks (`vitest`, `pytest`, `cargo test`, `go test`, `gradle`) and emits `report.json`. |
| **`mcp-seo-geo-agent.md`** | `opencode/glm-5.3-flash-free` | **`Flash Lite`** | Low | Generates standardized protocol & discovery templates (`robots.txt`, `llms.txt`, `XML Sitemaps`, `JSON-LD`, `IndexNow`, `ASO`, and `MCP` schemas) governed by `04-universal-seo-ai-search-policy.md`. |

### Built-In OpenCode Agents (`opencode.json`):
- **`plan` (Primary):** Recommended **`Pro`** (when used manually via `Tab` for architectural exploration).
- **`build` (Primary) & `general` (Subagent):** Recommended **`Flash`** (or **`Pro`** for complex ad-hoc debugging).
- **`explore` (Subagent):** Recommended **`Flash Lite`** (ultra-fast, read-only codebase search and file discovery).

---

## 7. How to Use: Cheat-Sheet & Daily Commands

### Starting OpenCode in Your Target Project
Once `opencode.json`, `AGENTS.md`, and `.opencode/` are in your project root, launch OpenCode:

```bash
opencode
```
`architect-orchestrator` automatically loads as your default primary agent.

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
