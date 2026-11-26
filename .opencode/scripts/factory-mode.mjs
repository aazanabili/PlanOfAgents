#!/usr/bin/env node
/**
 * OpenCode Autonomous Software Factory — Dual-Mode Profile Switcher
 * Switches seamlessly between:
 *   - hybrid (Home RTX 4070 Ollama for explore/general/mcp-seo & embeddings + Cloud Pro/Flash for core)
 *   - cloud  (Away-from-home 100% Cloud mode, e.g. mimo-v2.6-flash, zero Ollama dependency)
 *   - auto   (Probes local Ollama and picks hybrid if ready, else cloud)
 *   - status (Reports current active models, state, and live Ollama availability)
 *
 * Zero external dependencies.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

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

async function probeOllama(baseURL, chatModel, timeoutMs = 600) {
  try {
    const res = await fetch(`${baseURL.replace(/\/$/, "")}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      return { reachable: false, hasChatModel: false, models: [], httpStatus: res.status };
    }
    const data = await res.json();
    const models = Array.isArray(data?.models)
      ? data.models.map((m) => m?.name || m?.model).filter(Boolean)
      : [];
    const normalizedTarget = chatModel.toLowerCase();
    const hasChatModel = models.some((m) => {
      const lower = String(m).toLowerCase();
      return lower === normalizedTarget || lower.startsWith(`${normalizedTarget.split(":")[0]}:`);
    });
    return { reachable: true, hasChatModel, models };
  } catch {
    return { reachable: false, hasChatModel: false, models: [] };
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

function ensureOllamaProvider(opencodeConfig, ollamaCfg, localOverrideModel) {
  const next = { ...opencodeConfig };
  const existingProviders =
    next.provider && typeof next.provider === "object" ? { ...next.provider } : {};
  const existingOllama =
    existingProviders.ollama && typeof existingProviders.ollama === "object"
      ? { ...existingProviders.ollama }
      : {};
  const existingModels =
    existingOllama.models && typeof existingOllama.models === "object"
      ? { ...existingOllama.models }
      : {};

  const chatTag = ollamaCfg.chatModel || "mimo-v2.6:latest";
  if (!existingModels[chatTag]) {
    existingModels[chatTag] = {
      name: "MiMo v2.6 (Local)",
      tool_call: true,
      reasoning: true,
    };
  }

  if (localOverrideModel && localOverrideModel.startsWith("ollama/")) {
    const tag = localOverrideModel.slice("ollama/".length);
    if (tag && !existingModels[tag]) {
      existingModels[tag] = {
        name: `${tag} (Local)`,
        tool_call: true,
        reasoning: false,
      };
    }
  }

  existingProviders.ollama = {
    npm: existingOllama.npm || "@ai-sdk/openai-compatible",
    name: existingOllama.name || "Ollama (Local)",
    options: {
      ...(existingOllama.options && typeof existingOllama.options === "object"
        ? existingOllama.options
        : {}),
      baseURL: ollamaCfg.apiBaseURL || "http://127.0.0.1:11434/v1",
    },
    models: existingModels,
  };

  // Place provider cleanly after instructions/default_agent if creating fresh, keeping all other keys
  const ordered = {};
  for (const key of Object.keys(next)) {
    ordered[key] = next[key];
    if (key === "instructions" && !("provider" in next)) {
      ordered.provider = existingProviders;
    }
  }
  ordered.provider = existingProviders;
  return ordered;
}

function applyOverrides(baseBuiltin, baseFactory, profileName, profilesData, overrides) {
  const defaultPro = profilesData.tiers?.pro || "xiaomi-token-plan-ams/mimo-v2.6-pro";
  const defaultCloudFlash = profilesData.tiers?.cloudFlash || "xiaomi-token-plan-ams/mimo-v2.6-flash";
  const defaultLocal = profilesData.tiers?.localChat || "ollama/mimo-v2.6:latest";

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

  if (profileName === "hybrid" && overrides.local) {
    const localModel = overrides.local.startsWith("ollama/")
      ? overrides.local
      : `ollama/${overrides.local}`;
    for (const [k, v] of Object.entries(builtinAgents)) {
      if (v === defaultLocal || v.startsWith("ollama/")) builtinAgents[k] = localModel;
    }
    for (const [k, v] of Object.entries(factoryAgents)) {
      if (v === defaultLocal || v.startsWith("ollama/")) factoryAgents[k] = localModel;
    }
  }

  return { builtinAgents, factoryAgents };
}

function applyProfile(cwd, profileName, probeResult, reason, overrides = {}) {
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  const opencodePath = join(cwd, "opencode.json");
  if (!existsSync(profilesPath)) {
    failClosed("MISSING_PROFILES_JSON", { path: profilesPath });
  }
  if (!existsSync(opencodePath)) {
    failClosed("MISSING_OPENCODE_JSON", { path: opencodePath });
  }

  const profilesData = readJson(profilesPath);
  const profile = profilesData.profiles?.[profileName];
  if (!profile) {
    failClosed("UNKNOWN_PROFILE", { profileName, available: Object.keys(profilesData.profiles || {}) });
  }

  const { builtinAgents, factoryAgents } = applyOverrides(
    profile.builtinAgents || {},
    profile.factoryAgents || {},
    profileName,
    profilesData,
    overrides
  );

  // 1. Update opencode.json (provider.ollama + built-in agent models)
  let opencodeCfg = readJson(opencodePath);
  opencodeCfg = ensureOllamaProvider(opencodeCfg, profilesData.ollama || {}, overrides.local);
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
    activeProfile: profileName,
    semanticMode: profile.semanticMode || "lexical",
    reason,
    ollamaReachable: Boolean(probeResult?.reachable),
    ollamaChatModelReady: Boolean(probeResult?.hasChatModel),
    updatedAt: new Date().toISOString(),
    builtinAgents,
    factoryAgents,
  };
  writeFileSync(join(stateDir, "mode-state.json"), `${JSON.stringify(modeState, null, 2)}\n`, "utf8");

  console.log(
    JSON.stringify(
      {
        status: "OK",
        activeProfile: profileName,
        semanticMode: modeState.semanticMode,
        reason,
        ollamaReachable: modeState.ollamaReachable,
        ollamaChatModelReady: modeState.ollamaChatModelReady,
        builtinAgents,
        factoryAgentsCount: updatedAgents.length,
        adaptiveLocalAgents: Object.entries(factoryAgents)
          .concat(Object.entries(builtinAgents))
          .filter(([, m]) => String(m).startsWith("ollama/"))
          .map(([k, m]) => `${k}=${m}`),
      },
      null,
      2
    )
  );
}

async function cmdStatus(cwd) {
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  const opencodePath = join(cwd, "opencode.json");
  const profilesData = existsSync(profilesPath) ? readJson(profilesPath) : {};
  const opencodeCfg = existsSync(opencodePath) ? readJson(opencodePath) : {};
  const ollamaCfg = profilesData.ollama || { baseURL: "http://127.0.0.1:11434", chatModel: "mimo-v2.6:latest", probeTimeoutMs: 600 };

  const probe = await probeOllama(ollamaCfg.baseURL, ollamaCfg.chatModel, ollamaCfg.probeTimeoutMs || 600);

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

  const usesOllama = [...Object.values(builtinAgents), ...Object.values(factoryAgents)].some((m) =>
    String(m).startsWith("ollama/")
  );

  const statePath = join(cwd, ".orchestrator", "state", "mode-state.json");
  const savedState = existsSync(statePath) ? readJson(statePath) : null;
  const inferredProfile = usesOllama ? "hybrid" : "cloud";

  const mismatchWarning =
    usesOllama && (!probe.reachable || !probe.hasChatModel)
      ? "HYBRID_OLLAMA_OFFLINE_OR_MODEL_MISSING: Run 'node .opencode/scripts/factory-mode.mjs cloud' or start Ollama."
      : null;

  console.log(
    JSON.stringify(
      {
        status: "OK",
        inferredProfile,
        savedProfile: savedState?.activeProfile || null,
        semanticMode: savedState?.semanticMode || (inferredProfile === "hybrid" ? "ollama-embed" : "lexical"),
        ollama: {
          baseURL: ollamaCfg.baseURL,
          reachable: probe.reachable,
          chatModel: ollamaCfg.chatModel,
          hasChatModel: probe.hasChatModel,
          installedModelsCount: probe.models.length,
        },
        mismatchWarning,
        builtinAgents,
        factoryAgents,
      },
      null,
      2
    )
  );
}

async function main() {
  const args = process.argv.slice(2);
  const sub = args[0] || "status";
  let cwd = process.cwd();
  const overrides = {};

  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--dir" && args[i + 1]) {
      cwd = resolve(args[++i]);
    } else if (args[i] === "--flash" && args[i + 1]) {
      overrides.flash = args[++i];
    } else if (args[i] === "--pro" && args[i + 1]) {
      overrides.pro = args[++i];
    } else if (args[i] === "--local" && args[i + 1]) {
      overrides.local = args[++i];
    }
  }

  if (sub === "status") {
    await cmdStatus(cwd);
    return;
  }

  const profilesPath = join(cwd, ".opencode", "profiles.json");
  if (!existsSync(profilesPath)) {
    failClosed("MISSING_PROFILES_JSON", { path: profilesPath });
  }
  const profilesData = readJson(profilesPath);
  const ollamaCfg = profilesData.ollama || {
    baseURL: "http://127.0.0.1:11434",
    chatModel: "mimo-v2.6:latest",
    probeTimeoutMs: 600,
  };

  if (sub === "cloud") {
    const probe = await probeOllama(ollamaCfg.baseURL, ollamaCfg.chatModel, 300);
    applyProfile(cwd, "cloud", probe, "MANUAL_CLOUD_SELECTED", overrides);
  } else if (sub === "hybrid") {
    const targetLocal = overrides.local
      ? overrides.local.replace(/^ollama\//, "")
      : ollamaCfg.chatModel;
    const probe = await probeOllama(ollamaCfg.baseURL, targetLocal, ollamaCfg.probeTimeoutMs || 600);
    applyProfile(
      cwd,
      "hybrid",
      probe,
      probe.reachable && probe.hasChatModel
        ? "MANUAL_HYBRID_READY"
        : "MANUAL_HYBRID_FORCED_WHILE_OLLAMA_OFFLINE",
      overrides
    );
  } else if (sub === "auto") {
    const probe = await probeOllama(ollamaCfg.baseURL, ollamaCfg.chatModel, ollamaCfg.probeTimeoutMs || 600);
    if (probe.reachable && probe.hasChatModel) {
      applyProfile(cwd, "hybrid", probe, "OLLAMA_READY", overrides);
    } else {
      applyProfile(
        cwd,
        "cloud",
        probe,
        probe.reachable ? "OLLAMA_MODEL_MISSING" : "OLLAMA_UNREACHABLE",
        overrides
      );
    }
  } else {
    failClosed("UNKNOWN_SUBCOMMAND", {
      subcommand: sub,
      usage: "node .opencode/scripts/factory-mode.mjs <auto|hybrid|cloud|status> [--flash <model>] [--pro <model>] [--local <ollama/tag>] [--dir <path>]",
    });
  }
}

main().catch((err) => {
  failClosed("UNHANDLED_ERROR", { message: err instanceof Error ? err.message : String(err) });
});
