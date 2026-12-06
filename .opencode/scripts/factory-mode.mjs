#!/usr/bin/env node
/**
 * OpenCode Autonomous Software Factory — Manual 2/3-Tier Model Manager, Stealth Git Excluder & Doctor
 * Commands:
 *   - sync         (Resolves .opencode/profiles.json -> opencode.json & .opencode/agents/*.md)
 *   - apply        (Updates tiers [--strong, --medium, --fast <p/m|none>, --two-tier] then syncs; alias: cloud)
 *   - set          (Sets a single agent's model or tier ref: set <agent-id> <provider/model|@strong|@medium|@fast>)
 *   - status       (Reports tierMode, per-agent configured/resolved/actual/inSync, and .git/info/exclude state)
 *   - git-hide     (Writes local exclusions into .git/info/exclude [--runtime-only | --keep-docs])
 *   - git-unhide   (Removes only the managed block from .git/info/exclude)
 *   - doctor       (Zero-token structural, model-sync, permission-parity & Git health check)
 *
 * Zero external dependencies. Project-local only.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const EXCLUDE_BEGIN = "# BEGIN OPENCODE-FACTORY-LOCAL-EXCLUDE";
const EXCLUDE_END = "# END OPENCODE-FACTORY-LOCAL-EXCLUDE";

const RUNTIME_EXCLUDE_ENTRIES = [
  "/.orchestrator/",
  "/.worktrees/",
  "/artifacts/qa-reports/",
  "/artifacts/secops-reports/",
];

const CORE_FACTORY_EXCLUDE_ENTRIES = [
  "/.opencode/",
  "/opencode.json",
  "/AGENTS.md",
];

const GENERATED_DOC_EXCLUDE_ENTRIES = [
  "/ARCHITECTURE_LOCK.md",
  "/STACK_AND_PATTERNS_MATRIX.md",
  "/DATA_TOPOLOGY.md",
  "/DESIGN.md",
  "/PRODUCT.md",
  "/SECURITY_EVIDENCE_MATRIX.md",
  "/docs/handover.md",
  "/docs/adr/",
];

const BUILTIN_AGENT_IDS = ["build", "plan", "general", "explore"];
const FACTORY_AGENT_IDS = [
  "architect-orchestrator",
  "war-room-council",
  "core-backend-fintech",
  "secops-auditor",
  "worker-executor",
  "polyglot-data-architect",
  "cross-platform-ui",
  "devops-k8s-cloudflare-sre",
  "qa-test-assurance",
  "mcp-seo-geo-agent",
];

const READ_ONLY_PLANNERS = [
  "polyglot-data-architect",
  "core-backend-fintech",
  "cross-platform-ui",
  "mcp-seo-geo-agent",
  "devops-k8s-cloudflare-sre",
];

const EXPECTED_COMMANDS = [
  "adopt.md",
  "audit.md",
  "feature.md",
  "fix.md",
  "migrate.md",
  "new-project.md",
  "refactor.md",
  "release.md",
  "resume.md",
  "ui-polish.md",
  "war-room.md",
];

const EXPECTED_SKILLS = [
  "clean-hexagonal-enforcer",
  "deep-security-hunting",
  "docker-k8s-cicd-blueprint",
  "polyglot-db-selector",
  "stack-pattern-negotiator",
  "ui-craft-and-anti-slop",
  "ui-sdk-primitives-and-agent",
  "war-room-debate",
];

const UNICODE_TAG_RE = /[\u{E0000}-\u{E007F}]/u;
const TROJAN_BIDI_OVERRIDE_RE = /[\u202A-\u202E\u2066-\u2069]/;

function collectTextFilesUnder(dirAbs, maxBytes = 1024 * 1024) {
  const out = [];
  if (!existsSync(dirAbs)) return out;
  function walk(cur) {
    let entries;
    try {
      entries = readdirSync(cur, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = join(cur, e.name);
      if (e.isDirectory()) {
        walk(full);
      } else if (e.isFile()) {
        try {
          const buf = readFileSync(full);
          if (buf.length <= maxBytes && !buf.includes(0)) {
            out.push({ path: full, content: buf.toString("utf8") });
          }
        } catch { /* skip unreadable file */ }
      }
    }
  }
  walk(dirAbs);
  return out;
}

function failClosed(reason, details = {}) {
  console.log(JSON.stringify({ status: "ERROR", reason, ...details }, null, 2));
  process.exit(1);
}

function readJson(filePath) {
  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch (err) {
    failClosed("JSON_READ_ERROR", {
      file: filePath,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

function tryReadJson(filePath) {
  try {
    return { ok: true, data: JSON.parse(readFileSync(filePath, "utf8")) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function resolveGitExcludePath(cwd) {
  try {
    const raw = execFileSync("git", ["rev-parse", "--git-path", "info/exclude"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    return raw ? resolve(cwd, raw) : null;
  } catch {
    return null;
  }
}

function findAlreadyTracked(cwd, entries) {
  const paths = entries.map((e) => e.replace(/^\/+/, "").replace(/\/+$/, "")).filter(Boolean);
  if (paths.length === 0) return [];
  try {
    const out = execFileSync("git", ["ls-files", "--", ...paths], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function extractManagedBlock(content) {
  const startIdx = content.indexOf(EXCLUDE_BEGIN);
  if (startIdx === -1) return null;
  const endIdx = content.indexOf(EXCLUDE_END, startIdx);
  if (endIdx === -1) return null;
  return {
    startIdx,
    endIdx: endIdx + EXCLUDE_END.length,
    block: content.slice(startIdx, endIdx + EXCLUDE_END.length),
  };
}

function inspectGitExclude(cwd) {
  const excludePath = resolveGitExcludePath(cwd);
  if (!excludePath) {
    return { isGitRepo: false, installed: false, mode: "none", excludePath: null };
  }
  if (!existsSync(excludePath)) {
    return { isGitRepo: true, installed: false, mode: "none", excludePath };
  }
  const content = readFileSync(excludePath, "utf8");
  const found = extractManagedBlock(content);
  if (!found) {
    return { isGitRepo: true, installed: false, mode: "none", excludePath };
  }
  let mode = "none";
  if (found.block.includes("/ARCHITECTURE_LOCK.md")) {
    mode = "full";
  } else if (found.block.includes("/.opencode/")) {
    mode = "minimal";
  } else if (found.block.includes("/.orchestrator/")) {
    mode = "runtime-only";
  }
  return { isGitRepo: true, installed: true, mode, excludePath };
}

function applyGitHide(cwd, { keepDocs = false, runtimeOnly = false } = {}) {
  const excludePath = resolveGitExcludePath(cwd);
  if (!excludePath) {
    return { applied: false, reason: "NOT_A_GIT_REPOSITORY" };
  }

  let activeEntries;
  let mode;
  if (runtimeOnly) {
    activeEntries = [...RUNTIME_EXCLUDE_ENTRIES];
    mode = "runtime-only";
  } else if (keepDocs) {
    activeEntries = [...CORE_FACTORY_EXCLUDE_ENTRIES, ...RUNTIME_EXCLUDE_ENTRIES];
    mode = "minimal";
  } else {
    activeEntries = [
      ...CORE_FACTORY_EXCLUDE_ENTRIES,
      ...RUNTIME_EXCLUDE_ENTRIES,
      ...GENERATED_DOC_EXCLUDE_ENTRIES,
    ];
    mode = "full";
  }

  const existing = existsSync(excludePath) ? readFileSync(excludePath, "utf8") : "";
  const eol = existing.includes("\r\n") ? "\r\n" : "\n";

  const blockLines = [
    EXCLUDE_BEGIN,
    "# Managed locally by .opencode/scripts/factory-mode.mjs (never committed to team Git)",
    ...activeEntries,
    EXCLUDE_END,
  ];
  const blockText = blockLines.join(eol);

  const found = extractManagedBlock(existing);
  let nextContent;
  if (found) {
    nextContent = `${existing.slice(0, found.startIdx)}${blockText}${existing.slice(found.endIdx)}`;
    if (!nextContent.endsWith(eol)) {
      nextContent += eol;
    }
  } else {
    const trimmed = existing.replace(/[\r\n]+$/, "");
    nextContent = trimmed.length > 0 ? `${trimmed}${eol}${eol}${blockText}${eol}` : `${blockText}${eol}`;
  }

  mkdirSync(dirname(excludePath), { recursive: true });
  writeFileSync(excludePath, nextContent, "utf8");

  const alreadyTracked = findAlreadyTracked(cwd, activeEntries);
  return {
    applied: true,
    mode,
    excludePath,
    entriesCount: activeEntries.length,
    alreadyTracked,
  };
}

function applyGitUnhide(cwd) {
  const excludePath = resolveGitExcludePath(cwd);
  if (!excludePath) {
    failClosed("NOT_A_GIT_REPOSITORY", { cwd });
  }
  if (!existsSync(excludePath)) {
    return { status: "OK", removed: false, excludePath };
  }
  const existing = readFileSync(excludePath, "utf8");
  const found = extractManagedBlock(existing);
  if (!found) {
    return { status: "OK", removed: false, excludePath };
  }

  const eol = existing.includes("\r\n") ? "\r\n" : "\n";
  const before = existing.slice(0, found.startIdx).replace(/[\r\n]+$/, "");
  const after = existing.slice(found.endIdx).replace(/^[\r\n]+/, "");

  let nextContent = "";
  if (before && after) {
    nextContent = `${before}${eol}${eol}${after}`;
  } else if (before) {
    nextContent = `${before}${eol}`;
  } else if (after) {
    nextContent = after;
  }

  if (nextContent.length > 0 && !nextContent.endsWith(eol)) {
    nextContent += eol;
  }
  writeFileSync(excludePath, nextContent, "utf8");
  return { status: "OK", removed: true, excludePath };
}

function parseFrontmatterField(mdContent, field) {
  const match = mdContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const line = match[1].match(new RegExp(`^${field}:\\s*(.+)$`, "m"));
  return line ? line[1].trim() : null;
}

function parseFrontmatterModel(mdContent) {
  return parseFrontmatterField(mdContent, "model");
}

function updateFrontmatterModel(mdContent, newModel) {
  const eol = mdContent.includes("\r\n") ? "\r\n" : "\n";
  const fmMatch = mdContent.match(/^(---\r?\n)([\s\S]*?)(\r?\n---)/);
  if (!fmMatch) {
    failClosed("INVALID_AGENT_FRONTMATTER", { reason: "Missing YAML frontmatter delimiters" });
  }
  const prefix = fmMatch[1];
  const body = fmMatch[2];
  const suffix = fmMatch[3];
  const rest = mdContent.slice(fmMatch[0].length);

  let updatedBody;
  if (/^model:\s*.+$/m.test(body)) {
    updatedBody = body.replace(/^model:\s*.+$/m, `model: ${newModel}`);
  } else if (/^mode:\s*.+$/m.test(body)) {
    updatedBody = body.replace(/^(mode:\s*.+)$/m, `$1${eol}model: ${newModel}`);
  } else {
    updatedBody = `${body}${eol}model: ${newModel}`;
  }

  return `${prefix}${updatedBody}${suffix}${rest}`;
}

function stripLocalProviders(opencodeConfig) {
  const next = { ...opencodeConfig };
  if (next.provider && typeof next.provider === "object") {
    const cleaned = { ...next.provider };
    delete cleaned.ollama;
    if (Object.keys(cleaned).length === 0) {
      delete next.provider;
    } else {
      next.provider = cleaned;
    }
  }
  return next;
}

function normalizeTiers(profilesData) {
  const rawTiers = profilesData?.tiers || {};
  const strong = String(rawTiers.strong || rawTiers.pro || "").trim();
  const medium = String(rawTiers.medium || rawTiers.cloudFlash || rawTiers.flash || "").trim();
  const fast = String(rawTiers.fast || "").trim();
  return { strong, medium, fast };
}

function getTierMode(tiers) {
  return tiers.fast && tiers.fast !== tiers.medium ? "3-tier" : "2-tier";
}

function inferModelFamily(modelId) {
  const s = String(modelId || "").toLowerCase();
  if (/(?:^|[\/_-])claude(?:[\/_-]|$)/.test(s)) return "anthropic-claude";
  if (/(?:^|[\/_-])(?:gpt|o1|o3|o4|codex)(?:[\/_.-]|$)/.test(s)) return "openai-gpt";
  if (/(?:^|[\/_-])gemini(?:[\/_.-]|$)/.test(s)) return "google-gemini";
  if (/(?:^|[\/_-])mimo(?:[\/_.-]|$)/.test(s)) return "xiaomi-mimo";
  if (/(?:^|[\/_-])deepseek(?:[\/_.-]|$)/.test(s)) return "deepseek";
  if (/(?:^|[\/_-])qwen(?:[\/_.-]|$)/.test(s)) return "alibaba-qwen";
  if (/(?:^|[\/_-])llama(?:[\/_.-]|$)/.test(s)) return "meta-llama";
  if (/(?:^|[\/_-])(?:mistral|codestral)(?:[\/_.-]|$)/.test(s)) return "mistral";
  if (/(?:^|[\/_-])glm(?:[\/_.-]|$)/.test(s)) return "zhipu-glm";
  if (/(?:^|[\/_-])(?:kimi|moonshot)(?:[\/_.-]|$)/.test(s)) return "moonshot-kimi";
  const slashIdx = s.indexOf("/");
  return slashIdx > 0 ? s.slice(0, slashIdx) : s;
}

function resolveAgentSpec(spec, tiers, agentId) {
  const trimmed = String(spec || "").trim();
  if (!trimmed) {
    failClosed("EMPTY_AGENT_MODEL_SPEC", { agentId });
  }
  let resolved;
  if (trimmed === "@strong") {
    resolved = tiers.strong;
  } else if (trimmed === "@medium") {
    resolved = tiers.medium;
  } else if (trimmed === "@fast") {
    resolved = tiers.fast || tiers.medium;
  } else {
    resolved = trimmed;
  }
  if (!resolved) {
    failClosed("EMPTY_RESOLVED_MODEL", { agentId, configured: trimmed, tiers });
  }
  return resolved;
}

function extractAgentSpecs(profilesData) {
  if (profilesData?.agents?.builtin || profilesData?.agents?.factory) {
    return {
      builtinSpecs: profilesData.agents.builtin || {},
      factorySpecs: profilesData.agents.factory || {},
    };
  }
  if (profilesData?.profiles?.cloud) {
    return {
      builtinSpecs: profilesData.profiles.cloud.builtinAgents || {},
      factorySpecs: profilesData.profiles.cloud.factoryAgents || {},
    };
  }
  failClosed("INVALID_PROFILES_SCHEMA", {
    expected: "schemaVersion 2.0 with tiers and agents.{builtin,factory}",
  });
}

function resolveAllModels(profilesData) {
  const tiers = normalizeTiers(profilesData);
  if (!tiers.strong || !tiers.medium) {
    failClosed("MISSING_REQUIRED_TIERS", {
      tiers,
      hint: "Both tiers.strong and tiers.medium must be non-empty provider/model strings.",
    });
  }
  const { builtinSpecs, factorySpecs } = extractAgentSpecs(profilesData);
  const builtin = {};
  for (const id of BUILTIN_AGENT_IDS) {
    const configured = builtinSpecs[id];
    builtin[id] = {
      configured,
      resolved: resolveAgentSpec(configured, tiers, id),
    };
  }
  const factory = {};
  for (const id of FACTORY_AGENT_IDS) {
    const configured = factorySpecs[id];
    factory[id] = {
      configured,
      resolved: resolveAgentSpec(configured, tiers, id),
    };
  }
  return { tiers, tierMode: getTierMode(tiers), builtin, factory };
}

function runSync(cwd, reason, opts = {}) {
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  const opencodePath = join(cwd, "opencode.json");
  if (!existsSync(profilesPath)) failClosed("MISSING_PROFILES_JSON", { path: profilesPath });
  if (!existsSync(opencodePath)) failClosed("MISSING_OPENCODE_JSON", { path: opencodePath });

  const profilesData = readJson(profilesPath);
  const { tiers, tierMode, builtin, factory } = resolveAllModels(profilesData);

  // 1. Update opencode.json built-in agent models and strip any local providers
  let opencodeCfg = stripLocalProviders(readJson(opencodePath));
  opencodeCfg.agents = opencodeCfg.agents || {};
  const builtinModels = {};
  for (const id of BUILTIN_AGENT_IDS) {
    const model = builtin[id].resolved;
    builtinModels[id] = model;
    if (!opencodeCfg.agents[id]) {
      opencodeCfg.agents[id] = { mode: id === "build" || id === "plan" ? "primary" : "subagent" };
    }
    opencodeCfg.agents[id] = {
      ...opencodeCfg.agents[id],
      model,
    };
  }
  writeFileSync(opencodePath, `${JSON.stringify(opencodeCfg, null, 2)}\n`, "utf8");

  // 2. Update .opencode/agents/*.md frontmatter models
  const factoryModels = {};
  const updatedAgentFiles = [];
  for (const id of FACTORY_AGENT_IDS) {
    const model = factory[id].resolved;
    factoryModels[id] = model;
    const agentPath = join(cwd, ".opencode", "agents", `${id}.md`);
    if (!existsSync(agentPath)) {
      failClosed("MISSING_AGENT_FILE", { agentId: id, path: agentPath });
    }
    const raw = readFileSync(agentPath, "utf8");
    const current = parseFrontmatterModel(raw);
    if (current !== model) {
      const next = updateFrontmatterModel(raw, model);
      writeFileSync(agentPath, next, "utf8");
      updatedAgentFiles.push(id);
    }
  }

  // 3. Persist .orchestrator/state/mode-state.json
  const stateDir = join(cwd, ".orchestrator", "state");
  mkdirSync(stateDir, { recursive: true });
  const modeState = {
    schemaVersion: "2.0",
    tierMode,
    tiers,
    semanticMode: "lexical",
    reason,
    updatedAt: new Date().toISOString(),
    builtinAgents: builtinModels,
    factoryAgents: factoryModels,
  };
  writeFileSync(join(stateDir, "mode-state.json"), `${JSON.stringify(modeState, null, 2)}\n`, "utf8");

  let gitLocalExclude = null;
  if (opts.hideGit) {
    gitLocalExclude = applyGitHide(cwd, {
      keepDocs: Boolean(opts.keepDocs),
      runtimeOnly: Boolean(opts.runtimeOnly),
    });
    if (!gitLocalExclude.applied) {
      failClosed(gitLocalExclude.reason || "NOT_A_GIT_REPOSITORY", { cwd });
    }
  }

  console.log(
    JSON.stringify(
      {
        status: "OK",
        tierMode,
        tiers,
        reason,
        builtinAgents: builtinModels,
        factoryAgentsCount: FACTORY_AGENT_IDS.length,
        updatedAgentFiles,
        ...(gitLocalExclude ? { gitLocalExclude } : {}),
      },
      null,
      2
    )
  );
}

function cmdApply(cwd, overrides, opts) {
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  if (!existsSync(profilesPath)) failClosed("MISSING_PROFILES_JSON", { path: profilesPath });

  const profilesData = readJson(profilesPath);
  const currentTiers = normalizeTiers(profilesData);
  const nextTiers = {
    strong: overrides.strong !== undefined ? overrides.strong : currentTiers.strong,
    medium: overrides.medium !== undefined ? overrides.medium : currentTiers.medium,
    fast: overrides.twoTier
      ? ""
      : overrides.fast !== undefined
        ? overrides.fast === "none" || overrides.fast === "null"
          ? ""
          : overrides.fast
        : currentTiers.fast,
  };

  if (!nextTiers.strong || !nextTiers.medium) {
    failClosed("MISSING_REQUIRED_TIERS", {
      tiers: nextTiers,
      hint: "Provide valid --strong and --medium provider/model values.",
    });
  }

  const { builtinSpecs, factorySpecs } = extractAgentSpecs(profilesData);
  const updatedProfiles = {
    schemaVersion: "2.0",
    tiers: nextTiers,
    agents: {
      builtin: builtinSpecs,
      factory: factorySpecs,
    },
  };
  writeFileSync(profilesPath, `${JSON.stringify(updatedProfiles, null, 2)}\n`, "utf8");
  runSync(cwd, "TIERS_APPLIED_AND_SYNCED", opts);
}

function cmdSet(cwd, agentId, modelOrTier, opts) {
  if (!agentId || !modelOrTier) {
    failClosed("INVALID_SET_ARGS", {
      usage: "node .opencode/scripts/factory-mode.mjs set <agent-id> <provider/model|@strong|@medium|@fast> [--dir <path>]",
    });
  }

  const profilesPath = join(cwd, ".opencode", "profiles.json");
  if (!existsSync(profilesPath)) failClosed("MISSING_PROFILES_JSON", { path: profilesPath });

  const profilesData = readJson(profilesPath);
  const tiers = normalizeTiers(profilesData);
  const { builtinSpecs, factorySpecs } = extractAgentSpecs(profilesData);

  const value = String(modelOrTier).trim();
  // Validate resolution before saving
  resolveAgentSpec(value, tiers, agentId);

  if (BUILTIN_AGENT_IDS.includes(agentId)) {
    builtinSpecs[agentId] = value;
  } else if (FACTORY_AGENT_IDS.includes(agentId)) {
    factorySpecs[agentId] = value;
  } else {
    failClosed("UNKNOWN_AGENT_ID", {
      agentId,
      builtinAgents: BUILTIN_AGENT_IDS,
      factoryAgents: FACTORY_AGENT_IDS,
    });
  }

  const updatedProfiles = {
    schemaVersion: "2.0",
    tiers,
    agents: {
      builtin: builtinSpecs,
      factory: factorySpecs,
    },
  };
  writeFileSync(profilesPath, `${JSON.stringify(updatedProfiles, null, 2)}\n`, "utf8");
  runSync(cwd, `AGENT_${agentId}_SET_AND_SYNCED`, opts);
}

function cmdStatus(cwd) {
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  const opencodePath = join(cwd, "opencode.json");
  if (!existsSync(profilesPath)) failClosed("MISSING_PROFILES_JSON", { path: profilesPath });
  if (!existsSync(opencodePath)) failClosed("MISSING_OPENCODE_JSON", { path: opencodePath });

  const profilesData = readJson(profilesPath);
  const opencodeCfg = readJson(opencodePath);
  const { tiers, tierMode, builtin, factory } = resolveAllModels(profilesData);

  let allInSync = true;
  const builtinAgents = {};
  for (const id of BUILTIN_AGENT_IDS) {
    const actual = opencodeCfg.agents?.[id]?.model || null;
    const inSync = actual === builtin[id].resolved;
    if (!inSync) allInSync = false;
    builtinAgents[id] = {
      configured: builtin[id].configured,
      resolved: builtin[id].resolved,
      actual,
      inSync,
    };
  }

  const factoryAgents = {};
  for (const id of FACTORY_AGENT_IDS) {
    const p = join(cwd, ".opencode", "agents", `${id}.md`);
    const actual = existsSync(p) ? parseFrontmatterModel(readFileSync(p, "utf8")) : null;
    const inSync = actual === factory[id].resolved;
    if (!inSync) allInSync = false;
    factoryAgents[id] = {
      configured: factory[id].configured,
      resolved: factory[id].resolved,
      actual,
      inSync,
    };
  }

  const statePath = join(cwd, ".orchestrator", "state", "mode-state.json");
  const savedState = existsSync(statePath) ? readJson(statePath) : null;
  const gitLocalExclude = inspectGitExclude(cwd);

  console.log(
    JSON.stringify(
      {
        status: "OK",
        tierMode,
        tiers,
        allInSync,
        savedUpdatedAt: savedState?.updatedAt || null,
        semanticMode: "lexical",
        gitLocalExclude,
        builtinAgents,
        factoryAgents,
      },
      null,
      2
    )
  );
}

function cmdDoctor(cwd) {
  const issues = [];
  const warnings = [];
  let checksPassed = 0;

  const check = (cond, msg) => {
    if (cond) {
      checksPassed++;
    } else {
      issues.push(msg);
    }
  };

  const opencodePath = join(cwd, "opencode.json");
  const agentsMdPath = join(cwd, "AGENTS.md");
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  const gatePath = join(cwd, ".opencode", "scripts", "factory-gate.mjs");

  check(existsSync(opencodePath), "Missing opencode.json at project root.");
  check(existsSync(agentsMdPath), "Missing AGENTS.md at project root.");
  check(existsSync(profilesPath), "Missing .opencode/profiles.json.");
  check(existsSync(gatePath), "Missing .opencode/scripts/factory-gate.mjs.");

  const ocRes = existsSync(opencodePath) ? tryReadJson(opencodePath) : { ok: false, error: "missing" };
  const prRes = existsSync(profilesPath) ? tryReadJson(profilesPath) : { ok: false, error: "missing" };
  check(ocRes.ok, `Invalid JSON in opencode.json: ${ocRes.error || ""}`);
  check(prRes.ok, `Invalid JSON in .opencode/profiles.json: ${prRes.error || ""}`);

  if (ocRes.ok) {
    const oc = ocRes.data;
    check(oc.default_agent === "architect-orchestrator", `opencode.json default_agent must be "architect-orchestrator", got "${oc.default_agent}".`);
    check(Array.isArray(oc.instructions) && oc.instructions.length === 0, "opencode.json instructions must be [] to avoid static token tax.");
    check(!oc.provider?.ollama, "opencode.json must not configure local ollama provider.");

    const perms = Array.isArray(oc.permissions) ? oc.permissions : [];
    const policies = Array.isArray(oc.policies) ? oc.policies : [];
    check(
      perms.some((r) => r.action === "subagent" && r.resource === "worker-executor" && r.effect === "deny"),
      "opencode.json global permissions missing worker-executor subagent deny."
    );
    check(
      policies.some((r) => r.action === "tool.use" && r.resource === "read:*.env" && r.effect === "deny"),
      "opencode.json policies missing read:*.env deny."
    );
    check(
      policies.some((r) => r.action === "tool.use" && r.resource === "edit:.opencode/*" && r.effect === "deny"),
      "opencode.json policies missing edit:.opencode/* deny."
    );
    check(
      policies.some((r) => r.action === "tool.use" && r.resource === "shell:git reset --hard*" && r.effect === "deny"),
      "opencode.json policies missing shell:git reset --hard* deny."
    );
    check(
      policies.some((r) => r.action === "tool.use" && r.resource === "edit:.git/*" && r.effect === "deny"),
      "opencode.json policies missing edit:.git/* deny."
    );
    check(
      policies.some((r) => r.action === "tool.use" && r.resource === "shell:curl *|*sh*" && r.effect === "deny"),
      "opencode.json policies missing remote pipe-to-shell (curl *|*sh*) deny."
    );
    check(
      policies.some((r) => r.action === "tool.use" && r.resource === "shell:Remove-Item *.git*" && r.effect === "deny"),
      "opencode.json policies missing PowerShell destructive .git removal (shell:Remove-Item *.git*) deny."
    );
    check(
      policies.some((r) => r.action === "tool.use" && r.resource === "shell:Get-Content .env" && r.effect === "deny") &&
        policies.some((r) => r.action === "tool.use" && r.resource === "shell:cat .env" && r.effect === "deny"),
      "opencode.json policies missing direct shell .env read guards (shell:cat .env / shell:Get-Content .env)."
    );
  }

  let resolvedModels = null;
  if (prRes.ok) {
    try {
      const tiers = normalizeTiers(prRes.data);
      check(Boolean(tiers.strong) && Boolean(tiers.medium), "profiles.json tiers.strong and tiers.medium must both be set.");
      const { builtinSpecs, factorySpecs } = extractAgentSpecs(prRes.data);
      const builtin = {};
      for (const id of BUILTIN_AGENT_IDS) {
        const spec = builtinSpecs[id];
        if (!spec) issues.push(`profiles.json missing builtin agent "${id}".`);
        else builtin[id] = spec === "@strong" ? tiers.strong : spec === "@medium" ? tiers.medium : spec === "@fast" ? (tiers.fast || tiers.medium) : spec;
      }
      const factory = {};
      for (const id of FACTORY_AGENT_IDS) {
        const spec = factorySpecs[id];
        if (!spec) issues.push(`profiles.json missing factory agent "${id}".`);
        else factory[id] = spec === "@strong" ? tiers.strong : spec === "@medium" ? tiers.medium : spec === "@fast" ? (tiers.fast || tiers.medium) : spec;
      }
      resolvedModels = { tiers, tierMode: getTierMode(tiers), builtin, factory };
      const coderFam = inferModelFamily(factory["worker-executor"]);
      const qaFam = inferModelFamily(factory["qa-test-assurance"]);
      const secopsFam = inferModelFamily(factory["secops-auditor"]);
      if (coderFam && coderFam === qaFam && coderFam === secopsFam) {
        warnings.push(
          `Model monoculture advisory: worker-executor, qa-test-assurance, and secops-auditor all use the "${coderFam}" family. When multiple providers are available, assigning a distinct family to secops-auditor or worker-executor reduces shared blind spots.`
        );
      }
    } catch (err) {
      issues.push(`profiles.json validation failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (ocRes.ok && resolvedModels) {
    for (const id of BUILTIN_AGENT_IDS) {
      const actual = ocRes.data.agents?.[id]?.model;
      const expected = resolvedModels.builtin[id];
      check(actual === expected, `Model drift for builtin "${id}": opencode.json has "${actual}", profiles.json resolves "${expected}". Run factory-mode.mjs sync.`);
    }
  }

  for (const id of FACTORY_AGENT_IDS) {
    const agentPath = join(cwd, ".opencode", "agents", `${id}.md`);
    if (!existsSync(agentPath)) {
      issues.push(`Missing agent file: .opencode/agents/${id}.md`);
      continue;
    }
    checksPassed++;
    const content = readFileSync(agentPath, "utf8");
    const actualModel = parseFrontmatterModel(content);
    if (resolvedModels?.factory[id]) {
      check(
        actualModel === resolvedModels.factory[id],
        `Model drift for "${id}": frontmatter has "${actualModel}", profiles.json resolves "${resolvedModels.factory[id]}". Run factory-mode.mjs sync.`
      );
    }

    if (id === "worker-executor") {
      check(
        /resource:\s*"lighthouserc\.\*"/.test(content) && /resource:\s*"\.lighthouserc\.\*"/.test(content),
        "worker-executor.md missing edit deny for lighthouserc.* / .lighthouserc.*."
      );
      check(
        /action:\s*subagent[\s\S]*?effect:\s*deny/.test(content),
        "worker-executor.md missing subagent deny."
      );
    }

    if (READ_ONLY_PLANNERS.includes(id)) {
      const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const fm = fmMatch ? fmMatch[1] : "";
      const hasWildcardShellAllow = /-\s*action:\s*shell\r?\n\s*resource:\s*"\*"\r?\n\s*effect:\s*allow/.test(fm);
      check(!hasWildcardShellAllow, `Read-only planner "${id}" must NOT have unrestricted shell "*" allow.`);
    }
  }

  for (const cmdFile of EXPECTED_COMMANDS) {
    const cmdPath = join(cwd, ".opencode", "commands", cmdFile);
    if (!existsSync(cmdPath)) {
      issues.push(`Missing command file: .opencode/commands/${cmdFile}`);
      continue;
    }
    const content = readFileSync(cmdPath, "utf8");
    const cmdAgent = parseFrontmatterField(content, "agent");
    check(
      cmdAgent === "architect-orchestrator" || cmdAgent === "war-room-council",
      `Command "${cmdFile}" has unexpected agent "${cmdAgent}".`
    );
  }

  for (const skillId of EXPECTED_SKILLS) {
    const skillPath = join(cwd, ".opencode", "skills", skillId, "SKILL.md");
    if (!existsSync(skillPath)) {
      issues.push(`Missing skill file: .opencode/skills/${skillId}/SKILL.md`);
      continue;
    }
    const content = readFileSync(skillPath, "utf8");
    const skillName = parseFrontmatterField(content, "name");
    const skillDesc = parseFrontmatterField(content, "description");
    check(
      skillName === skillId && Boolean(skillDesc),
      `Skill "${skillId}" SKILL.md has invalid or mismatched frontmatter name/description.`
    );
  }

  // Rules File Backdoor / Trojan Unicode scan across factory governance & brownfield agent-rule files
  const unicodeTargets = [
    ...(existsSync(agentsMdPath) ? [{ path: agentsMdPath, content: readFileSync(agentsMdPath, "utf8") }] : []),
    ...(existsSync(opencodePath) ? [{ path: opencodePath, content: readFileSync(opencodePath, "utf8") }] : []),
    ...collectTextFilesUnder(join(cwd, ".opencode")),
  ];
  for (const extraRuleRel of [
    ".cursorrules",
    "CLAUDE.md",
    ".windsurfrules",
    ".clinerules",
    ".github/copilot-instructions.md",
  ]) {
    const p = join(cwd, extraRuleRel);
    if (existsSync(p)) {
      try {
        unicodeTargets.push({ path: p, content: readFileSync(p, "utf8") });
      } catch { /* skip unreadable rule file */ }
    }
  }

  let unicodeClean = true;
  for (const item of unicodeTargets) {
    const rel = item.path.slice(cwd.length).replace(/^[\\/]+/, "").replace(/\\/g, "/");
    if (UNICODE_TAG_RE.test(item.content)) {
      unicodeClean = false;
      issues.push(`Rules File Backdoor alert: Hidden Unicode Tag characters (U+E0000..U+E007F) found in "${rel}".`);
    }
    // Skip factory-gate.mjs / factory-mode.mjs regex source lines themselves (they use \u escapes, not literal bidi chars)
    if (TROJAN_BIDI_OVERRIDE_RE.test(item.content)) {
      unicodeClean = false;
      issues.push(`Trojan Source alert: Bidirectional override characters (U+202A..U+202E / U+2066..U+2069) found in "${rel}".`);
    }
  }
  if (unicodeClean) checksPassed++;

  // Git diagnostics (informational + non-fatal warning on unborn HEAD)
  let isGitRepo = false;
  let hasCommits = false;
  try {
    const inside = execFileSync("git", ["rev-parse", "--is-inside-work-tree"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    isGitRepo = inside === "true";
  } catch {
    isGitRepo = false;
  }

  if (!isGitRepo) {
    warnings.push("Directory is not a Git repository yet. Run `git init` before running factory-gate.mjs.");
  } else {
    try {
      execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
        cwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      hasCommits = true;
    } catch {
      hasCommits = false;
      warnings.push("Git repository has no commits yet (UNBORN_HEAD). factory-gate.mjs supports UNBORN_HEAD, or create an initial commit.");
    }
  }

  const gitLocalExclude = inspectGitExclude(cwd);
  const status = issues.length === 0 ? "OK" : "ERROR";

  console.log(
    JSON.stringify(
      {
        status,
        tierMode: resolvedModels?.tierMode || null,
        checksPassed,
        issues,
        warnings,
        git: {
          isGitRepo,
          hasCommits,
          gitLocalExclude,
        },
      },
      null,
      2
    )
  );
  if (status !== "OK") {
    process.exit(1);
  }
}

function main() {
  const args = process.argv.slice(2);
  const sub = args[0] || "status";
  let cwd = process.cwd();
  const overrides = {};
  const opts = { hideGit: false, keepDocs: false, runtimeOnly: false };
  const positional = [];

  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === "--dir" && args[i + 1]) {
      cwd = resolve(args[++i]);
    } else if (a === "--strong" && args[i + 1]) {
      overrides.strong = args[++i];
    } else if (a === "--medium" && args[i + 1]) {
      overrides.medium = args[++i];
    } else if (a === "--fast" && args[i + 1] !== undefined) {
      overrides.fast = args[++i];
    } else if (a === "--two-tier") {
      overrides.twoTier = true;
    } else if (a === "--pro" && args[i + 1]) {
      overrides.strong = args[++i];
    } else if (a === "--flash" && args[i + 1]) {
      overrides.medium = args[++i];
    } else if (a === "--hide-git") {
      opts.hideGit = true;
    } else if (a === "--keep-docs") {
      opts.keepDocs = true;
    } else if (a === "--runtime-only") {
      opts.runtimeOnly = true;
    } else {
      positional.push(a);
    }
  }

  if (sub === "status") {
    cmdStatus(cwd);
  } else if (sub === "sync") {
    runSync(cwd, "PROFILES_SYNCED", opts);
  } else if (sub === "apply" || sub === "cloud") {
    cmdApply(cwd, overrides, opts);
  } else if (sub === "set") {
    cmdSet(cwd, positional[0], positional[1], opts);
  } else if (sub === "git-hide") {
    const res = applyGitHide(cwd, {
      keepDocs: opts.keepDocs,
      runtimeOnly: opts.runtimeOnly,
    });
    if (!res.applied) {
      failClosed(res.reason || "NOT_A_GIT_REPOSITORY", { cwd });
    }
    console.log(JSON.stringify({ status: "OK", ...res }, null, 2));
  } else if (sub === "git-unhide") {
    const res = applyGitUnhide(cwd);
    console.log(JSON.stringify(res, null, 2));
  } else if (sub === "doctor") {
    cmdDoctor(cwd);
  } else {
    failClosed("UNKNOWN_SUBCOMMAND", {
      subcommand: sub,
      usage: [
        "node .opencode/scripts/factory-mode.mjs sync [--hide-git [--runtime-only|--keep-docs]] [--dir <path>]",
        "node .opencode/scripts/factory-mode.mjs apply [--strong <p/m>] [--medium <p/m>] [--fast <p/m|none>|--two-tier] [--hide-git] [--dir <path>]",
        "node .opencode/scripts/factory-mode.mjs set <agent-id> <provider/model|@strong|@medium|@fast> [--dir <path>]",
        "node .opencode/scripts/factory-mode.mjs status [--dir <path>]",
        "node .opencode/scripts/factory-mode.mjs git-hide [--runtime-only|--keep-docs] [--dir <path>]",
        "node .opencode/scripts/factory-mode.mjs git-unhide [--dir <path>]",
        "node .opencode/scripts/factory-mode.mjs doctor [--dir <path>]",
      ],
    });
  }
}

try {
  main();
} catch (err) {
  failClosed("UNHANDLED_ERROR", { message: err instanceof Error ? err.message : String(err) });
}
