# OpenCode Autonomous Software Factory — Quick Reference (`v3.4`)

This guide travels inside `.opencode/` so every target project has a concise operator reference without overwriting the target project's `README.md`.

## 1. Project-Local Installation (3 Items Only)
Copy ONLY these 3 items from the template into the target project root:
- `opencode.json`
- `AGENTS.md`
- `.opencode/`

Do **NOT** copy the template's `README.md` or `.gitignore` over an existing project.

## 2. Manual 2-Tier / 3-Tier Model Configuration (`factory-mode.mjs`)
All models are configured locally per project in `.opencode/profiles.json` (`tiers.strong`, `tiers.medium`, `tiers.fast`, and per-agent overrides under `agents.builtin` / `agents.factory`):

```bash
# 3-Tier setup (strong + medium + fast)
node .opencode/scripts/factory-mode.mjs apply --strong <provider/model> --medium <provider/model> --fast <provider/model>

# 2-Tier setup (strong + medium only; @fast agents inherit medium)
node .opencode/scripts/factory-mode.mjs apply --strong <provider/model> --medium <provider/model> --two-tier

# Override a single agent manually (model ID or @strong / @medium / @fast)
node .opencode/scripts/factory-mode.mjs set worker-executor <provider/model>

# Apply edits made directly to .opencode/profiles.json
node .opencode/scripts/factory-mode.mjs sync

# Verify config, model sync, permission parity, and Git state (0 tokens)
node .opencode/scripts/factory-mode.mjs status
node .opencode/scripts/factory-mode.mjs doctor
```

## 3. Local Git Stealth Modes (`.git/info/exclude`)
```bash
# Team / existing repos: hide factory files + runtime + generated docs locally
node .opencode/scripts/factory-mode.mjs git-hide

# Team repos where architectural docs (ARCHITECTURE_LOCK.md, etc.) should be committed
node .opencode/scripts/factory-mode.mjs git-hide --keep-docs

# Personal greenfield repos: hide runtime state (.orchestrator/, artifacts/, .worktrees/) only
node .opencode/scripts/factory-mode.mjs git-hide --runtime-only

# Remove factory exclusions from .git/info/exclude
node .opencode/scripts/factory-mode.mjs git-unhide
```

## 4. Deterministic Gate & Fast-QA (`factory-gate.mjs`)
```bash
node .opencode/scripts/factory-gate.mjs map
node .opencode/scripts/factory-gate.mjs impact <files-or-terms...>
node .opencode/scripts/factory-gate.mjs route <file1> [file2 ...]
node .opencode/scripts/factory-gate.mjs snapshot [--reset-diff]
node .opencode/scripts/factory-gate.mjs verify <agent-id[,agent-id2...]> [--strict-scope]
node .opencode/scripts/factory-gate.mjs scan-diff
node .opencode/scripts/factory-gate.mjs attempt --lineage <id> --signature "<sig>" [--action "<summary>"]
node .opencode/scripts/factory-gate.mjs check-deps [--pkg <eco:name@ver>] [--cve-approved <CVE-ID>]
node .opencode/scripts/factory-gate.mjs qa-run --task <id> --tier <0-4> --cmd "<concise-test-cmd>"
node .opencode/scripts/factory-gate.mjs final-check [--tier <0-4>] [--task <id>] [--allow-no-qa]
```

## 5. Slash Commands (11 Workflows)
| Command | Purpose | Lock Required? |
| :--- | :--- | :--- |
| `/new-project <vision>` | Stage 1A Stack Negotiation -> Stage 1B War-Room -> Stage 2 Build | Creates Lock |
| `/adopt` | Brownfield scan + synthesize matrices -> `LOCKED (ADOPTED)` | Creates Lock |
| `/feature <desc>` | Mode B Contract-Delta feature implementation | Yes |
| `/fix <issue>` | Mode C 4-stage TDD (`reproduce -> diagnose -> fix -> verify`) | User confirm if unlocked |
| `/ui-polish <target>` | WCAG 2.2 AA, RTL, Anti-Slop, Native Craft polish | Yes |
| `/refactor <scope>` | Behavior-preserving Hexagonal/Clean refactor | Yes |
| `/migrate <desc>` | Tier 4 Expand-Migrate-Switch-Contract (Expand first) | Yes |
| `/audit [scope]` | Full QA + SecOps + Clean Code audit | User confirm if unlocked |
| `/release <version>` | Multi-OS release check, ASO/SEO, CI `PLATFORM_REQUIRED` routing | Yes |
| `/resume [plan]` | Resume interrupted `.orchestrator/plans/<name>.md` | Follows active plan |
| `/war-room <decision>` | Invoke 5-persona adversarial council (`<= 350`-word memo) | No |

## 6. Default Agent Tiers & Ownership
- **`@strong`:** `architect-orchestrator`, `war-room-council`, `core-backend-fintech`, `secops-auditor`, `plan`
- **`@medium`:** `worker-executor`, `polyglot-data-architect`, `cross-platform-ui`, `devops-k8s-cloudflare-sre`, `qa-test-assurance`, `build`
- **`@fast`:** `mcp-seo-geo-agent`, `explore`, `general` (inherits `@medium` in 2-tier mode)
