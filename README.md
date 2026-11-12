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
    └── commands/                        # Custom Slash Commands inside OpenCode TUI
        ├── new-project.md                   # /new-project
        ├── feature.md                       # /feature
        ├── fix.md                           # /fix
        ├── ui-polish.md                     # /ui-polish
        ├── war-room.md                      # /war-room
        └── audit.md                         # /audit
```

### Important Tip: Keeping Agent Configs Out of Your Project's Git History (`.gitignore`)
If you want to use this agent system inside a project **without committing the agent files to that project's Git repository** (or if you want to ignore runtime plan/QA artifacts), add these lines to your target project's `.gitignore` (or `.git/info/exclude`):

```gitignore
# OpenCode Local Agent Factory & Orchestrator Artifacts
.opencode/
.orchestrator/
opencode.json
AGENTS.md
artifacts/qa-reports/
artifacts/secops-reports/
```

*(Note: If you later want to install this globally across all projects on a machine instead of a single project, copy `opencode.json`, `AGENTS.md`, and the contents inside `.opencode/*` directly into `~/.config/opencode/` and change `.opencode/rules/` to `~/.config/opencode/rules/` in `opencode.json`).*

---

## 2. How the System Operates

1. **Preserved OpenCode Default Agents (`build`, `plan`, `general`, `explore`):**
   - `architect-orchestrator` starts as the `default_agent`, while OpenCode's built-in primary agents (`build` and `plan`) remain 100% preserved and switchable anytime via the **`Tab`** key, and built-in subagents (`@general` and `@explore`) remain callable at any time.
2. **Consensus-Driven Master Plan + User Escalation + Single-Writer ("The Worker"):**
   - All 5 domain specialists (`polyglot-data-architect`, `core-backend-fintech`, `cross-platform-ui`, `mcp-seo-geo-agent`, `devops-k8s-cloudflare-sre`) are **Read-Only Planners** on project source files.
   - `architect-orchestrator` deliberates with them until every involved specialist grants `CONFIDENCE: APPROVED`.
   - **Whenever anything is ambiguous or disputed among specialists:** `architect-orchestrator` pauses and asks you directly (in the same language you write in, or in English) with clear options and **the Manager's explicit recommendation**.
   - Once approved, `architect-orchestrator` writes the exhaustive phased plan in `.orchestrator/plans/<name>.md` and directs **`worker-executor` ("The Worker")** phase by phase.
3. **3-Tier Model Optimization (`Pro` / `Flash` / `Flash Lite`):**
   - Each agent file in `.opencode/agents/*.md` includes a `# Recommended Model Tier:` header comment so you can either inherit the active UI model (default) or uncomment `# model:` to pin `Pro`, `Flash`, or `Flash Lite` models per agent.
