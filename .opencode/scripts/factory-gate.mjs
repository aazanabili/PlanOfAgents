#!/usr/bin/env node
/**
 * OpenCode Autonomous Software Factory — Deterministic Gate, Router & Repo Map
 * Zero external dependencies. Works identically on Windows, Linux, and macOS.
 *
 * Subcommands:
 *   node .opencode/scripts/factory-gate.mjs snapshot [--dir <path>] [--id <id>]
 *   node .opencode/scripts/factory-gate.mjs verify <agent-id> [--dir <path>] [--id <id>]
 *   node .opencode/scripts/factory-gate.mjs route <file1> [file2 ...]
 *   node .opencode/scripts/factory-gate.mjs map [--dir <path>]
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, posix, relative, resolve } from "node:path";

function toPosix(p) {
  return p.replace(/\\/g, "/").replace(/^\.\//, "");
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
    return "";
  }
}

function sha256(content) {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function globToRegex(pattern) {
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
  return new RegExp(re);
}

function matchesAny(filePath, patterns) {
  const norm = toPosix(filePath);
  return patterns.some((p) => globToRegex(p).test(norm));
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
  "vitest.config.*", "playwright.config.*", "jest.config.*", "jest.setup.*",
  "__snapshots__/*", "*/__snapshots__/*", "*.snap",
  "fixtures/*", "*/fixtures/*",
];

const WORKER_DENIED_TEST_EXTRA = ["*Tests/*", "*UITests/*"];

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
  ".env", ".env.*", "*.env", "*.env.*",
  "*.pem", "*.key", "*.jks", "*.keystore", "*.p8", "*.p12", "*.pfx",
  "*.mobileprovision", "*id_rsa*", "*id_ed25519*", "*.npmrc", "*secrets/*",
];

const ALLOWED_ENV_TEMPLATES = [
  ".env.example", "*.env.example", ".env.template", "*.env.template",
];

function isOwnedByAgent(agent, filePath) {
  const norm = toPosix(filePath);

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
    if (matchesAny(norm, ALLOWED_ENV_TEMPLATES)) return true;
    if (matchesAny(norm, SECRET_PATTERNS)) return false;
    if (matchesAny(norm, GOVERNANCE_PATTERNS)) return false;
    if (matchesAny(norm, QA_TEST_PATTERNS)) return false;
    if (matchesAny(norm, WORKER_DENIED_TEST_EXTRA)) return false;
    return true;
  }

  return false;
}

function getTreeState(cwd) {
  const head = runGit(["rev-parse", "HEAD"], cwd).trim();
  const untrackedRaw = runGit(["ls-files", "--others", "--exclude-standard"], cwd);
  const untracked = untrackedRaw
    .split(/\r?\n/)
    .map((s) => toPosix(s.trim()))
    .filter((s) => s.length > 0 && !s.startsWith(".orchestrator/state/"));

  const diffNamesWork = runGit(["diff", "--name-only", "HEAD"], cwd);
  const diffNamesStaged = runGit(["diff", "--cached", "--name-only", "HEAD"], cwd);
  const diffFiles = Array.from(
    new Set(
      `${diffNamesWork}\n${diffNamesStaged}`
        .split(/\r?\n/)
        .map((s) => toPosix(s.trim()))
        .filter((s) => s.length > 0 && !s.startsWith(".orchestrator/state/"))
    )
  );

  const trackedDiffHashes = {};
  for (const f of diffFiles) {
    const patchWork = runGit(["diff", "HEAD", "--", f], cwd);
    const patchStaged = runGit(["diff", "--cached", "HEAD", "--", f], cwd);
    trackedDiffHashes[f] = sha256(`${patchWork}\n---STAGED---\n${patchStaged}`);
  }

  return { head, untracked, trackedDiffHashes, timestamp: new Date().toISOString() };
}

function cmdSnapshot(cwd, id) {
  const stateDir = join(cwd, ".orchestrator", "state");
  mkdirSync(stateDir, { recursive: true });
  const state = getTreeState(cwd);
  const outPath = join(stateDir, `gate-${id}.json`);
  writeFileSync(outPath, JSON.stringify(state, null, 2), "utf8");
  console.log(
    JSON.stringify({
      status: "OK",
      id,
      head: state.head,
      dirtyTrackedCount: Object.keys(state.trackedDiffHashes).length,
      untrackedCount: state.untracked.length,
    })
  );
}

function cmdVerify(cwd, agent, id) {
  const stateDir = join(cwd, ".orchestrator", "state");
  const snapPath = join(stateDir, `gate-${id}.json`);
  if (!existsSync(snapPath)) {
    console.log(JSON.stringify({ status: "REJECT", reason: `Missing snapshot gate-${id}.json` }));
    process.exit(1);
  }

  const pre = JSON.parse(readFileSync(snapPath, "utf8"));
  const post = getTreeState(cwd);

  if (pre.head !== post.head) {
    console.log(
      JSON.stringify({
        status: "REJECT",
        agent,
        reason: "SILENT_COMMIT_DETECTED",
        preHead: pre.head,
        postHead: post.head,
      })
    );
    process.exit(1);
  }

  const deltaSet = new Set();

  // 1. Tracked files whose diff hunk changed or is new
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
  // 3. New untracked files not present in PRE_UNTRACKED
  const preUntrackedSet = new Set(pre.untracked);
  for (const file of post.untracked) {
    if (!preUntrackedSet.has(file)) {
      deltaSet.add(file);
    }
  }

  const delta = Array.from(deltaSet).sort();
  const violations = delta.filter((f) => !isOwnedByAgent(agent, f));

  if (agent === "worker-executor" && violations.length === 0 && delta.length > 0) {
    mkdirSync(stateDir, { recursive: true });
    const patchChunks = [];
    for (const f of delta) {
      const p = runGit(["diff", "HEAD", "--", f], cwd);
      if (p) patchChunks.push(p);
    }
    writeFileSync(join(stateDir, "last-diff.patch"), patchChunks.join("\n"), "utf8");
  }

  if (violations.length > 0) {
    const postUntrackedSet = new Set(post.untracked);
    console.log(
      JSON.stringify({
        status: "REJECT",
        agent,
        reason: "OWNERSHIP_VIOLATION",
        delta,
        violations,
        untrackedViolations: violations.filter((f) => postUntrackedSet.has(f)),
        trackedViolations: violations.filter((f) => !postUntrackedSet.has(f)),
      })
    );
    process.exit(1);
  }

  console.log(JSON.stringify({ status: "PASS", agent, delta, violations: [] }));
}

function cmdRoute(cwd, files) {
  const normFiles = files.map((f) => toPosix(f));
  const specialists = new Set();
  let riskNum = 0; // 0..4
  let secopsRequired = false;
  let warRoomRequired = false;
  const reasons = [];

  const SINK_REGEX = /(dangerouslySetInnerHTML|innerHTML|outerHTML|v-html|\{@html|eval\s*\(|new\s+Function\s*\(|shell\.openExternal|executeJavaScript)/;

  for (const f of normFiles) {
    const lower = f.toLowerCase();

    // Docs / comments only check
    const isDoc =
      lower.endsWith(".md") ||
      lower.startsWith("docs/") ||
      lower.endsWith(".txt") ||
      lower === "license";

    if (!isDoc && riskNum < 1) {
      riskNum = 1;
    }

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
      /(^|\/)(shared-contracts|contracts|schemas?|prisma|drizzle|redis|bullmq|vector|qdrant|milvus|pgvector|openapi|graphql|proto)(\/|\.|$)/.test(
        lower
      )
    ) {
      riskNum = Math.max(riskNum, 2);
      specialists.add("polyglot-data-architect");
      reasons.push(`Contract/Data path (${f}) -> polyglot-data-architect`);
    }

    // Tier 3 FinTech, Auth, Tenancy, Crypto & Concurrency triggers
    if (
      /(^|\/|_|-)(auth|authn|authz|rbac|abac|permission|session|jwt|oauth|passkey|mfa|crypto|secret|key|Vault|billing|stripe|payment|ledger|wallet|money|invoice|payout|refund|tenant|rls|idempotenc|lock|fencing|webhook)s?(\/|_|-|\.|$)/i.test(
        f
      )
    ) {
      riskNum = Math.max(riskNum, 3);
      specialists.add("core-backend-fintech");
      secopsRequired = true;
      reasons.push(`Auth/FinTech/Tenancy/Concurrency path (${f}) -> Tier 3 + core-backend-fintech + secops`);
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

    // Design System / Shared UI Architecture triggers
    if (
      lower === "design.md" ||
      /(^|\/)(design-system|tokens|theme|i18n|rtl)(\/|\.|$)/.test(lower)
    ) {
      riskNum = Math.max(riskNum, 1);
      specialists.add("cross-platform-ui");
    }

    // Standard Backend / API / Domain triggers (Tier 2 floor)
    if (
      /(^|\/)(domain|application|server|backend|api|controllers|routes|services|workers|jobs|queues)(\/|$)/.test(
        lower
      )
    ) {
      riskNum = Math.max(riskNum, 2);
    }

    // MCP / SEO / GEO / ASO triggers
    if (
      /(^|\/)(mcp|webmcp|seo|geo|aso|fastlane)(\/|\.|$)/.test(lower) ||
      /(robots\.txt|sitemap.*\.xml|llms\.txt|manifest\.json)$/.test(lower)
    ) {
      riskNum = Math.max(riskNum, 2);
      specialists.add("mcp-seo-geo-agent");
      reasons.push(`MCP/SEO/ASO path (${f}) -> mcp-seo-geo-agent`);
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

    // Inspect file content (if exists) for dangerous UI/execution sinks
    const absPath = join(cwd, f);
    if (existsSync(absPath)) {
      try {
        const st = statSync(absPath);
        if (st.isFile() && st.size < 512 * 1024) {
          const content = readFileSync(absPath, "utf8");
          if (SINK_REGEX.test(content)) {
            secopsRequired = true;
            riskNum = Math.max(riskNum, 2);
            reasons.push(`Untrusted input/execution sink detected in ${f} -> secopsRequired`);
          }
        }
      } catch {}
    }
  }

  if (riskNum >= 3) {
    secopsRequired = true;
  }

  const specList = Array.from(specialists);
  const riskFloor = `Tier ${riskNum}`;
  const directPlanAllowed = riskNum <= 1 || (riskNum === 2 && specList.length === 0);

  console.log(
    JSON.stringify({
      riskFloor,
      SPECIALISTS: specList.length === 0 ? "NONE" : specList,
      directPlanAllowed,
      secopsRequired,
      warRoomRequired,
      parallelQaSecopsAllowed: riskNum <= 2,
      singleSessionWorkerAllowed: riskNum <= 2,
      reasons,
    })
  );
}

function cmdMap(cwd) {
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
      } catch {}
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
    } catch {}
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
  console.log(JSON.stringify({ status: "OK", path: ".orchestrator/REPO_MAP.md", entries: topEntries.length }));
}

// CLI Dispatcher
const args = process.argv.slice(2);
const sub = args[0];
let cwd = process.cwd();
let id = "latest";
const rest = [];

for (let i = 1; i < args.length; i++) {
  if (args[i] === "--dir" && args[i + 1]) {
    cwd = resolve(args[++i]);
  } else if (args[i] === "--id" && args[i + 1]) {
    id = args[++i];
  } else {
    rest.push(args[i]);
  }
}

if (sub === "snapshot") {
  cmdSnapshot(cwd, id);
} else if (sub === "verify") {
  const agent = rest[0];
  if (!agent) {
    console.error("Usage: factory-gate.mjs verify <agent-id>");
    process.exit(1);
  }
  cmdVerify(cwd, agent, id);
} else if (sub === "route") {
  cmdRoute(cwd, rest);
} else if (sub === "map") {
  cmdMap(cwd);
} else {
  console.error("Usage: factory-gate.mjs <snapshot|verify|route|map> [options]");
  process.exit(1);
}
