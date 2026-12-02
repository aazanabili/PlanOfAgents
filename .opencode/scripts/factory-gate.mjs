#!/usr/bin/env node
/**
 * OpenCode Autonomous Software Factory — Deterministic Gate, Router, Repo Map, Impact & Fast-QA Runner
 * Zero external dependencies. Fail-closed on Git or filesystem errors.
 *
 * Subcommands:
 *   node .opencode/scripts/factory-gate.mjs snapshot [--dir <path>] [--id <id>] [--reset-diff]
 *   node .opencode/scripts/factory-gate.mjs verify <agent-id[,agent-id2...]> [--dir <path>] [--id <id>]
 *   node .opencode/scripts/factory-gate.mjs route <file1> [file2 ...] [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs map [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs impact <file-or-term...> [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs qa-run --task <id> --cmd "<cmd>" [--tier <0-4>] [--timeout <sec>] [--run-id <id>] [--allow-zero-tests] [--dir <path>]
 */

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";

function toPosix(p) {
  return p.replace(/\\/g, "/").replace(/^\.\//, "");
}

function failClosed(reason, details = {}) {
  console.log(JSON.stringify({ status: "REJECT", reason, ...details }));
  process.exit(1);
}

function runGit(args, cwd) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 32 * 1024 * 1024,
    });
  } catch (err) {
    failClosed("GIT_EXECUTION_ERROR", {
      gitArgs: args,
      cwd,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

function tryGit(args, cwd) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 8 * 1024 * 1024,
    }).trim();
  } catch {
    return null;
  }
}

function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

function globToRegex(pattern, flags = "") {
  const norm = toPosix(pattern);
  let re = "^";
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    if (ch === "*") {
      re += ".*";
    } else if (ch === "?") {
      re += ".";
    } else if (".+^${}()|[]\\".includes(ch)) {
      re += "\\" + ch;
    } else {
      re += ch;
    }
  }
  re += "$";
  return new RegExp(re, flags);
}

function matchesAny(filePath, patterns, flags = "") {
  const norm = toPosix(filePath);
  return patterns.some((p) => globToRegex(p, flags).test(norm));
}

const QA_TEST_PATTERNS = [
  "*.test.ts", "*.test.tsx", "*.test.js", "*.test.jsx",
  "*.spec.ts", "*.spec.tsx", "*.spec.js", "*.spec.jsx",
  "*_test.go", "*_test.py", "*_test.dart", "*_test.exs", "*_test.rs",
  "*Test.kt", "*Tests.kt", "*Test.java", "*Tests.java", "*Tests.swift",
  "test_*.py", "*/test_*.py", "conftest.py", "*/conftest.py",
  "tests/*", "*/tests/*", "__tests__/*", "*/__tests__/*",
  "e2e/*", "*/e2e/*", "src/test/*", "*/src/test/*",
  "src/androidTest/*", "*/src/androidTest/*",
  "*Tests/*", "*UITests/*",
  "vitest.config.*", "*/vitest.config.*",
  "playwright.config.*", "*/playwright.config.*",
  "jest.config.*", "*/jest.config.*",
  "jest.setup.*", "*/jest.setup.*",
  "lighthouserc.*", "*/lighthouserc.*",
  ".lighthouserc.*", "*/.lighthouserc.*",
  "__snapshots__/*", "*/__snapshots__/*", "*.snap",
  "fixtures/*", "*/fixtures/*",
];

const KNOWN_AGENTS = new Set([
  "architect-orchestrator",
  "war-room-council",
  "polyglot-data-architect",
  "core-backend-fintech",
  "cross-platform-ui",
  "mcp-seo-geo-agent",
  "devops-k8s-cloudflare-sre",
  "specialist",
  "worker-executor",
  "qa-test-assurance",
  "secops-auditor",
  "explore",
  "general",
]);

const GOVERNANCE_PATTERNS = [
  ".opencode/*", "opencode.json", "AGENTS.md",
  ".orchestrator/*",
  "ARCHITECTURE_LOCK.md", "STACK_AND_PATTERNS_MATRIX.md",
  "DATA_TOPOLOGY.md", "DESIGN.md", "PRODUCT.md",
  "docs/adr/*", "docs/handover.md",
  "SECURITY_EVIDENCE_MATRIX.md",
  "artifacts/qa-reports/*", "artifacts/secops-reports/*",
];

const SECRET_PATTERNS = [
  ".env", ".env.*", "*.env", "*.env.*", ".envrc", "*.envrc",
  "*.pem", "*.key", "*.jks", "*.keystore", "*.p8", "*.p12", "*.pfx",
  "*.mobileprovision", "*id_rsa*", "*id_ed25519*", "*.npmrc", "*secrets/*",
  "*.ssh/*", "*.aws/*",
];

const ALLOWED_ENV_TEMPLATES = [
  ".env.example", "*.env.example",
  ".env.template", "*.env.template",
  ".env.sample", "*.env.sample",
];

const ALLOWED_ENV_CODE_FILES = [
  "*.env.ts", "*.env.tsx", "*.env.js", "*.env.jsx", "*.env.mjs", "*.env.cjs", "*.env.d.ts",
  "*.env.test.ts", "*.env.test.tsx", "*.env.test.js", "*.env.test.jsx",
  "*.env.spec.ts", "*.env.spec.tsx", "*.env.spec.js", "*.env.spec.jsx",
];

function isSecretFile(filePath) {
  const norm = toPosix(filePath);
  if (!matchesAny(norm, SECRET_PATTERNS, "i")) return false;
  if (matchesAny(norm, ALLOWED_ENV_TEMPLATES, "i")) return false;
  if (matchesAny(norm, ALLOWED_ENV_CODE_FILES, "i")) return false;
  return true;
}

function isOwnedByAgent(agent, filePath) {
  const norm = toPosix(filePath);

  if (isSecretFile(norm)) {
    return false;
  }

  const specialistPrefixes = {
    "polyglot-data-architect": [".orchestrator/proposals/a3-*", ".orchestrator/proposals/a4-*", ".orchestrator/proposals/data-*", ".orchestrator/proposals/polyglot-*"],
    "core-backend-fintech": [".orchestrator/proposals/a6-*", ".orchestrator/proposals/backend-*", ".orchestrator/proposals/core-*"],
    "cross-platform-ui": [".orchestrator/proposals/a5-*", ".orchestrator/proposals/a7-*", ".orchestrator/proposals/ui-*", ".orchestrator/proposals/cross-*"],
    "mcp-seo-geo-agent": [".orchestrator/proposals/mcp-*", ".orchestrator/proposals/seo-*", ".orchestrator/proposals/geo-*"],
    "devops-k8s-cloudflare-sre": [".orchestrator/proposals/a10-*", ".orchestrator/proposals/a11-*", ".orchestrator/proposals/devops-*", ".orchestrator/proposals/sre-*"],
    "specialist": [".orchestrator/proposals/*"],
  };

  if (agent in specialistPrefixes) {
    return matchesAny(norm, specialistPrefixes[agent]);
  }

  if (agent === "war-room-council" || agent === "explore" || agent === "general") {
    return false;
  }

  if (agent === "architect-orchestrator") {
    return matchesAny(norm, [
      ".orchestrator/*",
      "ARCHITECTURE_LOCK.md",
      "STACK_AND_PATTERNS_MATRIX.md",
      "DATA_TOPOLOGY.md",
      "DESIGN.md",
      "PRODUCT.md",
      "docs/adr/*",
      "docs/handover.md",
    ]);
  }

  if (agent === "qa-test-assurance") {
    return matchesAny(norm, [...QA_TEST_PATTERNS, "artifacts/qa-reports/*"]);
  }

  if (agent === "secops-auditor") {
    return matchesAny(norm, ["SECURITY_EVIDENCE_MATRIX.md", "artifacts/secops-reports/*"]);
  }

  if (agent === "worker-executor") {
    if (matchesAny(norm, GOVERNANCE_PATTERNS, "i")) return false;
    if (matchesAny(norm, QA_TEST_PATTERNS)) return false;
    if (matchesAny(norm, ALLOWED_ENV_TEMPLATES, "i")) return true;
    return true;
  }

  return false;
}

function isInternalGateFile(filePath, id) {
  const norm = toPosix(filePath);
  return (
    norm === `.orchestrator/state/gate-${id}.json` ||
    /^\.orchestrator\/state\/gate-[^/]+\.json$/.test(norm) ||
    norm === ".orchestrator/state/worker-session.json" ||
    norm === ".orchestrator/state/last-diff.patch" ||
    norm === ".orchestrator/state/mode-state.json" ||
    norm === ".orchestrator/state/semantic-index.json" ||
    norm === ".orchestrator/state/qa-last-summary.json"
  );
}

const IGNORED_HEAVY_PATHSPECS = [
  ":(exclude)node_modules",
  ":(exclude)**/node_modules",
  ":(exclude).venv",
  ":(exclude)venv",
  ":(exclude)**/.venv",
  ":(exclude)**/venv",
  ":(exclude)target",
  ":(exclude)dist",
  ":(exclude)build",
  ":(exclude).next",
  ":(exclude).nuxt",
  ":(exclude).turbo",
  ":(exclude).gradle",
  ":(exclude).worktrees",
  ":(exclude)__pycache__",
  ":(exclude)**/__pycache__",
];

const IGNORED_HEAVY_PREFIXES = [
  "node_modules/", ".git/", ".venv/", "venv/", "target/",
  "dist/", "build/", ".next/", ".nuxt/", ".turbo/", ".gradle/",
  ".worktrees/", "__pycache__/",
];

function getTreeState(cwd, id = "latest") {
  const head = runGit(["rev-parse", "HEAD"], cwd).trim();
  if (!head) {
    failClosed("GIT_HEAD_INVALID", { cwd });
  }

  const untrackedRaw = runGit(["ls-files", "--others", "--exclude-standard"], cwd);
  const ignoredRaw = runGit(
    ["ls-files", "--others", "--ignored", "--exclude-standard", "--", ".", ...IGNORED_HEAVY_PATHSPECS],
    cwd
  );
  const ignoredProtectedFiles = ignoredRaw
    .split(/\r?\n/)
    .map((s) => toPosix(s.trim()))
    .filter((s) => {
      if (s.length === 0 || IGNORED_HEAVY_PREFIXES.some((p) => s.startsWith(p))) {
        return false;
      }
      const isNonTemplateSecret = isSecretFile(s);
      const isProtectedGovernance =
        matchesAny(s, GOVERNANCE_PATTERNS, "i") && !isInternalGateFile(s, id);
      return isNonTemplateSecret || isProtectedGovernance;
    });

  const untrackedFiles = Array.from(
    new Set([
      ...untrackedRaw
        .split(/\r?\n/)
        .map((s) => toPosix(s.trim()))
        .filter((s) => s.length > 0 && !isInternalGateFile(s, id)),
      ...ignoredProtectedFiles,
    ])
  );

  const untrackedHashes = {};
  for (const f of untrackedFiles) {
    const abs = join(cwd, f);
    try {
      const st = statSync(abs);
      if (st.isFile()) {
        const buf = readFileSync(abs);
        untrackedHashes[f] = sha256(buf);
      }
    } catch (err) {
      failClosed("UNTRACKED_READ_ERROR", {
        file: f,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const diffNamesWork = runGit(["diff", "--name-only", "HEAD"], cwd);
  const diffNamesStaged = runGit(["diff", "--cached", "--name-only", "HEAD"], cwd);
  const diffFiles = Array.from(
    new Set(
      `${diffNamesWork}\n${diffNamesStaged}`
        .split(/\r?\n/)
        .map((s) => toPosix(s.trim()))
        .filter((s) => s.length > 0 && !isInternalGateFile(s, id))
    )
  );

  const trackedDiffHashes = {};
  for (const f of diffFiles) {
    const patchWork = runGit(["diff", "HEAD", "--", f], cwd);
    const patchStaged = runGit(["diff", "--cached", "HEAD", "--", f], cwd);
    trackedDiffHashes[f] = sha256(`${patchWork}\n---STAGED---\n${patchStaged}`);
  }

  return {
    head,
    untrackedHashes,
    trackedDiffHashes,
    timestamp: new Date().toISOString(),
  };
}

function formatUntrackedAsUnifiedDiff(cwd, relPath) {
  const abs = join(cwd, relPath);
  if (!existsSync(abs)) return "";
  try {
    const buf = readFileSync(abs);
    if (buf.includes(0)) {
      return [
        `diff --git a/${relPath} b/${relPath}`,
        `new file mode 100644`,
        `Binary files /dev/null and b/${relPath} differ (bytes=${buf.length}, sha256=${sha256(buf)})`,
        "",
      ].join("\n");
    }
    const content = buf.toString("utf8");
    const lines = content.split(/\r?\n/);
    const body = lines.map((l) => `+${l}`).join("\n");
    return [
      `diff --git a/${relPath} b/${relPath}`,
      `new file mode 100644`,
      `--- /dev/null`,
      `+++ b/${relPath}`,
      `@@ -0,0 +1,${lines.length} @@`,
      body,
      "",
    ].join("\n");
  } catch (err) {
    failClosed("PATCH_READ_ERROR", {
      file: relPath,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

function detectActivePlanFile(cwd) {
  const plansDir = join(cwd, ".orchestrator", "plans");
  if (!existsSync(plansDir)) return null;
  try {
    const candidates = [];
    for (const entry of readdirSync(plansDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
        const st = statSync(join(plansDir, entry.name));
        candidates.push({ name: entry.name, mtimeMs: st.mtimeMs });
      }
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.mtimeMs - a.mtimeMs || b.name.localeCompare(a.name));
    return candidates[0].name;
  } catch {
    return null;
  }
}

function readWorkerSession(stateDir) {
  const sessionPath = join(stateDir, "worker-session.json");
  if (!existsSync(sessionPath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(sessionPath, "utf8"));
    if (parsed && typeof parsed.head === "string" && Array.isArray(parsed.touchedFiles)) {
      return parsed;
    }
  } catch { }
  return null;
}

function writeWorkerSession(stateDir, session) {
  mkdirSync(stateDir, { recursive: true });
  writeFileSync(join(stateDir, "worker-session.json"), JSON.stringify(session, null, 2), "utf8");
}

function cmdSnapshot(cwd, id, { resetDiff = false } = {}) {
  const stateDir = join(cwd, ".orchestrator", "state");
  mkdirSync(stateDir, { recursive: true });
  const state = getTreeState(cwd, id);
  const outPath = join(stateDir, `gate-${id}.json`);
  const serialized = JSON.stringify(state, null, 2);
  writeFileSync(outPath, serialized, "utf8");

  const activePlan = detectActivePlanFile(cwd);
  const prevSession = readWorkerSession(stateDir);
  let diffSessionReset = false;
  if (
    resetDiff ||
    !prevSession ||
    prevSession.head !== state.head ||
    prevSession.planFile !== activePlan
  ) {
    writeWorkerSession(stateDir, {
      head: state.head,
      planFile: activePlan,
      touchedFiles: [],
      updatedAt: state.timestamp,
    });
    diffSessionReset = true;
  }

  console.log(
    JSON.stringify({
      status: "OK",
      id,
      head: state.head,
      snapshotSha256: sha256(serialized),
      dirtyTrackedCount: Object.keys(state.trackedDiffHashes).length,
      untrackedCount: Object.keys(state.untrackedHashes).length,
      ...(resetDiff ? { diffSessionReset } : {}),
    })
  );
}

function cmdVerify(cwd, agentArg, id) {
  const agents = String(agentArg || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (agents.length === 0 || agents.some((a) => !KNOWN_AGENTS.has(a))) {
    failClosed("UNKNOWN_AGENT_ID", {
      agent: agentArg,
      unknownAgents: agents.filter((a) => !KNOWN_AGENTS.has(a)),
      knownAgents: Array.from(KNOWN_AGENTS),
    });
  }

  const stateDir = join(cwd, ".orchestrator", "state");
  const snapPath = join(stateDir, `gate-${id}.json`);
  if (!existsSync(snapPath)) {
    failClosed("MISSING_SNAPSHOT", { snapshot: `gate-${id}.json` });
  }

  let pre;
  try {
    pre = JSON.parse(readFileSync(snapPath, "utf8"));
  } catch {
    failClosed("CORRUPT_SNAPSHOT", { snapshot: `gate-${id}.json` });
  }

  if (!pre || typeof pre.head !== "string" || !pre.trackedDiffHashes || !pre.untrackedHashes) {
    failClosed("INVALID_SNAPSHOT_SCHEMA", { snapshot: `gate-${id}.json` });
  }

  const post = getTreeState(cwd, id);

  if (pre.head !== post.head) {
    failClosed("SILENT_COMMIT_DETECTED", {
      agent: agentArg,
      ...(agents.length > 1 ? { agents } : {}),
      preHead: pre.head,
      postHead: post.head,
    });
  }

  const deltaSet = new Set();

  // 1. Tracked files whose diff hunk changed or is newly modified/staged
  for (const [file, postHash] of Object.entries(post.trackedDiffHashes)) {
    if (pre.trackedDiffHashes[file] !== postHash) {
      deltaSet.add(file);
    }
  }
  // 2. Pre-dirty tracked files whose diff was wiped/reverted during the turn
  for (const file of Object.keys(pre.trackedDiffHashes)) {
    if (!(file in post.trackedDiffHashes)) {
      deltaSet.add(file);
    }
  }
  // 3. Untracked files that are newly created OR whose content SHA-256 changed from pre-turn
  for (const [file, postHash] of Object.entries(post.untrackedHashes)) {
    if (pre.untrackedHashes[file] !== postHash) {
      deltaSet.add(file);
    }
  }
  // 4. Pre-existing untracked files that were deleted/moved during the turn
  for (const file of Object.keys(pre.untrackedHashes)) {
    if (!(file in post.untrackedHashes)) {
      deltaSet.add(file);
    }
  }

  const delta = Array.from(deltaSet).sort();
  const violations = delta.filter((f) => !agents.some((a) => isOwnedByAgent(a, f)));

  let cumulativePatchFiles;
  if (agents.length === 1 && agents[0] === "worker-executor" && violations.length === 0 && delta.length > 0) {
    mkdirSync(stateDir, { recursive: true });
    const activePlan = detectActivePlanFile(cwd);
    const prevSession = readWorkerSession(stateDir);
    const baseFiles =
      prevSession && prevSession.head === post.head && prevSession.planFile === activePlan
        ? prevSession.touchedFiles
        : [];
    const mergedFiles = Array.from(new Set([...baseFiles, ...delta]))
      .filter((f) => isOwnedByAgent("worker-executor", f))
      .sort();

    writeWorkerSession(stateDir, {
      head: post.head,
      planFile: activePlan,
      touchedFiles: mergedFiles,
      updatedAt: post.timestamp,
    });

    const patchChunks = [];
    const livePatchFiles = [];
    for (const f of mergedFiles) {
      if (f in post.untrackedHashes) {
        const uPatch = formatUntrackedAsUnifiedDiff(cwd, f);
        if (uPatch) {
          patchChunks.push(uPatch);
          livePatchFiles.push(f);
        }
      } else if (f in post.trackedDiffHashes) {
        const p = runGit(["diff", "HEAD", "--", f], cwd);
        if (p) {
          patchChunks.push(p);
          livePatchFiles.push(f);
        }
      }
    }
    writeFileSync(join(stateDir, "last-diff.patch"), patchChunks.join("\n"), "utf8");
    cumulativePatchFiles = livePatchFiles;
  }

  if (violations.length > 0) {
    const touchesQaConfigOrTest =
      agents.includes("worker-executor") && violations.some((f) => matchesAny(f, QA_TEST_PATTERNS));
    failClosed("OWNERSHIP_VIOLATION", {
      agent: agentArg,
      ...(agents.length > 1 ? { agents } : {}),
      delta,
      violations,
      untrackedViolations: violations.filter((f) => f in post.untrackedHashes),
      trackedViolations: violations.filter((f) => !(f in post.untrackedHashes)),
      ...(touchesQaConfigOrTest
        ? {
          hint: "Test files and test-runner configs (vitest/playwright/jest/conftest) are owned exclusively by qa-test-assurance; delegate their creation or updates to qa-test-assurance.",
        }
        : {}),
    });
  }

  console.log(
    JSON.stringify({
      status: "PASS",
      agent: agentArg,
      ...(agents.length > 1 ? { agents } : {}),
      delta,
      ...(cumulativePatchFiles ? { cumulativePatchFiles } : {}),
      violations: [],
    })
  );
}

function normalizeIdentifierPath(filePath) {
  return toPosix(filePath)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

function cmdRoute(cwd, files) {
  if (!files || files.length === 0) {
    failClosed("NO_FILES_PROVIDED_FOR_ROUTING");
  }

  const normFiles = files.map((f) => toPosix(f));
  const specialists = new Set();
  let riskNum = 0; // 0..4
  let secopsRequired = false;
  let warRoomRequired = false;
  let seoRegressionCheck = false;
  const reasons = [];

  const UI_SINK_REGEX =
    /(dangerouslySetInnerHTML|innerHTML|outerHTML|v-html|\{@html|eval\s*\(|new\s+Function\s*\(|shell\.openExternal|executeJavaScript)/;
  // Opt-in UI agent bridge (UI SDK / WebMCP): privileged control channel, never a cosmetic change.
  const UI_AGENT_BRIDGE_REGEX =
    /(from\s+["']@ui-sdk\/[^"']*\/agent["']|require\(\s*["']@ui-sdk\/[^"']*\/agent["']\s*\)|\b(?:navigator|document)\.modelContext\b)/;
  // SEO-critical metadata emitted from code (framework-agnostic).
  const SEO_METADATA_REGEX =
    /(generateMetadata|export\s+const\s+metadata\b|<Head\b|useHead\s*\(|useSeoMeta\s*\(|rel=["']canonical|hreflang|noindex|application\/ld\+json)/;
  // Files that control routing, redirects, headers, or the root document for every page.
  const SEO_ROUTING_PATH_REGEX =
    /(^|\/)((middleware|proxy)\.[cm]?[jt]s|(next|nuxt|astro|svelte|remix)\.config\.[cm]?[jt]s|vercel\.json|netlify\.toml|_redirects|_headers|app\/(\[[^/]+\]\/)?layout\.[jt]sx?|i18n\/(routing|request)\.[jt]s)$/;
  // Public render surfaces: no specialist, only an SEO smoke flag for QA.
  const PUBLIC_RENDER_PATH_REGEX = /(^|\/)(pages|app|routes|views|layouts)(\/|$)/;
  const HARD_SECURITY_FINTECH_REGEX =
    /\b(BigInt|Decimal|MinorUnits|ledger_postings|ledger_entries|stripe\.webhooks|Argon2|verifyToken|current_tenant_id|SELECT\s+.*\s+FOR\s+UPDATE|Serializable|fencingToken)\b/i;
  const SOFT_FINTECH_AUTH_REGEX =
    /\b(ledger|stripe|payment|invoice|refund|payout|wallet|balance|orderTotal|calculateTotal|tax|discount|jwt|tenant_id|idempotency)\b/i;
  const HARD_SECURITY_FINTECH_PATH_REGEX =
    /(^|\/|_|-)(auth|authn|authz|rbac|abac|permission|privilege|session|jwt|oauth|passkey|mfa|otp|totp|crypto|cipher|secret|api-key|apikey|private-key|secret-key|signing-key|keystore|keychain|kms|vault|stripe|ledger|transfer|deposit|withdraw|escrow|settlement|chargeback|tenant|rls|idempotenc(?:y|ies)?|idempotent|distributed-lock|redis-lock|mutex|fencing|webhook)s?(\/|_|-|\.|$)/;
  const SOFT_COMMERCE_PATH_REGEX =
    /(^|\/|_|-)(billing|payment|wallet|money|currency|price|pricing|order-total|cart|checkout|tax|discount|coupon|voucher|subscription|credit|debit|balance|invoice|payout|refund|commission)s?(\/|_|-|\.|$)/;

  for (const f of normFiles) {
    const lower = f.toLowerCase();
    const normIdent = normalizeIdentifierPath(f);

    const isDoc =
      lower.endsWith(".md") ||
      lower.startsWith("docs/") ||
      lower.endsWith(".txt") ||
      lower === "license";

    if (!isDoc && riskNum < 1) {
      riskNum = 1;
    }

    const isPureUiPresentationPath =
      /(^|\/)(components|views|screens|pages|widgets|layouts|ui)(\/|$)/.test(lower) &&
      !/(^|\/)(api|server|backend|domain|application|services|controllers|routes|workers|queues|middleware|ipc|src-tauri|electron)(\/|$)/.test(
        lower
      );

    // Tier 4 triggers: DB Migrations & Schema Cutovers
    if (
      /(^|\/)(migrations?|alembic|flyway|drizzle|prisma\/migrations)(\/|$)/.test(lower) ||
      /\.(sql)$/.test(lower)
    ) {
      riskNum = Math.max(riskNum, 4);
      specialists.add("polyglot-data-architect");
      secopsRequired = true;
      warRoomRequired = true;
      reasons.push(`Migration/SQL path (${f}) -> Tier 4 + polyglot-data-architect`);
    }

    // Data & Shared Contracts triggers
    if (
      /(^|\/)(shared-contracts|contracts|schemas?|prisma|drizzle|redis|bullmq|vector|qdrant|milvus|pgvector|openapi|graphql|proto|outbox|offline-sync|powersync|electricsql)(\/|\.|-|_|$)/.test(
        lower
      )
    ) {
      riskNum = Math.max(riskNum, 2);
      specialists.add("polyglot-data-architect");
      reasons.push(`Contract/Data path (${f}) -> polyglot-data-architect`);
    }

    // Tier 3 FinTech, Commerce, Pricing, Auth, Tenancy, Crypto & Concurrency triggers
    const isPureFrontendAssetPath = /(^|\/)(i18n|locales?|translations?|assets|styles|icons|fonts)(\/|$)/.test(
      lower
    );
    if (!isPureFrontendAssetPath && HARD_SECURITY_FINTECH_PATH_REGEX.test(normIdent)) {
      riskNum = Math.max(riskNum, 3);
      specialists.add("core-backend-fintech");
      secopsRequired = true;
      reasons.push(
        `Security/Auth/Tenancy/Ledger/Concurrency path (${f}) -> Tier 3 + core-backend-fintech + secops`
      );
    } else if (!isPureFrontendAssetPath && !isPureUiPresentationPath && SOFT_COMMERCE_PATH_REGEX.test(normIdent)) {
      riskNum = Math.max(riskNum, 3);
      specialists.add("core-backend-fintech");
      secopsRequired = true;
      reasons.push(
        `FinTech/Commerce path (${f}) -> Tier 3 + core-backend-fintech + secops`
      );
    } else if (!isPureFrontendAssetPath && isPureUiPresentationPath && SOFT_COMMERCE_PATH_REGEX.test(normIdent)) {
      reasons.push(
        `Pure UI presentation path (${f}) suppressed false-positive Tier 3 escalation on commerce/display filename`
      );
    }

    // Core Hexagonal Domain / Application layer always consults core-backend-fintech
    if (/(^|\/)(domain|application)(\/|$)/.test(lower)) {
      riskNum = Math.max(riskNum, 2);
      specialists.add("core-backend-fintech");
      reasons.push(`Core Hexagonal domain/application path (${f}) -> core-backend-fintech`);
    }

    // Standard Backend / API / Server / Worker triggers (Tier 2 floor)
    if (
      /(^|\/)(server|backend|api|controllers|routes|services|workers|jobs|queues|middleware)(\/|$)/.test(
        lower
      )
    ) {
      riskNum = Math.max(riskNum, 2);
    }

    // Native Bridges & Desktop/Mobile IPC triggers (Tier 3)
    if (
      /(^|\/)(src-tauri|tauri|electron|preload|ipc|native-bridge|android|ios|macos)(\/|\.|$)/.test(
        lower
      ) ||
      /\.(kt|java|swift|m|mm|entitlements|plist)$/.test(lower) ||
      lower.endsWith("androidmanifest.xml") ||
      lower.endsWith("tauri.conf.json")
    ) {
      riskNum = Math.max(riskNum, 3);
      specialists.add("cross-platform-ui");
      secopsRequired = true;
      reasons.push(`Native/IPC platform path (${f}) -> Tier 3 + cross-platform-ui + secops`);
    }

    // Design System / Shared Theme Architecture triggers
    if (
      lower === "design.md" ||
      /(^|\/)(design-system|tokens|theme)(\/|\.|$)/.test(lower)
    ) {
      riskNum = Math.max(riskNum, 1);
      specialists.add("cross-platform-ui");
      reasons.push(`Design system/theme path (${f}) -> cross-platform-ui`);
    }

    // MCP / WebMCP = agent-facing auth surface (OAuth 2.1 + tool execution) -> Tier 3 + SecOps
    if (/(^|\/)(mcp|webmcp)(\/|\.|$)/.test(lower)) {
      riskNum = Math.max(riskNum, 3);
      specialists.add("mcp-seo-geo-agent");
      secopsRequired = true;
      reasons.push(`MCP/WebMCP surface (${f}) -> Tier 3 + mcp-seo-geo-agent + secops`);
    }

    // SEO / GEO / ASO artifacts and routing controls -> Tier 2 + specialist; public render paths -> QA smoke flag only
    if (
      /(^|\/)(seo|geo|aso|fastlane)(\/|\.|$)/.test(lower) ||
      /(robots\.txt|sitemap.*\.xml|llms(-full)?\.txt|manifest\.json|assetlinks\.json|apple-app-site-association)$/.test(
        lower
      ) ||
      SEO_ROUTING_PATH_REGEX.test(lower)
    ) {
      riskNum = Math.max(riskNum, 2);
      specialists.add("mcp-seo-geo-agent");
      seoRegressionCheck = true;
      reasons.push(`SEO/ASO/routing-control path (${f}) -> mcp-seo-geo-agent + seoRegressionCheck`);
    } else if (PUBLIC_RENDER_PATH_REGEX.test(lower) && !isDoc) {
      seoRegressionCheck = true;
      reasons.push(`Public render path (${f}) -> seoRegressionCheck (no specialist)`);
    }

    // DevOps / K8s / Docker / CI-CD / Cloudflare triggers
    if (
      /(^|\/)(\.github\/workflows|k8s|kubernetes|helm|charts|terraform|infra|deploy|cloudflare|nginx|otel|prometheus)(\/|\.|$)/.test(
        lower
      ) ||
      /(dockerfile|docker-compose|wrangler\.toml|Jenkinsfile)/i.test(f)
    ) {
      riskNum = Math.max(riskNum, 2);
      specialists.add("devops-k8s-cloudflare-sre");
      reasons.push(`Infra/CI/Container path (${f}) -> devops-k8s-cloudflare-sre`);
    }

    // Inspect file content (if exists on disk) for sinks or financial/auth/tenancy identifiers
    const absPath = join(cwd, f);
    if (existsSync(absPath)) {
      try {
        const st = statSync(absPath);
        if (st.isFile() && st.size < 512 * 1024) {
          const buf = readFileSync(absPath);
          if (!buf.includes(0)) {
            const content = buf.toString("utf8");
            if (UI_SINK_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 2);
              reasons.push(`Untrusted input/execution sink detected in ${f} -> secopsRequired`);
            }
            if (UI_AGENT_BRIDGE_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 2);
              specialists.add("mcp-seo-geo-agent");
              specialists.add("cross-platform-ui");
              reasons.push(
                `UI agent bridge (UI SDK agent / WebMCP modelContext) in ${f} -> Tier 2 + mcp-seo-geo-agent + cross-platform-ui + secops`
              );
            }
            if (SEO_METADATA_REGEX.test(content)) {
              riskNum = Math.max(riskNum, 2);
              specialists.add("mcp-seo-geo-agent");
              seoRegressionCheck = true;
              reasons.push(`SEO metadata/canonical/hreflang/JSON-LD emitted in ${f} -> mcp-seo-geo-agent`);
            }
            if (HARD_SECURITY_FINTECH_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 3);
              specialists.add("core-backend-fintech");
              reasons.push(
                `Hard FinTech/Auth/Tenancy/Concurrency symbols detected in ${f} -> Tier 3 + core-backend-fintech + secops`
              );
            } else if (!isPureUiPresentationPath && SOFT_FINTECH_AUTH_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 3);
              specialists.add("core-backend-fintech");
              reasons.push(
                `Financial/Auth/Tenancy symbols in non-presentation path (${f}) -> Tier 3 + core-backend-fintech + secops`
              );
            } else if (isPureUiPresentationPath && SOFT_FINTECH_AUTH_REGEX.test(content)) {
              reasons.push(
                `Pure UI presentation path (${f}) suppressed false-positive Tier 3 escalation on display terms`
              );
            }
          }
        }
      } catch (err) {
        failClosed("ROUTE_FILE_READ_ERROR", {
          file: f,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  if (riskNum >= 3) {
    secopsRequired = true;
  }

  const specList = Array.from(specialists);
  const riskFloor = `Tier ${riskNum}`;
  const directPlanAllowed = riskNum <= 2 && specList.length === 0;

  console.log(
    JSON.stringify({
      riskFloor,
      SPECIALISTS: specList.length === 0 ? "NONE" : specList,
      directPlanAllowed,
      secopsRequired,
      warRoomRequired,
      seoRegressionCheck,
      parallelQaSecopsAllowed: riskNum <= 2,
      singleSessionWorkerAllowed: riskNum <= 2,
      note: "Mechanical path/content floor only; orchestrator MUST elevate tier/specialists if business semantics touch money, auth, tenancy, or concurrency under neutral filenames.",
      reasons,
    })
  );
}

async function detectHybridOllamaWarning(cwd) {
  let usesOllama = false;
  const opencodePath = join(cwd, "opencode.json");
  let ollamaBase = "http://127.0.0.1:11434";

  if (existsSync(opencodePath)) {
    try {
      const cfg = JSON.parse(readFileSync(opencodePath, "utf8"));
      const apiBase = cfg?.provider?.ollama?.options?.baseURL;
      if (typeof apiBase === "string" && apiBase.length > 0) {
        ollamaBase = apiBase.replace(/\/v1\/?$/, "");
      }
      for (const agentCfg of Object.values(cfg?.agents || {})) {
        if (String(agentCfg?.model || "").startsWith("ollama/")) {
          usesOllama = true;
        }
      }
    } catch { }
  }

  const mcpPath = join(cwd, ".opencode", "agents", "mcp-seo-geo-agent.md");
  if (!usesOllama && existsSync(mcpPath)) {
    try {
      const raw = readFileSync(mcpPath, "utf8");
      if (/^model:\s*ollama\//m.test(raw)) {
        usesOllama = true;
      }
    } catch { }
  }

  if (!usesOllama) return null;

  try {
    const res = await fetch(`${ollamaBase}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(600),
    });
    if (!res.ok) {
      return `HYBRID_OLLAMA_OFFLINE (HTTP ${res.status}): Run 'node .opencode/scripts/factory-mode.mjs cloud' or start Ollama.`;
    }
    return null;
  } catch {
    return "HYBRID_OLLAMA_OFFLINE: Run 'node .opencode/scripts/factory-mode.mjs cloud' or start Ollama.";
  }
}

async function cmdMap(cwd) {
  const ignoreDirs = new Set([
    ".git", "node_modules", "target", "dist", "build", ".next",
    ".nuxt", ".turbo", ".venv", "venv", "__pycache__", ".gradle",
    ".idea", ".vscode", ".worktrees", ".orchestrator",
  ]);

  const topEntries = [];
  for (const entry of readdirSync(cwd, { withFileTypes: true })) {
    if (ignoreDirs.has(entry.name)) continue;
    if (entry.isDirectory()) {
      const children = [];
      try {
        for (const sub of readdirSync(join(cwd, entry.name), { withFileTypes: true })) {
          if (!ignoreDirs.has(sub.name)) {
            children.push(sub.isDirectory() ? `${sub.name}/` : sub.name);
          }
        }
      } catch { }
      topEntries.push(`- \`${entry.name}/\` (${children.slice(0, 12).join(", ")})`);
    } else {
      topEntries.push(`- \`${entry.name}\``);
    }
  }

  const manifests = [];
  for (const m of ["package.json", "pnpm-workspace.yaml", "Cargo.toml", "pyproject.toml", "go.mod", "pubspec.yaml"]) {
    const p = join(cwd, m);
    if (existsSync(p)) {
      manifests.push(m);
    }
  }

  let scriptsSummary = "";
  const pkgPath = join(cwd, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      if (pkg.scripts) {
        scriptsSummary = Object.entries(pkg.scripts)
          .map(([k, v]) => `  - \`pnpm ${k}\`: \`${v}\``)
          .join("\n");
      }
    } catch { }
  }

  const govFiles = [
    "ARCHITECTURE_LOCK.md",
    "STACK_AND_PATTERNS_MATRIX.md",
    "DATA_TOPOLOGY.md",
    "DESIGN.md",
    "PRODUCT.md",
    "SECURITY_EVIDENCE_MATRIX.md",
  ].filter((f) => existsSync(join(cwd, f)));

  const content = [
    "# Repository Map (Auto-Generated by `factory-gate.mjs map`)",
    `> Generated: ${new Date().toISOString()}`,
    "",
    "## 1. Detected Manifests & Governance",
    `- **Manifests:** ${manifests.length ? manifests.map((m) => `\`${m}\``).join(", ") : "None at root"}`,
    `- **Governance Files:** ${govFiles.length ? govFiles.map((g) => `\`${g}\``).join(", ") : "Unlocked (Stage 1A / Mode 0)"}`,
    "",
    "## 2. Top-Level Directory Layout",
    ...topEntries,
    ...(scriptsSummary ? ["", "## 3. Root Package Scripts", scriptsSummary] : []),
    "",
  ].join("\n");

  const outDir = join(cwd, ".orchestrator");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "REPO_MAP.md");
  writeFileSync(outPath, content, "utf8");

  const runtimeWarning = await detectHybridOllamaWarning(cwd);
  const payload = {
    status: "OK",
    path: ".orchestrator/REPO_MAP.md",
    entries: topEntries.length,
    ...(runtimeWarning ? { runtimeWarning } : {}),
  };
  console.log(JSON.stringify(payload));
}

function walkWorkspaceFiles(cwd) {
  const skipDirs = new Set([
    ".git", ".opencode", ".orchestrator", ".worktrees", "artifacts",
    "node_modules", "target", "dist", "build", ".next", ".nuxt",
    ".turbo", ".venv", "venv", "__pycache__", ".gradle", ".idea", ".vscode",
  ]);
  const allowedExts = new Set([
    ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
    ".py", ".rs", ".go", ".kt", ".java", ".swift", ".dart", ".sql", ".json", ".yaml", ".yml",
  ]);

  const files = [];
  function walk(dirRel) {
    const absDir = dirRel ? join(cwd, dirRel) : cwd;
    let entries;
    try {
      entries = readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (skipDirs.has(entry.name)) continue;
      const rel = dirRel ? `${dirRel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(rel);
      } else if (entry.isFile()) {
        const ext = extname(entry.name).toLowerCase();
        if (!allowedExts.has(ext)) continue;
        if (isSecretFile(rel)) continue;
        try {
          const st = statSync(join(cwd, rel));
          if (st.size <= 256 * 1024) {
            files.push(toPosix(rel));
          }
        } catch { }
      }
    }
  }
  walk("");
  return files;
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

async function fetchOllamaEmbeddingsBatch(baseURL, model, inputs, timeoutMs = 800) {
  if (!Array.isArray(inputs) || inputs.length === 0) return [];
  const base = baseURL.replace(/\/$/, "");
  const cleanInputs = inputs.map((s) => String(s).slice(0, 2000));
  const effectiveTimeout = Math.max(timeoutMs, 1500);

  // 1. Try modern batch /api/embed endpoint
  try {
    const res = await fetch(`${base}/api/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: cleanInputs }),
      signal: AbortSignal.timeout(effectiveTimeout),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.embeddings) && data.embeddings.length === cleanInputs.length) {
        return data.embeddings;
      }
    } else if (res.status !== 404 && res.status !== 405) {
      return null;
    }
  } catch {
    return null;
  }

  // 2. Legacy Ollama fallback (/api/embeddings one-by-one)
  const out = [];
  for (const prompt of cleanInputs) {
    try {
      const res = await fetch(`${base}/api/embeddings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!Array.isArray(data?.embedding)) return null;
      out.push(data.embedding);
    } catch {
      return null;
    }
  }
  return out;
}

function fileStem(relPath) {
  const b = basename(relPath);
  return b.replace(/\.(test|spec)\.[^.]+$/, "").replace(/\.[^.]+$/, "").toLowerCase();
}

async function cmdImpact(cwd, targets) {
  if (!targets || targets.length === 0) {
    failClosed("NO_TARGETS_PROVIDED_FOR_IMPACT");
  }

  const allFiles = walkWorkspaceFiles(cwd);
  const normTargets = targets.map((t) => toPosix(t));
  const targetStems = new Set(
    normTargets
      .flatMap((t) => [fileStem(t), ...t.toLowerCase().split(/[\/._-]+/)])
      .filter((s) => s.length >= 3)
  );

  const testScores = new Map();
  const sourceScores = new Map();

  for (const f of allFiles) {
    const isTest = matchesAny(f, QA_TEST_PATTERNS);
    const lower = f.toLowerCase();
    const stem = fileStem(f);
    let score = 0;

    if (normTargets.includes(f)) {
      score += 100;
    }
    if (targetStems.has(stem)) {
      score += 20;
    }
    for (const token of targetStems) {
      if (lower.includes(token)) score += 6;
    }

    // Light import-graph & content token scan
    try {
      const content = readFileSync(join(cwd, f), "utf8");
      for (const token of targetStems) {
        const importRe = new RegExp(`(?:from|import|require)\\s*\\(?['"\`][^'"\`]*${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^'"\`]*['"\`]`, "i");
        if (importRe.test(content)) {
          score += 15;
        } else if (content.toLowerCase().includes(token)) {
          score += 3;
        }
      }
    } catch { }

    if (score > 0) {
      if (isTest) testScores.set(f, score);
      else sourceScores.set(f, score);
    }
  }

  // Optional semantic boost via local embeddinggemma-2 when mode is hybrid/ollama-embed
  let impactMode = "lexical-import-graph";
  const stateDir = join(cwd, ".orchestrator", "state");
  const modeStatePath = join(stateDir, "mode-state.json");
  const profilesPath = join(cwd, ".opencode", "profiles.json");
  let semanticEnabled = false;
  let ollamaBase = "http://127.0.0.1:11434";
  let embedModel = "embeddinggemma-2:latest";
  let embedTimeoutMs = 800;

  if (existsSync(modeStatePath)) {
    try {
      const ms = JSON.parse(readFileSync(modeStatePath, "utf8"));
      semanticEnabled = ms?.semanticMode === "ollama-embed";
    } catch { }
  }
  if (existsSync(profilesPath)) {
    try {
      const prof = JSON.parse(readFileSync(profilesPath, "utf8"));
      ollamaBase = prof?.ollama?.baseURL || ollamaBase;
      embedModel = prof?.ollama?.embedModel || embedModel;
      embedTimeoutMs = prof?.ollama?.embedTimeoutMs || embedTimeoutMs;
    } catch { }
  }

  const MAX_SEMANTIC_CANDIDATES = 80;
  if (semanticEnabled && allFiles.length > 0) {
    const queryTextParts = [];
    for (const t of normTargets) {
      const abs = join(cwd, t);
      if (existsSync(abs) && statSync(abs).isFile()) {
        queryTextParts.push(`${t}\n${readFileSync(abs, "utf8").slice(0, 1500)}`);
      } else {
        queryTextParts.push(t);
      }
    }
    const queryRes = await fetchOllamaEmbeddingsBatch(
      ollamaBase,
      embedModel,
      [queryTextParts.join("\n---\n")],
      embedTimeoutMs
    );
    const queryVec = queryRes?.[0] || null;
    if (queryVec) {
      impactMode = "ollama-embed";
      const indexPath = join(stateDir, "semantic-index.json");
      let indexCache = {};
      if (existsSync(indexPath)) {
        try {
          indexCache = JSON.parse(readFileSync(indexPath, "utf8"));
        } catch { }
      }
      let cacheUpdated = false;

      // Select bounded candidate set so large monorepos stay fast without a hard file-count cutoff
      let candidates;
      if (allFiles.length <= MAX_SEMANTIC_CANDIDATES) {
        candidates = allFiles;
      } else {
        const combined = [...sourceScores.entries(), ...testScores.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 60)
          .map(([f]) => f);
        const candidateSet = new Set(combined);
        for (const f of allFiles) {
          if (candidateSet.size >= MAX_SEMANTIC_CANDIDATES) break;
          if (
            matchesAny(f, QA_TEST_PATTERNS) ||
            /(^|\/)(shared-contracts|contracts|schemas?)(\/|$)/i.test(f)
          ) {
            candidateSet.add(f);
          }
        }
        for (const f of allFiles) {
          if (candidateSet.size >= MAX_SEMANTIC_CANDIDATES) break;
          candidateSet.add(f);
        }
        candidates = Array.from(candidateSet);
      }

      const fileVecs = new Map();
      const missingBatch = [];
      for (const f of candidates) {
        try {
          const text = readFileSync(join(cwd, f), "utf8");
          const hash = sha256(text);
          if (indexCache[f]?.hash === hash && Array.isArray(indexCache[f]?.vec)) {
            fileVecs.set(f, indexCache[f].vec);
          } else {
            missingBatch.push({ f, hash, prompt: `${f}\n${text.slice(0, 2000)}` });
          }
        } catch { }
      }

      const BATCH_SIZE = 16;
      for (let i = 0; i < missingBatch.length; i += BATCH_SIZE) {
        const slice = missingBatch.slice(i, i + BATCH_SIZE);
        const vecs = await fetchOllamaEmbeddingsBatch(
          ollamaBase,
          embedModel,
          slice.map((item) => item.prompt),
          embedTimeoutMs
        );
        if (!vecs) {
          impactMode = "lexical-fallback";
          break;
        }
        for (let j = 0; j < slice.length; j++) {
          const item = slice[j];
          const vec = vecs[j];
          if (Array.isArray(vec)) {
            fileVecs.set(item.f, vec);
            indexCache[item.f] = { hash: item.hash, vec };
            cacheUpdated = true;
          }
        }
      }

      for (const [f, vec] of fileVecs.entries()) {
        const sim = cosineSimilarity(queryVec, vec);
        if (sim > 0.35) {
          const boost = Math.round(sim * 25);
          if (matchesAny(f, QA_TEST_PATTERNS)) {
            testScores.set(f, (testScores.get(f) || 0) + boost);
          } else {
            sourceScores.set(f, (sourceScores.get(f) || 0) + boost);
          }
        }
      }

      // Prune deleted files and cap cache size at 500 entries
      const liveSet = new Set(allFiles);
      for (const cachedFile of Object.keys(indexCache)) {
        if (!liveSet.has(cachedFile)) {
          delete indexCache[cachedFile];
          cacheUpdated = true;
        }
      }
      const cacheKeys = Object.keys(indexCache);
      if (cacheKeys.length > 500) {
        for (const k of cacheKeys.slice(0, cacheKeys.length - 500)) {
          delete indexCache[k];
        }
        cacheUpdated = true;
      }

      if (cacheUpdated) {
        mkdirSync(stateDir, { recursive: true });
        writeFileSync(indexPath, JSON.stringify(indexCache), "utf8");
      }
    } else {
      impactMode = "lexical-fallback";
    }
  }

  const impactedSourceFiles = Array.from(sourceScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([f]) => f);

  const impactedTestFiles = Array.from(testScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([f]) => f);

  console.log(
    JSON.stringify({
      status: "OK",
      mode: impactMode,
      targetFiles: normTargets,
      impactedSourceFiles,
      impactedTestFiles,
    })
  );
}

function isQaFingerprintExcluded(filePath) {
  const norm = toPosix(filePath);
  if (
    norm.startsWith("artifacts/qa-reports/") ||
    norm.startsWith("artifacts/secops-reports/") ||
    norm.startsWith(".orchestrator/state/") ||
    norm === "SECURITY_EVIDENCE_MATRIX.md"
  ) {
    return true;
  }
  if (isSecretFile(norm)) {
    return true;
  }
  return false;
}

function getNonSecretDirtyFingerprint(cwd) {
  const head = runGit(["rev-parse", "HEAD"], cwd).trim();
  const baseRevision =
    tryGit(["merge-base", "HEAD", "origin/master"], cwd) ||
    tryGit(["merge-base", "HEAD", "origin/main"], cwd) ||
    head;

  const diffWorkFiles = runGit(["diff", "--name-only", "HEAD"], cwd).split(/\r?\n/);
  const diffStagedFiles = runGit(["diff", "--cached", "--name-only", "HEAD"], cwd).split(/\r?\n/);
  const trackedFiles = Array.from(
    new Set(
      [...diffWorkFiles, ...diffStagedFiles]
        .map((s) => toPosix(s.trim()))
        .filter((s) => s.length > 0 && !isQaFingerprintExcluded(s))
    )
  ).sort();

  const trackedParts = [];
  for (const f of trackedFiles) {
    const patchWork = runGit(["diff", "HEAD", "--", f], cwd);
    const patchStaged = runGit(["diff", "--cached", "HEAD", "--", f], cwd);
    trackedParts.push(`T:${f}:${sha256(`${patchWork}\n---STAGED---\n${patchStaged}`)}`);
  }

  const untrackedFiles = runGit(["ls-files", "--others", "--exclude-standard"], cwd)
    .split(/\r?\n/)
    .map((s) => toPosix(s.trim()))
    .filter((s) => s.length > 0 && !isQaFingerprintExcluded(s))
    .sort();

  const untrackedParts = [];
  for (const f of untrackedFiles) {
    const abs = join(cwd, f);
    try {
      const st = statSync(abs);
      if (st.isFile()) {
        untrackedParts.push(`U:${f}:${sha256(readFileSync(abs))}`);
      }
    } catch {
      untrackedParts.push(`U:${f}:MISSING`);
    }
  }

  const fingerprint = sha256(`${head}\n${trackedParts.join("\n")}\n${untrackedParts.join("\n")}`);
  return { head, baseRevision, fingerprint };
}

function stripAnsi(str) {
  return String(str || "").replace(/\x1b\[[0-9;]*[A-Za-z]/g, "");
}

function parseTestCounts(output) {
  const clean = stripAnsi(output);
  let passed = 0;
  let failed = 0;
  let skipped = 0;
  let matched = false;

  // 1. Cargo test: sum all `test result:` summary lines (counts `ignored` as skipped)
  const cargoRe = /test result:\s+\w+\.\s+(\d+)\s+passed;\s+(\d+)\s+failed;\s+(\d+)\s+ignored;/gi;
  const cargoMatches = Array.from(clean.matchAll(cargoRe));
  if (cargoMatches.length > 0) {
    matched = true;
    for (const m of cargoMatches) {
      passed += Number(m[1] || 0);
      failed += Number(m[2] || 0);
      skipped += Number(m[3] || 0);
    }
  }

  // 2. Node built-in test runner (`node --test`): `# pass N`, `# fail N`, `# skipped N`
  if (!matched) {
    const nodePass = clean.match(/^#\s+pass\s+(\d+)/im);
    const nodeFail = clean.match(/^#\s+fail\s+(\d+)/im);
    const nodeSkip = clean.match(/^#\s+skipped\s+(\d+)/im);
    if (nodePass || nodeFail || nodeSkip) {
      matched = true;
      passed = Number(nodePass?.[1] || 0);
      failed = Number(nodeFail?.[1] || 0);
      skipped = Number(nodeSkip?.[1] || 0);
    }
  }

  // 3. Vitest / Jest summary line (`Tests  1 failed | 4 passed | 1 skipped` or `Tests: 1 failed, 4 passed, 5 total`)
  if (!matched) {
    const vitestJestLine = clean.match(/^\s*Tests:?\s+([^\r\n]+)/im);
    if (vitestJestLine) {
      const line = vitestJestLine[1];
      const fM = line.match(/(\d+)\s+failed/i);
      const pM = line.match(/(\d+)\s+passed/i);
      const sM = line.match(/(\d+)\s+(?:skipped|pending|todo)/i);
      if (fM || pM || sM) {
        matched = true;
        failed = Number(fM?.[1] || 0);
        passed = Number(pM?.[1] || 0);
        skipped = Number(sM?.[1] || 0);
      }
    }
  }

  // 4. XCTest: `Executed 12 tests, with 1 failure`
  if (!matched) {
    const xcMatch = clean.match(/Executed\s+(\d+)\s+tests?,\s+with\s+(\d+)\s+failures?/i);
    if (xcMatch) {
      matched = true;
      const total = Number(xcMatch[1] || 0);
      failed = Number(xcMatch[2] || 0);
      passed = Math.max(0, total - failed);
    }
  }

  // 5. Go test (`--- PASS:` / `--- FAIL:` / `--- SKIP:` or package-level `ok` / `FAIL`)
  if (!matched) {
    const goCasePass = (clean.match(/^---\s+PASS:/gm) || []).length;
    const goCaseFail = (clean.match(/^---\s+FAIL:/gm) || []).length;
    const goCaseSkip = (clean.match(/^---\s+SKIP:/gm) || []).length;
    if (goCasePass + goCaseFail + goCaseSkip > 0) {
      matched = true;
      passed = goCasePass;
      failed = goCaseFail;
      skipped = goCaseSkip;
    } else {
      const goPkgOk = (clean.match(/^ok\s+\S+/gm) || []).length;
      const goPkgFail = (clean.match(/^FAIL\s+\S+/gm) || []).length;
      if (goPkgOk + goPkgFail > 0) {
        matched = true;
        passed = goPkgOk;
        failed = goPkgFail;
      }
    }
  }

  // 6. Generic fallback (Pytest, Playwright, Flutter, Elixir ExUnit, etc.)
  if (!matched) {
    const pMatch = clean.match(/(\d+)\s+passed/i);
    const fMatch = clean.match(/(\d+)\s+failed/i);
    const sMatch = clean.match(/(\d+)\s+(?:skipped|ignored|pending)/i);
    if (pMatch) passed = Number(pMatch[1]);
    if (fMatch) failed = Number(fMatch[1]);
    if (sMatch) skipped = Number(sMatch[1]);
  }

  const uniqueExecuted = passed + failed + skipped;
  return {
    unique_tests_executed: uniqueExecuted,
    passed,
    failed,
    flaky: 0,
    skipped,
    not_run: 0,
    timed_out: 0,
    total_execution_attempts: uniqueExecuted > 0 ? 1 : 0,
  };
}

function extractCompactSummary(output, exitCode, timedOut, maxLines = 40) {
  const lines = output.split(/\r?\n/).map((l) => l.trimEnd());
  if (lines.length <= maxLines) {
    return lines.filter((l, i, arr) => l.length > 0 || (i > 0 && arr[i - 1].length > 0));
  }

  const selected = [];
  const seen = new Set();
  const addLine = (idx) => {
    if (idx >= 0 && idx < lines.length && !seen.has(idx) && selected.length < maxLines) {
      seen.add(idx);
      selected.push(lines[idx]);
    }
  };

  if (timedOut || exitCode !== 0) {
    const errorMatcher = /(FAIL|ERROR|AssertionError|Expected:|Received:|Traceback|Exception|panic:|thread '.*' panicked|TypeError:|ReferenceError:|SyntaxError:|×|✕)/;
    for (let i = 0; i < lines.length && selected.length < maxLines - 8; i++) {
      if (errorMatcher.test(lines[i])) {
        addLine(i - 1);
        addLine(i);
        addLine(i + 1);
        addLine(i + 2);
      }
    }
  }

  // Always preserve trailing summary lines
  const tailStart = Math.max(0, lines.length - 12);
  for (let i = tailStart; i < lines.length && selected.length < maxLines; i++) {
    addLine(i);
  }

  if (selected.length === 0) {
    return lines.slice(-maxLines);
  }
  return selected.slice(0, maxLines);
}

function sanitizeSegment(val) {
  return String(val || "").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^-+|-+$/g, "") || "default";
}

function cmdQaRun(cwd, opts) {
  if (!opts.task) failClosed("MISSING_QA_TASK_ID", { usage: "--task <task-id> --cmd \"<command>\"" });
  if (!opts.cmd) failClosed("MISSING_QA_COMMAND", { usage: "--task <task-id> --cmd \"<command>\"" });

  const taskId = sanitizeSegment(opts.task);
  const runId = sanitizeSegment(
    opts.runId || `RUN-${new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14)}`
  );
  const tierNum = Math.min(4, Math.max(0, Number.isFinite(Number(opts.tier)) ? Number(opts.tier) : 2));
  const timeoutSec = Math.min(900, Math.max(5, Number.isFinite(Number(opts.timeout)) ? Number(opts.timeout) : 120));

  const preState = getNonSecretDirtyFingerprint(cwd);
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  const shellBin = process.platform === "win32" ? "cmd.exe" : "sh";
  const shellArgs = process.platform === "win32" ? ["/d", "/s", "/c", opts.cmd] : ["-c", opts.cmd];

  const proc = spawnSync(shellBin, shellArgs, {
    cwd,
    encoding: "utf8",
    timeout: timeoutSec * 1000,
    maxBuffer: 16 * 1024 * 1024,
  });

  const elapsedSeconds = Math.max(0, Math.round((Date.now() - t0) / 1000));
  const completedAt = new Date().toISOString();
  const postState = getNonSecretDirtyFingerprint(cwd);
  const stable = preState.fingerprint === postState.fingerprint;

  const timedOut = Boolean(proc.error && proc.error.code === "ETIMEDOUT");
  const exitCode = typeof proc.status === "number" ? proc.status : timedOut ? 124 : 1;
  const combinedLog = [
    `# Command: ${opts.cmd}`,
    `# ExitCode: ${exitCode}${timedOut ? " (ETIMEDOUT)" : ""}`,
    "--- STDOUT ---",
    proc.stdout || "",
    "--- STDERR ---",
    proc.stderr || "",
  ].join("\n");

  let primaryStatus = "PASS";
  const secondaryConditions = [];
  if (!stable) primaryStatus = "STALE";
  else if (timedOut) primaryStatus = "TIMEOUT";
  else if (exitCode !== 0) primaryStatus = "FAIL";

  const rawCombinedOutput = `${proc.stdout || ""}\n${proc.stderr || ""}`;
  const cleanCombinedOutput = stripAnsi(rawCombinedOutput);
  const counts = parseTestCounts(rawCombinedOutput);
  if (timedOut) counts.timed_out = Math.max(1, counts.timed_out);

  const explicitZeroTests =
    /\b(no tests ran|collected 0 items|no test files found|0 tests? executed|0 tests? run|0 passed)\b/i.test(
      cleanCombinedOutput
    );

  let confidence = primaryStatus === "PASS" ? "high" : "medium";
  let confidenceRationale =
    primaryStatus === "PASS"
      ? "All executed checks in the declared command passed on a stable workspace state."
      : `Runner exited with status=${primaryStatus} (code=${exitCode}); inspect summaryLines or raw.log.`;
  const failures =
    primaryStatus === "FAIL" || primaryStatus === "TIMEOUT"
      ? [
        {
          classification: timedOut ? "environment_infrastructure" : "current_regression",
          summary: "",
        },
      ]
      : [];

  if (primaryStatus === "PASS" && tierNum >= 2 && counts.unique_tests_executed === 0 && !opts.allowZeroTests) {
    if (explicitZeroTests) {
      primaryStatus = "FAIL";
      secondaryConditions.push("zero_tests_executed");
      confidence = "low";
      confidenceRationale =
        "Exit code 0 with 0 tests executed violates Functional Test Assurance Policy §7.";
      failures.push({
        classification: "test_defect",
        summary: "Exit code 0 with 0 tests executed violates Functional Test Assurance Policy §7.",
      });
    } else {
      primaryStatus = "PARTIAL";
      secondaryConditions.push("unparsed_or_zero_test_count");
      confidence = "low";
      confidenceRationale =
        "Runner exited 0 on Tier >= 2, but 0 executed tests were parsed from output; inspect raw.log or pass --allow-zero-tests for non-test static checks.";
    }
  }

  const reportDirRel = toPosix(join("artifacts", "qa-reports", taskId, runId));
  const reportDirAbs = join(cwd, reportDirRel);
  mkdirSync(reportDirAbs, { recursive: true });

  const rawLogRel = `${reportDirRel}/raw.log`;
  const reportRel = `${reportDirRel}/report.json`;
  writeFileSync(join(cwd, rawLogRel), combinedLog, "utf8");

  const summaryLines = extractCompactSummary(cleanCombinedOutput, exitCode, timedOut, 40);
  if (failures.length > 0 && !failures[0].summary) {
    failures[0].summary = summaryLines.slice(0, 10).join("\n");
  }

  const report = {
    schema_version: "1.0",
    task_id: taskId,
    run_id: runId,
    status: primaryStatus,
    secondary_conditions: secondaryConditions,
    started_at: startedAt,
    completed_at: completedAt,
    tested_state: {
      revision: postState.head,
      base_revision: postState.baseRevision,
      dirty_state_fingerprint: postState.fingerprint,
      fingerprint_scope: ["workspace-non-secret"],
      stable,
    },
    environments: [
      {
        platform: `${process.platform}-${process.arch}`,
        runtime: `node-${process.version}`,
        services: [],
      },
    ],
    scope: {
      risk_tier: `Tier ${tierNum}`,
      changed_functionalities: [],
      impacted_areas: [],
      required_checks: [opts.cmd],
      selection_rationale: "Executed via deterministic factory-gate.mjs qa-run wrapper",
      excluded_areas: [],
      incomplete_required_checks: [],
    },
    traceability: [],
    test_changes: { created: [], updated: [], removed: [] },
    static_checks: [],
    commands_executed: [
      {
        command: opts.cmd,
        exit_code: exitCode,
        timed_out: timedOut,
        elapsed_seconds: elapsedSeconds,
      },
    ],
    test_results: counts,
    coverage: {
      available: false,
      metric: "lines",
      unit: "percent",
      scope: "changed_files",
      comparable: false,
      before: null,
      after: null,
      delta: null,
      notes: "Run coverage explicitly when required by Tier 3/4.",
    },
    failures,
    pre_existing_failures: [],
    flaky_tests: [],
    coverage_gaps: [],
    resource_usage: {
      elapsed_seconds: elapsedSeconds,
      budget_seconds: timeoutSec,
      artifact_bytes: Buffer.byteLength(combinedLog, "utf8"),
      limitations: [],
    },
    cleanup: { completed: true, remaining_resources: [] },
    artifacts: [rawLogRel],
    report_detail: {
      mode: tierNum <= 2 ? "compact" : "full",
      evidence_shortened: true,
      omitted_counts: { raw_log_path: rawLogRel },
    },
    delivery: {
      destination: reportRel,
      state: "written_and_verified",
    },
    confidence,
    confidence_rationale: confidenceRationale,
    manager_action_required: primaryStatus === "STALE",
    recommended_manager_actions: [],
  };

  writeFileSync(join(cwd, reportRel), `${JSON.stringify(report, null, 2)}\n`, "utf8");

  console.log(
    JSON.stringify({
      status: primaryStatus,
      ...(secondaryConditions.length > 0 ? { secondaryConditions } : {}),
      stable,
      exitCode,
      elapsedSeconds,
      testResults: counts,
      reportPath: reportRel,
      rawLogPath: rawLogRel,
      summaryLines,
    })
  );
}

async function main() {
  const args = process.argv.slice(2);
  const sub = args[0];
  let cwd = process.cwd();
  let id = "latest";
  let resetDiff = false;
  const qaOpts = {};
  const rest = [];

  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--dir" && args[i + 1]) {
      cwd = resolve(args[++i]);
    } else if (args[i] === "--id" && args[i + 1]) {
      id = args[++i];
    } else if (args[i] === "--reset-diff") {
      resetDiff = true;
    } else if (args[i] === "--task" && args[i + 1]) {
      qaOpts.task = args[++i];
    } else if (args[i] === "--cmd" && args[i + 1]) {
      qaOpts.cmd = args[++i];
    } else if (args[i] === "--tier" && args[i + 1]) {
      qaOpts.tier = args[++i];
    } else if (args[i] === "--timeout" && args[i + 1]) {
      qaOpts.timeout = args[++i];
    } else if (args[i] === "--run-id" && args[i + 1]) {
      qaOpts.runId = args[++i];
    } else if (args[i] === "--allow-zero-tests") {
      qaOpts.allowZeroTests = true;
    } else {
      rest.push(args[i]);
    }
  }

  if (sub === "snapshot") {
    cmdSnapshot(cwd, id, { resetDiff });
  } else if (sub === "verify") {
    const agent = rest[0];
    if (!agent) {
      failClosed("MISSING_AGENT_ID");
    }
    cmdVerify(cwd, agent, id);
  } else if (sub === "route") {
    cmdRoute(cwd, rest);
  } else if (sub === "map") {
    await cmdMap(cwd);
  } else if (sub === "impact") {
    await cmdImpact(cwd, rest);
  } else if (sub === "qa-run") {
    cmdQaRun(cwd, qaOpts);
  } else {
    failClosed("UNKNOWN_SUBCOMMAND", { subcommand: sub });
  }
}

main().catch((err) => {
  failClosed("UNHANDLED_ERROR", { message: err instanceof Error ? err.message : String(err) });
});
