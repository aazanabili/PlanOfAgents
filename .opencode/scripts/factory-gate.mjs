#!/usr/bin/env node
/**
 * OpenCode Autonomous Software Factory — Deterministic Gate, Router & Repo Map
 * Zero external dependencies. Fail-closed on Git or filesystem errors.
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
import { join, resolve } from "node:path";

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
  "vitest.config.*", "*/vitest.config.*",
  "playwright.config.*", "*/playwright.config.*",
  "jest.config.*", "*/jest.config.*",
  "jest.setup.*", "*/jest.setup.*",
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
  "*.ssh/*", "*.aws/*",
];

const ALLOWED_ENV_TEMPLATES = [
  ".env.example", "*.env.example", ".env.template", "*.env.template",
];

function isOwnedByAgent(agent, filePath) {
  const norm = toPosix(filePath);

  if (matchesAny(norm, SECRET_PATTERNS, "i") && !matchesAny(norm, ALLOWED_ENV_TEMPLATES, "i")) {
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
    if (matchesAny(norm, ALLOWED_ENV_TEMPLATES, "i")) return true;
    if (matchesAny(norm, SECRET_PATTERNS, "i")) return false;
    if (matchesAny(norm, GOVERNANCE_PATTERNS, "i")) return false;
    if (matchesAny(norm, QA_TEST_PATTERNS)) return false;
    if (matchesAny(norm, WORKER_DENIED_TEST_EXTRA)) return false;
    return true;
  }

  return false;
}

function isInternalGateFile(filePath, id) {
  const norm = toPosix(filePath);
  return (
    norm === `.orchestrator/state/gate-${id}.json` ||
    norm === ".orchestrator/state/last-diff.patch"
  );
}

function getTreeState(cwd, id = "latest") {
  const head = runGit(["rev-parse", "HEAD"], cwd).trim();
  if (!head) {
    failClosed("GIT_HEAD_INVALID", { cwd });
  }

  const untrackedRaw = runGit(["ls-files", "--others", "--exclude-standard"], cwd);
  const ignoredRaw = runGit(["ls-files", "--others", "--ignored", "--exclude-standard"], cwd);
  const ignoredSecretFiles = ignoredRaw
    .split(/\r?\n/)
    .map((s) => toPosix(s.trim()))
    .filter(
      (s) =>
        s.length > 0 &&
        !s.startsWith("node_modules/") &&
        !s.startsWith(".git/") &&
        !s.startsWith("target/") &&
        matchesAny(s, SECRET_PATTERNS, "i") &&
        !matchesAny(s, ALLOWED_ENV_TEMPLATES, "i")
    );

  const untrackedFiles = Array.from(
    new Set([
      ...untrackedRaw
        .split(/\r?\n/)
        .map((s) => toPosix(s.trim()))
        .filter((s) => s.length > 0 && !isInternalGateFile(s, id)),
      ...ignoredSecretFiles,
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

function cmdSnapshot(cwd, id) {
  const stateDir = join(cwd, ".orchestrator", "state");
  mkdirSync(stateDir, { recursive: true });
  const state = getTreeState(cwd, id);
  const outPath = join(stateDir, `gate-${id}.json`);
  const serialized = JSON.stringify(state, null, 2);
  writeFileSync(outPath, serialized, "utf8");
  console.log(
    JSON.stringify({
      status: "OK",
      id,
      head: state.head,
      snapshotSha256: sha256(serialized),
      dirtyTrackedCount: Object.keys(state.trackedDiffHashes).length,
      untrackedCount: Object.keys(state.untrackedHashes).length,
    })
  );
}

function cmdVerify(cwd, agent, id) {
  const stateDir = join(cwd, ".orchestrator", "state");
  const snapPath = join(stateDir, `gate-${id}.json`);
  if (!existsSync(snapPath)) {
    failClosed("MISSING_SNAPSHOT", { snapshot: `gate-${id}.json` });
  }

  let pre;
  try {
    pre = JSON.parse(readFileSync(snapPath, "utf8"));
  } catch (err) {
    failClosed("CORRUPT_SNAPSHOT", { snapshot: `gate-${id}.json` });
  }

  if (!pre || typeof pre.head !== "string" || !pre.trackedDiffHashes || !pre.untrackedHashes) {
    failClosed("INVALID_SNAPSHOT_SCHEMA", { snapshot: `gate-${id}.json` });
  }

  const post = getTreeState(cwd, id);

  if (pre.head !== post.head) {
    failClosed("SILENT_COMMIT_DETECTED", {
      agent,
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
  const violations = delta.filter((f) => !isOwnedByAgent(agent, f));

  if (agent === "worker-executor" && violations.length === 0 && delta.length > 0) {
    mkdirSync(stateDir, { recursive: true });
    const patchChunks = [];
    for (const f of delta) {
      if (f in post.untrackedHashes) {
        const uPatch = formatUntrackedAsUnifiedDiff(cwd, f);
        if (uPatch) patchChunks.push(uPatch);
      } else {
        const p = runGit(["diff", "HEAD", "--", f], cwd);
        if (p) patchChunks.push(p);
      }
    }
    writeFileSync(join(stateDir, "last-diff.patch"), patchChunks.join("\n"), "utf8");
  }

  if (violations.length > 0) {
    failClosed("OWNERSHIP_VIOLATION", {
      agent,
      delta,
      violations,
      untrackedViolations: violations.filter((f) => f in post.untrackedHashes),
      trackedViolations: violations.filter((f) => !(f in post.untrackedHashes)),
    });
  }

  console.log(JSON.stringify({ status: "PASS", agent, delta, violations: [] }));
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
  const reasons = [];

  const UI_SINK_REGEX =
    /(dangerouslySetInnerHTML|innerHTML|outerHTML|v-html|\{@html|eval\s*\(|new\s+Function\s*\(|shell\.openExternal|executeJavaScript)/;
  const FINTECH_AUTH_CONTENT_REGEX =
    /\b(BigInt|Decimal|MinorUnits|ledger|stripe|payment|invoice|refund|payout|wallet|balance|orderTotal|calculateTotal|tax|discount|Argon2|jwt|verifyToken|tenant_id|current_tenant_id|SELECT\s+.*\s+FOR\s+UPDATE|Serializable|idempotency|fencingToken)\b/i;

  for (const f of normFiles) {
    const lower = f.toLowerCase();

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
    if (
      !isPureFrontendAssetPath &&
      /(^|\/|_|-)(auth|authn|authz|rbac|abac|permission|privilege|session|jwt|oauth|passkey|mfa|otp|totp|crypto|cipher|secret|api-key|apikey|private-key|secret-key|signing-key|keystore|keychain|kms|vault|billing|stripe|payment|ledger|wallet|money|currency|price|pricing|order-total|cart|checkout|tax|discount|coupon|voucher|subscription|credit|debit|balance|transfer|deposit|withdraw|escrow|settlement|commission|invoice|payout|refund|chargeback|tenant|rls|idempotenc|distributed-lock|redis-lock|mutex|fencing|webhook)s?(\/|_|-|\.|$)/i.test(
        f
      )
    ) {
      riskNum = Math.max(riskNum, 3);
      specialists.add("core-backend-fintech");
      secopsRequired = true;
      reasons.push(
        `FinTech/Commerce/Auth/Tenancy/Concurrency path (${f}) -> Tier 3 + core-backend-fintech + secops`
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
            if (FINTECH_AUTH_CONTENT_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 3);
              specialists.add("core-backend-fintech");
              reasons.push(
                `Financial/Auth/Tenancy/Concurrency symbols detected in ${f} -> Tier 3 + core-backend-fintech + secops`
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
      parallelQaSecopsAllowed: riskNum <= 2,
      singleSessionWorkerAllowed: riskNum <= 2,
      note: "Mechanical path/content floor only; orchestrator MUST elevate tier/specialists if business semantics touch money, auth, tenancy, or concurrency under neutral filenames.",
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
    failClosed("MISSING_AGENT_ID");
  }
  cmdVerify(cwd, agent, id);
} else if (sub === "route") {
  cmdRoute(cwd, rest);
} else if (sub === "map") {
  cmdMap(cwd);
} else {
  failClosed("UNKNOWN_SUBCOMMAND", { subcommand: sub });
}
