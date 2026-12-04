#!/usr/bin/env node
/**
 * OpenCode Autonomous Software Factory — Cloud Profile Manager & Local Git Stealth Excluder
 * Commands:
 *   - cloud      (Applies 100% Cloud models across all factory and built-in agents; supports --pro / --flash)
 *   - status     (Reports current active models, saved state, and .git/info/exclude state)
 *   - git-hide   (Writes managed exclusions into .git/info/exclude so factory & generated files never enter Git)
 *   - git-unhide (Removes only the managed block from .git/info/exclude)
 *
 * Zero external dependencies. Zero local model involvement.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const EXCLUDE_BEGIN = "# BEGIN OPENCODE-FACTORY-LOCAL-EXCLUDE";
const EXCLUDE_END = "# END OPENCODE-FACTORY-LOCAL-EXCLUDE";

const CORE_EXCLUDE_ENTRIES = [
  "/.opencode/",
  "/.orchestrator/",
  "/.worktrees/",
  "/opencode.json",
  "/AGENTS.md",
  "/artifacts/qa-reports/",
  "/artifacts/secops-reports/",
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
  const mode = found.block.includes("/ARCHITECTURE_LOCK.md") ? "full" : "minimal";
  return { isGitRepo: true, installed: true, mode, excludePath };
}

function applyGitHide(cwd, { keepDocs = false } = {}) {
  const excludePath = resolveGitExcludePath(cwd);
  if (!excludePath) {
    return { applied: false, reason: "NOT_A_GIT_REPOSITORY" };
  }

  const activeEntries = keepDocs
    ? [...CORE_EXCLUDE_ENTRIES]
    : [...CORE_EXCLUDE_ENTRIES, ...GENERATED_DOC_EXCLUDE_ENTRIES];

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
    mode: keepDocs ? "minimal" : "full",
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

function parseFrontmatterModel(mdContent) {
  const match = mdContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const line = match[1].match(/^model:\s*(.+)$/m);
  return line ? line[1].trim() : null;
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

function applyOverrides(baseBuiltin, baseFactory, profilesData, overrides) {
  const defaultPro = profilesData.tiers?.pro || "xiaomi-token-plan-ams/mimo-v2.6-pro";
  const defaultCloudFlash = profilesData.tiers?.cloudFlash || "xiaomi-token-plan-ams/mimo-v2.6-flash";

  const builtinAgents = { ...baseBuiltin };
  const factoryAgents = { ...baseFactory };

  if (overrides.pro) {
    for (const [k, v] of Object.entries(builtinAgents)) {
      if (v === defaultPro) builtinAgents[k] = overrides.pro;
    }
    for (const [k, v] of Object.entries(factoryAgents)) {
      if (v === defaultPro) factoryAgents[k] = overrides.pro;
    }
  }

  if (overrides.flash) {
    for (const [k, v] of Object.entries(builtinAgents)) {
      if (v === defaultCloudFlash) builtinAgents[k] = overrides.flash;
    }
    for (const [k, v] of Object.entries(factoryAgents)) {
      if (v === defaultCloudFlash) factoryAgents[k] = overrides.flash;
    }
  }

  return { builtinAgents, factoryAgents };
}

function applyCloudProfile(cwd, reason, overrides = {}, opts = {}) {
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  const opencodePath = join(cwd, "opencode.json");
  if (!existsSync(profilesPath)) {
    failClosed("MISSING_PROFILES_JSON", { path: profilesPath });
  }
  if (!existsSync(opencodePath)) {
    failClosed("MISSING_OPENCODE_JSON", { path: opencodePath });
  }

  const profilesData = readJson(profilesPath);
  const profile = profilesData.profiles?.cloud;
  if (!profile) {
    failClosed("MISSING_CLOUD_PROFILE", { available: Object.keys(profilesData.profiles || {}) });
  }

  const { builtinAgents, factoryAgents } = applyOverrides(
    profile.builtinAgents || {},
    profile.factoryAgents || {},
    profilesData,
    overrides
  );

  // 1. Update opencode.json (built-in cloud models, ensuring zero local providers)
  let opencodeCfg = stripLocalProviders(readJson(opencodePath));
  opencodeCfg.agents = opencodeCfg.agents || {};
  for (const [id, model] of Object.entries(builtinAgents)) {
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
  const updatedAgents = [];
  for (const [agentId, model] of Object.entries(factoryAgents)) {
    const agentPath = join(cwd, ".opencode", "agents", `${agentId}.md`);
    if (!existsSync(agentPath)) {
      failClosed("MISSING_AGENT_FILE", { agentId, path: agentPath });
    }
    const raw = readFileSync(agentPath, "utf8");
    const current = parseFrontmatterModel(raw);
    if (current !== model) {
      const next = updateFrontmatterModel(raw, model);
      writeFileSync(agentPath, next, "utf8");
    }
    updatedAgents.push({ agent: agentId, model });
  }

  // 3. Persist .orchestrator/state/mode-state.json
  const stateDir = join(cwd, ".orchestrator", "state");
  mkdirSync(stateDir, { recursive: true });
  const modeState = {
    schemaVersion: "1.0",
    activeProfile: "cloud",
    semanticMode: "lexical",
    reason,
    updatedAt: new Date().toISOString(),
    builtinAgents,
    factoryAgents,
  };
  writeFileSync(join(stateDir, "mode-state.json"), `${JSON.stringify(modeState, null, 2)}\n`, "utf8");

  let gitLocalExclude = null;
  if (opts.hideGit) {
    gitLocalExclude = applyGitHide(cwd, { keepDocs: Boolean(opts.keepDocs) });
    if (!gitLocalExclude.applied) {
      failClosed(gitLocalExclude.reason || "NOT_A_GIT_REPOSITORY", { cwd });
    }
  }

  console.log(
    JSON.stringify(
      {
        status: "OK",
        activeProfile: "cloud",
        semanticMode: "lexical",
        reason,
        builtinAgents,
        factoryAgentsCount: updatedAgents.length,
        ...(gitLocalExclude ? { gitLocalExclude } : {}),
      },
      null,
      2
    )
  );
}

function cmdStatus(cwd) {
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  const opencodePath = join(cwd, "opencode.json");
  const profilesData = existsSync(profilesPath) ? readJson(profilesPath) : {};
  const opencodeCfg = existsSync(opencodePath) ? readJson(opencodePath) : {};

  const builtinAgents = {};
  for (const id of ["build", "plan", "general", "explore"]) {
    builtinAgents[id] = opencodeCfg.agents?.[id]?.model || "(UNSET - inherits session model)";
  }

  const factoryAgents = {};
  const allAgentIds = Object.keys(profilesData.profiles?.cloud?.factoryAgents || {});
  for (const id of allAgentIds) {
    const p = join(cwd, ".opencode", "agents", `${id}.md`);
    factoryAgents[id] = existsSync(p) ? parseFrontmatterModel(readFileSync(p, "utf8")) : "(MISSING)";
  }

  const statePath = join(cwd, ".orchestrator", "state", "mode-state.json");
  const savedState = existsSync(statePath) ? readJson(statePath) : null;
  const gitLocalExclude = inspectGitExclude(cwd);

  console.log(
    JSON.stringify(
      {
        status: "OK",
        activeProfile: "cloud",
        savedProfile: savedState?.activeProfile || null,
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

function main() {
  const args = process.argv.slice(2);
  const sub = args[0] || "status";
  let cwd = process.cwd();
  const overrides = {};
  const opts = { hideGit: false, keepDocs: false };

  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--dir" && args[i + 1]) {
      cwd = resolve(args[++i]);
    } else if (args[i] === "--flash" && args[i + 1]) {
      overrides.flash = args[++i];
    } else if (args[i] === "--pro" && args[i + 1]) {
      overrides.pro = args[++i];
    } else if (args[i] === "--hide-git") {
      opts.hideGit = true;
    } else if (args[i] === "--keep-docs") {
      opts.keepDocs = true;
    }
  }

  if (sub === "status") {
    cmdStatus(cwd);
    return;
  }

  if (sub === "git-hide") {
    const res = applyGitHide(cwd, { keepDocs: opts.keepDocs });
    if (!res.applied) {
      failClosed(res.reason || "NOT_A_GIT_REPOSITORY", { cwd });
    }
    console.log(JSON.stringify({ status: "OK", ...res }, null, 2));
    return;
  }

  if (sub === "git-unhide") {
    const res = applyGitUnhide(cwd);
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (sub === "cloud") {
    applyCloudProfile(cwd, "CLOUD_PROFILE_APPLIED", overrides, opts);
  } else {
    failClosed("UNKNOWN_SUBCOMMAND", {
      subcommand: sub,
      usage: "node .opencode/scripts/factory-mode.mjs <cloud|status|git-hide|git-unhide> [--hide-git] [--keep-docs] [--flash <model>] [--pro <model>] [--dir <path>]",
    });
  }
}

try {
  main();
} catch (err) {
  failClosed("UNHANDLED_ERROR", { message: err instanceof Error ? err.message : String(err) });
}
