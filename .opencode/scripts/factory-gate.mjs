#!/usr/bin/env node
/**
 * OpenCode Autonomous Software Factory — Deterministic Gate, Router, Repo Map, Impact & Fast-QA Runner
 * Zero external dependencies. Fail-closed on Git or filesystem errors.
 *
 * Subcommands:
 *   node .opencode/scripts/factory-gate.mjs snapshot [--dir <path>] [--id <id>] [--reset-diff]
 *   node .opencode/scripts/factory-gate.mjs verify <agent-id[,agent-id2...]> [--dir <path>] [--id <id>] [--plan <file>] [--strict-scope]
 *   node .opencode/scripts/factory-gate.mjs scan-diff [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs attempt --lineage <id> [--signature "<sig>"] [--action "<summary>"] [--new-cycle --reason "<why>"] [--status] [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs check-deps [--pkg <eco:name@ver>] [--cve-approved <CVE-ID>] [--offline] [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs route <file1> [file2 ...] [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs map [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs impact <file-or-term...> [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs qa-run --task <id> --cmd "<cmd>" [--tier <0-4>] [--timeout <sec>] [--run-id <id>] [--allow-zero-tests] [--dir <path>]
 *   node .opencode/scripts/factory-gate.mjs final-check [--tier <0-4>] [--task <id>] [--allow-no-qa] [--dir <path>]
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

const EMPTY_TREE_HASH = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";

function resolveGitHead(cwd) {
  const inside = tryGit(["rev-parse", "--is-inside-work-tree"], cwd);
  if (inside !== "true") {
    failClosed("NOT_A_GIT_REPOSITORY", {
      cwd,
      hint: "Initialize git first (`git init`).",
    });
  }
  const head = tryGit(["rev-parse", "--verify", "HEAD"], cwd);
  if (head) {
    return { head, diffBase: "HEAD", isUnborn: false };
  }
  return { head: "UNBORN_HEAD", diffBase: EMPTY_TREE_HASH, isUnborn: true };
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
  "*.test.ts", "*.test.tsx", "*.test.js", "*.test.jsx", "*.test.mjs", "*.test.cjs",
  "*.spec.ts", "*.spec.tsx", "*.spec.js", "*.spec.jsx", "*.spec.mjs", "*.spec.cjs",
  "*_test.go", "*_test.py", "*_test.dart", "*_test.exs", "*_test.rs",
  "*Test.kt", "*Tests.kt", "*Test.java", "*Tests.java", "*Tests.swift",
  "test_*.py", "*/test_*.py", "conftest.py", "*/conftest.py",
  "tests/*", "*/tests/*", "__tests__/*", "*/__tests__/*",
  "e2e/*", "*/e2e/*", "src/test/*", "*/src/test/*",
  "cypress/*", "*/cypress/*", "cypress.config.*", "*/cypress.config.*",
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
  ".git/*",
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
  "*.mobileprovision", "*id_rsa*", "*id_ed25519*", "*.npmrc", ".npmrc",
  "*.pypirc", ".pypirc", "*.netrc", ".netrc",
  "*secrets/*", "*.ssh/*", "*.aws/*", "*.kube/config", ".kube/config",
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
    /^\.orchestrator\/state\/lineage-[^/]+\.json$/.test(norm) ||
    norm === ".orchestrator/state/worker-session.json" ||
    norm === ".orchestrator/state/last-diff.patch" ||
    norm === ".orchestrator/state/mode-state.json" ||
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
  const { head, diffBase } = resolveGitHead(cwd);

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

  const diffNamesWork = runGit(["diff", "--name-only", diffBase], cwd);
  const diffNamesStaged = runGit(["diff", "--cached", "--name-only", diffBase], cwd);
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
    const patchWork = runGit(["diff", diffBase, "--", f], cwd);
    const patchStaged = runGit(["diff", "--cached", diffBase, "--", f], cwd);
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

const CODE_SOURCE_EXTS = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".vue", ".svelte", ".astro",
  ".py", ".rs", ".go", ".kt", ".java", ".swift", ".dart",
  ".sql", ".sh", ".bash", ".ps1", ".c", ".cc", ".cpp", ".h", ".zig",
]);

const CONFIG_CODE_EXTS = new Set([
  ...CODE_SOURCE_EXTS,
  ".yaml", ".yml", ".toml", ".xml", ".gradle", ".plist", ".entitlements",
]);

const LOCKFILE_BASENAMES = new Set([
  "pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb",
  "Cargo.lock", "uv.lock", "poetry.lock", "go.sum",
]);

const UNICODE_TAG_RE = /[\u{E0000}-\u{E007F}]/u;
const TROJAN_BIDI_OVERRIDE_RE = /[\u202A-\u202E\u2066-\u2069]/;

function isExecutableTestFile(filePath) {
  const norm = toPosix(filePath);
  if (!matchesAny(norm, QA_TEST_PATTERNS)) return false;
  if (
    matchesAny(norm, [
      "vitest.config.*", "*/vitest.config.*",
      "playwright.config.*", "*/playwright.config.*",
      "jest.config.*", "*/jest.config.*",
      "jest.setup.*", "*/jest.setup.*",
      "cypress.config.*", "*/cypress.config.*",
      "lighthouserc.*", "*/lighthouserc.*",
      ".lighthouserc.*", "*/.lighthouserc.*",
      "__snapshots__/*", "*/__snapshots__/*", "*.snap",
      "fixtures/*", "*/fixtures/*",
    ])
  ) {
    return false;
  }
  return CODE_SOURCE_EXTS.has(extname(norm).toLowerCase());
}

function isStrictUnicodeTarget(filePath) {
  const norm = toPosix(filePath);
  if (norm === "AGENTS.md" || norm === "opencode.json" || norm.startsWith(".opencode/")) {
    return true;
  }
  return CONFIG_CODE_EXTS.has(extname(norm).toLowerCase());
}

function parseAddedLinesFromUnifiedDiff(patchText) {
  const entries = [];
  if (!patchText) return entries;
  const lines = patchText.split(/\r?\n/);
  let currentLine = 0;
  for (const line of lines) {
    const hunk = line.match(/^@@\s+-\d+(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s+@@/);
    if (hunk) {
      currentLine = Number(hunk[1]);
      continue;
    }
    if (line.startsWith("+++ ") || line.startsWith("--- ") || line.startsWith("diff --git ")) {
      continue;
    }
    if (line.startsWith("+")) {
      entries.push({ line: currentLine || 1, text: line.slice(1) });
      if (currentLine > 0) currentLine++;
    } else if (line.startsWith(" ")) {
      if (currentLine > 0) currentLine++;
    }
  }
  return entries;
}

function scanFileAddedLines(cwd, relPath, addedEntries, fullContent = null) {
  const norm = toPosix(relPath);
  const base = basename(norm);
  if (LOCKFILE_BASENAMES.has(base)) {
    return { blockingIssues: [], warnings: [] };
  }

  const ext = extname(norm).toLowerCase();
  const isMarkdown = ext === ".md" || ext === ".mdx";
  const isCodeFile = CODE_SOURCE_EXTS.has(ext);
  const isTestFile = matchesAny(norm, QA_TEST_PATTERNS);
  const isExecTest = isExecutableTestFile(norm);
  const strictUnicode = isStrictUnicodeTarget(norm);

  const blockingIssues = [];
  const warnings = [];

  if (fullContent && UNICODE_TAG_RE.test(fullContent)) {
    blockingIssues.push({
      rule: "UNICODE_TAG_INJECTION",
      file: norm,
      line: 1,
      detail: "Hidden Unicode Tag characters (U+E0000..U+E007F) detected (Rules File Backdoor vector).",
    });
  }

  const LIVE_SECRET_PATTERNS = [
    { name: "PRIVATE_KEY_HEADER", re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/, skipMd: true },
    { name: "STRIPE_LIVE_SECRET", re: /\bsk_live_[0-9a-zA-Z]{24,}\b/, skipMd: false },
    { name: "AI_PROVIDER_SECRET_KEY", re: /\b(?:sk-proj-[0-9A-Za-z_-]{20,}|sk-ant-api\d{2}-[0-9A-Za-z_-]{20,})\b/, skipMd: false },
    { name: "GOOGLE_API_KEY", re: /\bAIza[0-9A-Za-z_-]{35}\b/, skipMd: false },
    { name: "AWS_ACCESS_KEY_ID", re: /\bAKIA[0-9A-Z]{16}\b/, skipMd: false },
    { name: "GITHUB_PAT", re: /\b(?:ghp_[0-9a-zA-Z]{36}|github_pat_[0-9a-zA-Z_]{50,})\b/, skipMd: false },
    { name: "GITLAB_PAT", re: /\bglpat-[0-9a-zA-Z_-]{20,}\b/, skipMd: false },
    { name: "SLACK_TOKEN", re: /\bxox[baprs]-[0-9A-Za-z-]{24,}\b/, skipMd: false },
    {
      name: "DB_CONNECTION_PASSWORD",
      re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss):\/\/(?!\$\{|<)[^/\s:@'"`]+:(?!\$\{|<|(?:password|pass|postgres|root|secret|changeme|example)\b)[^@\s'"`]{6,}@(?!(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|example\.com|db|postgres|redis|mysql|mongo|mariadb)\b)[a-z0-9.-]+\.[a-z]{2,}/i,
      skipMd: true,
    },
  ];

  const LAZY_OMISSION_RE =
    /^\s*(?:\/\/|#|\/\*+|\*)\s*(?:\.\.\.|…)\s*(?:rest of|existing|remaining|unchanged|omitted)\s+(?:code|implementation|file|methods?|functions?|lines|imports|logic|fields|props|handlers?|routes?)\b/i;
  const BLANKET_TS_NOCHECK_RE = /^\s*(?:\/\/+|\/\*+)\s*@ts-nocheck\b/;
  const TEST_FOCUS_RE = /\b(?:describe|it|test|context)\.only\s*\(|^\s*(?:fit|fdescribe)\s*\(/;
  const TEST_TAUTOLOGY_RE =
    /\bexpect\s*\(\s*(true|false|1|0|null|undefined)\s*\)\s*\.to(?:Be|StrictEqual|Equal)\s*\(\s*\1\s*\)|^\s*assert\s+True\s*(?:#.*)?$/;
  const LINT_SUPPRESS_RE =
    /(?:\/\/|\/\*+|\*|#)\s*(?:@ts-ignore\b|eslint-disable\b|biome-ignore\b|type:\s*ignore\b|noqa\b|nosec\b)|#\[allow\(/;
  const UNSAFE_ANY_RE = /\bas\s+any\b|:\s*any\b/;
  const PROD_STUB_RE =
    /(?:throw\s+new\s+Error\s*\(\s*["'`]not\s+implemented|todo!\s*\(|unimplemented!\s*\(|process\.env\.NODE_ENV\s*===\s*["'`]test["'`]|catch\s*(?:\([^)]*\))?\s*\{\s*\})/i;
  const SKIPPED_TEST_RE =
    /\b(?:describe|it|test)\.skip\s*\(|^\s*(?:xit|xdescribe|xtest)\s*\(|@pytest\.mark\.skip\b|#\[ignore\b/;

  for (const { line, text } of addedEntries) {
    if (UNICODE_TAG_RE.test(text) && blockingIssues.every((b) => b.rule !== "UNICODE_TAG_INJECTION")) {
      blockingIssues.push({
        rule: "UNICODE_TAG_INJECTION",
        file: norm,
        line,
        detail: "Hidden Unicode Tag characters (U+E0000..U+E007F) detected.",
      });
    }
    if (strictUnicode && TROJAN_BIDI_OVERRIDE_RE.test(text)) {
      blockingIssues.push({
        rule: "TROJAN_BIDI_OVERRIDE",
        file: norm,
        line,
        detail: "Bidirectional override characters (U+202A..U+202E / U+2066..U+2069) are forbidden in code and factory governance files.",
      });
    }

    for (const pat of LIVE_SECRET_PATTERNS) {
      if (pat.skipMd && isMarkdown) continue;
      if (pat.re.test(text) && !text.includes("AKIAIOSFODNN7EXAMPLE")) {
        blockingIssues.push({
          rule: "LIVE_SECRET_LEAK",
          secretType: pat.name,
          file: norm,
          line,
          detail: `Potential live credential or private key (${pat.name}) detected in added lines.`,
        });
      }
    }

    if (isCodeFile && !isTestFile) {
      if (LAZY_OMISSION_RE.test(text)) {
        blockingIssues.push({
          rule: "LAZY_OMISSION_PLACEHOLDER",
          file: norm,
          line,
          detail: "Lazy code-omission placeholder comment detected in production source.",
        });
      }
      if (BLANKET_TS_NOCHECK_RE.test(text)) {
        blockingIssues.push({
          rule: "BLANKET_TS_NOCHECK",
          file: norm,
          line,
          detail: "File-wide @ts-nocheck is forbidden in production source; fix the underlying types.",
        });
      }
      if (LINT_SUPPRESS_RE.test(text) || UNSAFE_ANY_RE.test(text)) {
        warnings.push({
          rule: "LINTER_OR_TYPE_SUPPRESSION",
          file: norm,
          line,
          snippet: text.trim().slice(0, 120),
        });
      }
      if (PROD_STUB_RE.test(text)) {
        warnings.push({
          rule: "STUB_OR_EMPTY_CATCH_OR_TEST_BRANCH",
          file: norm,
          line,
          snippet: text.trim().slice(0, 120),
        });
      }
    }

    if (isExecTest) {
      if (TEST_FOCUS_RE.test(text)) {
        blockingIssues.push({
          rule: "TEST_FOCUS_FILTER",
          file: norm,
          line,
          detail: "Focused test filter (.only / fit / fdescribe) is forbidden.",
        });
      }
      if (TEST_TAUTOLOGY_RE.test(text)) {
        blockingIssues.push({
          rule: "TEST_TAUTOLOGY",
          file: norm,
          line,
          detail: "Tautological literal assertion (e.g. expect(true).toBe(true)) is forbidden.",
        });
      }
      if (SKIPPED_TEST_RE.test(text)) {
        warnings.push({
          rule: "SKIPPED_TEST_ADDED",
          file: norm,
          line,
          snippet: text.trim().slice(0, 120),
        });
      }
    }
  }

  return { blockingIssues, warnings };
}

function scanDeltaHygiene(cwd, files, postState, diffBase) {
  const blockingIssues = [];
  const warnings = [];

  for (const f of files) {
    const abs = join(cwd, f);
    if (!existsSync(abs)) continue;
    let buf;
    try {
      const st = statSync(abs);
      if (!st.isFile() || st.size > 2 * 1024 * 1024) continue;
      buf = readFileSync(abs);
    } catch {
      continue;
    }
    if (buf.includes(0)) continue;

    const fullContent = buf.toString("utf8");
    let addedEntries = [];
    if (postState && f in postState.untrackedHashes) {
      addedEntries = fullContent.split(/\r?\n/).map((text, idx) => ({ line: idx + 1, text }));
    } else {
      const patchWork = runGit(["diff", "-U0", diffBase, "--", f], cwd);
      const patchStaged = runGit(["diff", "--cached", "-U0", diffBase, "--", f], cwd);
      addedEntries = [
        ...parseAddedLinesFromUnifiedDiff(patchWork),
        ...parseAddedLinesFromUnifiedDiff(patchStaged),
      ];
    }

    const res = scanFileAddedLines(cwd, f, addedEntries, fullContent);
    blockingIssues.push(...res.blockingIssues);
    warnings.push(...res.warnings);
  }

  return { blockingIssues, warnings: warnings.slice(0, 30) };
}

function extractPlanManifest(cwd, explicitPlan = null) {
  let planPath = null;
  let planLabel = null;
  if (explicitPlan) {
    const direct = resolve(cwd, explicitPlan);
    const inPlans = join(cwd, ".orchestrator", "plans", explicitPlan);
    if (existsSync(direct)) {
      planPath = direct;
      planLabel = toPosix(explicitPlan);
    } else if (existsSync(inPlans)) {
      planPath = inPlans;
      planLabel = `.orchestrator/plans/${explicitPlan}`;
    }
  } else {
    const active = detectActivePlanFile(cwd);
    if (active) {
      planPath = join(cwd, ".orchestrator", "plans", active);
      planLabel = `.orchestrator/plans/${active}`;
    }
  }
  if (!planPath || !existsSync(planPath)) return null;

  let md;
  try {
    md = readFileSync(planPath, "utf8");
  } catch {
    return null;
  }

  const headingRe = /^##\s+(?:\d+\.\s*)?(?:Exact\s+)?Target File Manifest[^\r\n]*\r?\n/im;
  const headMatch = headingRe.exec(md);
  if (!headMatch) return null;
  const afterHeading = md.slice(headMatch.index + headMatch[0].length);
  const nextHeading = /^##\s+/m.exec(afterHeading);
  const sectionBody = nextHeading ? afterHeading.slice(0, nextHeading.index) : afterHeading;
  if (!sectionBody) return null;

  const rawTokens = Array.from(sectionBody.matchAll(/`([^`\r\n]+)`/g)).map((m) => m[1].trim());
  const ignoredTokens = new Set([
    ...KNOWN_AGENTS,
    "CREATE", "MODIFY", "RENAME", "DELETE", "UPDATE", "NONE",
  ]);

  const patterns = new Set();
  for (const tok of rawTokens) {
    if (!tok || tok.includes(" ") || ignoredTokens.has(tok)) continue;
    const cleaned = toPosix(tok);
    const looksLikePath =
      cleaned.includes("/") ||
      cleaned.includes("*") ||
      /\.[a-z0-9]{1,10}$/i.test(cleaned) ||
      /^(Dockerfile|Makefile|Jenkinsfile)$/i.test(cleaned);
    if (!looksLikePath) continue;
    if (cleaned.endsWith("/")) {
      patterns.add(`${cleaned}*`);
    } else {
      patterns.add(cleaned);
    }
  }

  if (patterns.size === 0) return null;

  const patList = Array.from(patterns);
  if (patList.some((p) => /(^|\/)package\.json$/.test(p))) {
    patterns.add("pnpm-lock.yaml");
    patterns.add("package-lock.json");
    patterns.add("yarn.lock");
    patterns.add("bun.lock");
    patterns.add("bun.lockb");
  }
  if (patList.some((p) => /(^|\/)Cargo\.toml$/.test(p))) {
    patterns.add("Cargo.lock");
  }
  if (patList.some((p) => /(^|\/)pyproject\.toml$/.test(p))) {
    patterns.add("uv.lock");
    patterns.add("poetry.lock");
  }
  if (patList.some((p) => /(^|\/)go\.mod$/.test(p))) {
    patterns.add("go.sum");
  }

  return { planFile: planLabel, patterns: Array.from(patterns) };
}

function cmdScanDiff(cwd) {
  const state = getTreeState(cwd, "scan-diff");
  const diffBase = state.head === "UNBORN_HEAD" ? EMPTY_TREE_HASH : "HEAD";
  const changedFiles = Array.from(
    new Set([...Object.keys(state.trackedDiffHashes), ...Object.keys(state.untrackedHashes)])
  ).sort();
  const hygiene = scanDeltaHygiene(cwd, changedFiles, state, diffBase);
  if (hygiene.blockingIssues.length > 0) {
    failClosed("DIFF_HYGIENE_VIOLATION", {
      scannedFilesCount: changedFiles.length,
      blockingIssues: hygiene.blockingIssues,
      hygieneWarnings: hygiene.warnings,
    });
  }
  console.log(
    JSON.stringify({
      status: "PASS",
      scannedFilesCount: changedFiles.length,
      blockingIssues: [],
      ...(hygiene.warnings.length > 0 ? { hygieneWarnings: hygiene.warnings } : {}),
    })
  );
}

function cmdVerify(cwd, agentArg, id, verifyOpts = {}) {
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

  // Content-level anti-cheat & hygiene scan on newly added lines of delta files
  const diffBase = post.head === "UNBORN_HEAD" ? EMPTY_TREE_HASH : "HEAD";
  const hygiene = delta.length > 0 ? scanDeltaHygiene(cwd, delta, post, diffBase) : { blockingIssues: [], warnings: [] };
  if (hygiene.blockingIssues.length > 0) {
    failClosed("DIFF_HYGIENE_VIOLATION", {
      agent: agentArg,
      delta,
      blockingIssues: hygiene.blockingIssues,
      ...(hygiene.warnings.length > 0 ? { hygieneWarnings: hygiene.warnings } : {}),
    });
  }

  // Scope-creep check against ## 2. Exact Target File Manifest for worker-executor
  let outOfPlanFiles = [];
  let manifestPlanChecked = null;
  if (agents.includes("worker-executor") && delta.length > 0) {
    const manifest = extractPlanManifest(cwd, verifyOpts.planFile || null);
    if (manifest && manifest.patterns.length > 0) {
      manifestPlanChecked = manifest.planFile;
      outOfPlanFiles = delta.filter((f) => !matchesAny(f, manifest.patterns));
      if (outOfPlanFiles.length > 0 && verifyOpts.strictScope) {
        failClosed("SCOPE_CREEP_VIOLATION", {
          agent: agentArg,
          planFile: manifest.planFile,
          outOfPlanFiles,
          allowedManifestPatterns: manifest.patterns,
          hint: "Revert unrequested file edits or update ## 2. Exact Target File Manifest in the plan before expanding scope.",
        });
      }
    }
  }

  let cumulativePatchFiles;
  if (agents.length === 1 && agents[0] === "worker-executor" && delta.length > 0) {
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
        const p = runGit(["diff", diffBase, "--", f], cwd);
        if (p) {
          patchChunks.push(p);
          livePatchFiles.push(f);
        }
      }
    }
    writeFileSync(join(stateDir, "last-diff.patch"), patchChunks.join("\n"), "utf8");
    cumulativePatchFiles = livePatchFiles;
  }

  const zeroChangesWarning =
    agents.includes("worker-executor") && delta.length === 0 ? "ZERO_FILE_CHANGES_DETECTED" : null;
  const modifiedDepManifests = delta.filter((f) =>
    /(^|\/)(package\.json|pyproject\.toml|cargo\.toml|go\.mod)$/i.test(f)
  );

  console.log(
    JSON.stringify({
      status: "PASS",
      agent: agentArg,
      ...(agents.length > 1 ? { agents } : {}),
      delta,
      ...(cumulativePatchFiles ? { cumulativePatchFiles } : {}),
      ...(zeroChangesWarning ? { warning: zeroChangesWarning } : {}),
      ...(modifiedDepManifests.length > 0
        ? {
          dependencyCheckRequired: true,
          modifiedDepManifests,
          dependencyHint:
            "Dependency manifest modified — run `node .opencode/scripts/factory-gate.mjs check-deps` to verify 7-day cooldown and registry existence.",
        }
        : {}),
      ...(outOfPlanFiles.length > 0 ? { planFile: manifestPlanChecked, outOfPlanFiles } : {}),
      ...(hygiene.warnings.length > 0 ? { hygieneWarnings: hygiene.warnings } : {}),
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
  let dependencyAuditRequired = false;
  const seoDomains = new Set();
  const reasons = [];

  const UI_SINK_REGEX =
    /(dangerouslySetInnerHTML|innerHTML|outerHTML|document\.write\s*\(|v-html|\{@html|eval\s*\(|new\s+Function\s*\(|shell\.openExternal|executeJavaScript)/;
  const DANGEROUS_EXEC_SQL_TLS_REGEX =
    /(\bchild_process\b|\bexecSync\s*\(|\bexec\s*\(|\bspawnSync\s*\([\s\S]{0,120}shell\s*:\s*true|\$queryRawUnsafe\b|\$executeRawUnsafe\b|\bsql\.raw\s*\(|rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0)/;
  const SERVER_ACTION_DIRECTIVE_REGEX = /^\s*["']use server["']\s*;?/m;
  const DEPENDENCY_MANIFEST_REGEX =
    /(^|\/)(package\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|package-lock\.json|pyproject\.toml|uv\.lock|poetry\.lock|Cargo\.toml|Cargo\.lock|go\.mod|go\.sum)$/i;
  // Opt-in UI agent bridge (UI SDK / WebMCP): privileged control channel, never a cosmetic change.
  const UI_AGENT_BRIDGE_REGEX =
    /(from\s+["']@ui-sdk\/[^"']*\/agent["']|require\(\s*["']@ui-sdk\/[^"']*\/agent["']\s*\)|\b(?:navigator|document)\.modelContext\b)/;
  // Structural SEO directives (canonicals, hreflang, robots/noindex, JSON-LD) -> wake mcp-seo-geo-agent.
  const SEO_STRUCTURAL_REGEX =
    /(rel=["']canonical|hreflang|noindex|application\/ld\+json|\balternates\s*:|\brobots\s*:\s*\{|\bcanonical\s*:|\bjsonLd\b|@context["']\s*:\s*["']https?:\/\/schema\.org)/;
  // Basic page metadata (title/description/Head) -> QA smoke flag only, no specialist wake-up.
  const SEO_BASIC_META_REGEX =
    /(generateMetadata|export\s+const\s+metadata\b|<Head\b|useHead\s*\(|useSeoMeta\s*\()/;
  // Files that control routing, redirects, headers, or the root document for every page.
  const SEO_ROUTING_PATH_REGEX =
    /(^|\/)((middleware|proxy)\.[cm]?[jt]s|(next|nuxt|astro|svelte|remix)\.config\.[cm]?[jt]s|vercel\.json|netlify\.toml|_redirects|_headers|app\/(\[[^/]+\]\/)?layout\.[jt]sx?|i18n\/(routing|request)\.[jt]s)$/;
  // Public render surfaces: no specialist, only an SEO smoke flag for QA.
  const PUBLIC_RENDER_PATH_REGEX = /(^|\/)(pages|app|routes|views|layouts)(\/|$)/;
  const BACKEND_NON_PUBLIC_PATH_REGEX =
    /(^|\/)(api|server|backend|domain|application|services|controllers|workers|queues|jobs|middleware|ipc|src-tauri|electron|db|database|prisma|drizzle|migrations?)(\/|$)/;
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
    const isSeoTextArtifact = /(^|\/)(robots\.txt|llms(-full)?\.txt)$/.test(lower);
    const isTestFile = matchesAny(f, QA_TEST_PATTERNS);

    const isDoc =
      !isSeoTextArtifact &&
      (lower.endsWith(".md") ||
        lower.startsWith("docs/") ||
        lower.endsWith(".txt") ||
        lower === "license");

    if (!isDoc && riskNum < 1) {
      riskNum = 1;
    }

    const isServerRouteHandler = /(^|\/)(route|\+server)\.[cm]?[jt]sx?$/.test(lower);
    const isPureUiPresentationPath =
      !isServerRouteHandler &&
      /(^|\/)(components|views|screens|pages|widgets|layouts|ui)(\/|$)/.test(lower) &&
      !/(^|\/)(api|server|backend|domain|application|services|controllers|routes|workers|queues|middleware|ipc|src-tauri|electron)(\/|$)/.test(
        lower
      );

    if (DEPENDENCY_MANIFEST_REGEX.test(f)) {
      dependencyAuditRequired = true;
      riskNum = Math.max(riskNum, 2);
      reasons.push(
        `Dependency manifest/lockfile (${f}) -> dependencyAuditRequired (run factory-gate.mjs check-deps for 7-day cooldown & anti-slopsquatting)`
      );
    }
    if (isServerRouteHandler) {
      riskNum = Math.max(riskNum, 2);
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
    if (!isTestFile && /(^|\/)(mcp|webmcp)(\/|\.|$)/.test(lower)) {
      riskNum = Math.max(riskNum, 3);
      specialists.add("mcp-seo-geo-agent");
      secopsRequired = true;
      seoDomains.add("MCP");
      reasons.push(`MCP/WebMCP surface (${f}) -> Tier 3 + mcp-seo-geo-agent + secops`);
    }

    // SEO / GEO / ASO artifacts and routing controls -> Tier 2 + specialist; public render paths -> QA smoke flag only
    const isBackendApiPath = /(^|\/)(api|server|backend)(\/|$)/.test(lower);
    const isAsoPath =
      /(^|\/)(aso|fastlane)(\/|\.|$)/.test(lower) ||
      /(^|\/)(assetlinks\.json|apple-app-site-association)$/.test(lower);
    const isGeoPath =
      /(^|\/)geo(\/|\.|$)/.test(lower) || /(^|\/)llms(-full)?\.txt$/.test(lower);
    const isSeoCorePath =
      /(^|\/)(seo|metadata)(\/|\.|$)/.test(lower) ||
      /(^|\/)(robots\.txt|sitemap[^/]*\.xml|manifest\.json|(robots|sitemap|manifest)\.[cm]?[jt]s)$/.test(lower);
    const isSeoRoutingPath = !isBackendApiPath && SEO_ROUTING_PATH_REGEX.test(lower);

    if (!isTestFile && (isAsoPath || isGeoPath || isSeoCorePath || isSeoRoutingPath)) {
      riskNum = Math.max(riskNum, 2);
      specialists.add("mcp-seo-geo-agent");
      seoRegressionCheck = true;
      if (isAsoPath) seoDomains.add("ASO");
      if (isGeoPath) seoDomains.add("GEO");
      if (isSeoCorePath) {
        seoDomains.add("SEO");
        if (/(^|\/)(robots|sitemap)/.test(lower)) seoDomains.add("GEO");
      }
      if (isSeoRoutingPath) {
        seoDomains.add("SEO");
        if (/(^|\/)(app\/(\[[^/]+\]\/)?layout\.[jt]sx?|i18n\/(routing|request)\.[jt]s)$/.test(lower)) {
          seoDomains.add("GEO");
        }
      }
      reasons.push(`SEO/GEO/ASO/routing-control path (${f}) -> mcp-seo-geo-agent + seoRegressionCheck`);
    } else if (PUBLIC_RENDER_PATH_REGEX.test(lower) && !isDoc && !isTestFile && !BACKEND_NON_PUBLIC_PATH_REGEX.test(lower)) {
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

    // Inspect code file content (skip docs and test files to avoid prose/assertion false positives)
    const absPath = join(cwd, f);
    if (!isDoc && !isTestFile && existsSync(absPath)) {
      try {
        const st = statSync(absPath);
        if (st.isFile() && st.size < 512 * 1024) {
          const buf = readFileSync(absPath);
          if (!buf.includes(0)) {
            const content = buf.toString("utf8");
            const hasUseServer = SERVER_ACTION_DIRECTIVE_REGEX.test(content);
            const effectivePureUi = isPureUiPresentationPath && !hasUseServer;
            if (hasUseServer) {
              riskNum = Math.max(riskNum, 2);
              reasons.push(`Server Action directive ("use server") in ${f} -> treated as server boundary (Tier >= 2)`);
            }
            if (UI_SINK_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 2);
              reasons.push(`Untrusted input/execution sink detected in ${f} -> secopsRequired`);
            }
            if (DANGEROUS_EXEC_SQL_TLS_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 3);
              specialists.add("core-backend-fintech");
              reasons.push(
                `Shell exec / raw unsafe SQL / disabled TLS verification pattern in ${f} -> Tier 3 + core-backend-fintech + secops`
              );
            }
            if (UI_AGENT_BRIDGE_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 2);
              specialists.add("mcp-seo-geo-agent");
              specialists.add("cross-platform-ui");
              seoDomains.add("MCP");
              reasons.push(
                `UI agent bridge (UI SDK agent / WebMCP modelContext) in ${f} -> Tier 2 + mcp-seo-geo-agent + cross-platform-ui + secops`
              );
            }
            if (SEO_STRUCTURAL_REGEX.test(content)) {
              riskNum = Math.max(riskNum, 2);
              specialists.add("mcp-seo-geo-agent");
              seoRegressionCheck = true;
              seoDomains.add("SEO");
              if (/(application\/ld\+json|@context|jsonLd)/i.test(content)) {
                seoDomains.add("GEO");
              }
              reasons.push(`Structural SEO directive (canonical/hreflang/noindex/JSON-LD) in ${f} -> mcp-seo-geo-agent`);
            } else if (SEO_BASIC_META_REGEX.test(content)) {
              seoRegressionCheck = true;
              reasons.push(`Basic page metadata in ${f} -> seoRegressionCheck (no specialist)`);
            }
            if (HARD_SECURITY_FINTECH_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 3);
              specialists.add("core-backend-fintech");
              reasons.push(
                `Hard FinTech/Auth/Tenancy/Concurrency symbols detected in ${f} -> Tier 3 + core-backend-fintech + secops`
              );
            } else if (!effectivePureUi && SOFT_FINTECH_AUTH_REGEX.test(content)) {
              secopsRequired = true;
              riskNum = Math.max(riskNum, 3);
              specialists.add("core-backend-fintech");
              reasons.push(
                `Financial/Auth/Tenancy symbols in non-presentation path (${f}) -> Tier 3 + core-backend-fintech + secops`
              );
            } else if (effectivePureUi && SOFT_FINTECH_AUTH_REGEX.test(content)) {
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
      ...(dependencyAuditRequired ? { dependencyAuditRequired } : {}),
      ...(seoDomains.size > 0 ? { seoDomains: Array.from(seoDomains) } : {}),
      parallelQaSecopsAllowed: riskNum <= 2,
      singleSessionWorkerAllowed: riskNum <= 2,
      note: "Mechanical path/content floor only; orchestrator MUST elevate tier/specialists if business semantics touch money, auth, tenancy, or concurrency under neutral filenames.",
      reasons,
    })
  );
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

  let detectedPm = null;
  if (existsSync(join(cwd, "pnpm-lock.yaml"))) detectedPm = "pnpm";
  else if (existsSync(join(cwd, "yarn.lock"))) detectedPm = "yarn";
  else if (existsSync(join(cwd, "bun.lock")) || existsSync(join(cwd, "bun.lockb"))) detectedPm = "bun";
  else if (existsSync(join(cwd, "package-lock.json"))) detectedPm = "npm";
  else if (existsSync(join(cwd, "package.json"))) detectedPm = "pnpm";

  let scriptsSummary = "";
  const lifecycleHooksDetected = [];
  const pkgPath = join(cwd, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      if (pkg.scripts) {
        const pm = detectedPm || "pnpm";
        scriptsSummary = Object.entries(pkg.scripts)
          .map(([k, v]) => `  - \`${pm === "npm" ? `npm run ${k}` : `${pm} ${k}`}\`: \`${v}\``)
          .join("\n");
        for (const hookName of ["preinstall", "install", "postinstall", "prepare", "prepublishOnly"]) {
          if (typeof pkg.scripts[hookName] === "string" && pkg.scripts[hookName].trim()) {
            lifecycleHooksDetected.push({ hook: hookName, command: pkg.scripts[hookName].trim() });
          }
        }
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

  const lifecycleSection =
    lifecycleHooksDetected.length > 0
      ? [
        "",
        "## 4. Supply-Chain Lifecycle Hooks Notice",
        "> Inspect these package lifecycle scripts before running install/build on untrusted brownfield repos:",
        ...lifecycleHooksDetected.map((h) => `  - \`${h.hook}\`: \`${h.command}\``),
      ]
      : [];

  const content = [
    "# Repository Map (Auto-Generated by `factory-gate.mjs map`)",
    `> Generated: ${new Date().toISOString()}`,
    "",
    "## 1. Detected Manifests & Governance",
    `- **Manifests:** ${manifests.length ? manifests.map((m) => `\`${m}\``).join(", ") : "None at root"}`,
    ...(detectedPm ? [`- **Detected Package Manager:** \`${detectedPm}\``] : []),
    `- **Governance Files:** ${govFiles.length ? govFiles.map((g) => `\`${g}\``).join(", ") : "Unlocked (Stage 1A / Mode 0)"}`,
    "",
    "## 2. Top-Level Directory Layout",
    ...topEntries,
    ...(scriptsSummary ? ["", "## 3. Root Package Scripts", scriptsSummary] : []),
    ...lifecycleSection,
    "",
  ].join("\n");

  const outDir = join(cwd, ".orchestrator");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "REPO_MAP.md");
  writeFileSync(outPath, content, "utf8");

  const payload = {
    status: "OK",
    path: ".orchestrator/REPO_MAP.md",
    entries: topEntries.length,
    ...(lifecycleHooksDetected.length > 0 ? { lifecycleHooksDetected } : {}),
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
    ".vue", ".svelte", ".astro", ".html",
    ".py", ".rs", ".go", ".kt", ".java", ".swift", ".dart", ".sql", ".json", ".yaml", ".yml", ".toml", ".xml",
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

  const tokenMatchers = Array.from(targetStems).map((token) => ({
    token,
    importRe: new RegExp(
      `(?:from|import|require)\\s*\\(?['"\`][^'"\`]*${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^'"\`]*['"\`]`,
      "i"
    ),
  }));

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
    for (const { token } of tokenMatchers) {
      if (lower.includes(token)) score += 6;
    }

    // Light import-graph & content token scan
    try {
      const content = readFileSync(join(cwd, f), "utf8");
      const contentLower = content.toLowerCase();
      for (const { token, importRe } of tokenMatchers) {
        if (importRe.test(content)) {
          score += 15;
        } else if (contentLower.includes(token)) {
          score += 3;
        }
      }
    } catch { }

    if (score > 0) {
      if (isTest) testScores.set(f, score);
      else sourceScores.set(f, score);
    }
  }

  const impactMode = "lexical-import-graph";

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
    norm.startsWith(".orchestrator/") ||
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
  const { head, diffBase, isUnborn } = resolveGitHead(cwd);
  const baseRevision = isUnborn
    ? "UNBORN_HEAD"
    : tryGit(["merge-base", "HEAD", "origin/master"], cwd) ||
      tryGit(["merge-base", "HEAD", "origin/main"], cwd) ||
      head;

  const diffWorkFiles = runGit(["diff", "--name-only", diffBase], cwd).split(/\r?\n/);
  const diffStagedFiles = runGit(["diff", "--cached", "--name-only", diffBase], cwd).split(/\r?\n/);
  const trackedFiles = Array.from(
    new Set(
      [...diffWorkFiles, ...diffStagedFiles]
        .map((s) => toPosix(s.trim()))
        .filter((s) => s.length > 0 && !isQaFingerprintExcluded(s))
    )
  ).sort();

  const trackedParts = [];
  for (const f of trackedFiles) {
    const patchWork = runGit(["diff", diffBase, "--", f], cwd);
    const patchStaged = runGit(["diff", "--cached", diffBase, "--", f], cwd);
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

  // 2. Node built-in test runner (`node --test`): `# pass N` (TAP) or `ℹ pass N` (spec)
  if (!matched) {
    const nodePass = clean.match(/^(?:#|ℹ)\s+pass\s+(\d+)/im);
    const nodeFail = clean.match(/^(?:#|ℹ)\s+fail\s+(\d+)/im);
    const nodeSkip = clean.match(/^(?:#|ℹ)\s+skipped\s+(\d+)/im);
    if (nodePass || nodeFail || nodeSkip) {
      matched = true;
      passed = Number(nodePass?.[1] || 0);
      failed = Number(nodeFail?.[1] || 0);
      skipped = Number(nodeSkip?.[1] || 0);
    }
  }

  // 3. Vitest / Jest summary lines (sum across monorepo packages when multiple `Tests:` summaries appear)
  if (!matched) {
    const vitestJestMatches = Array.from(clean.matchAll(/^\s*Tests:?\s+([^\r\n]+)/gim));
    if (vitestJestMatches.length > 0) {
      let anyParsed = false;
      for (const m of vitestJestMatches) {
        const line = m[1];
        const fM = line.match(/(\d+)\s+failed/i);
        const pM = line.match(/(\d+)\s+passed/i);
        const sM = line.match(/(\d+)\s+(?:skipped|pending|todo)/i);
        if (fM || pM || sM) {
          anyParsed = true;
          failed += Number(fM?.[1] || 0);
          passed += Number(pM?.[1] || 0);
          skipped += Number(sM?.[1] || 0);
        }
      }
      if (anyParsed) matched = true;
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

  // Prevent exit-code masking (e.g. `|| true`, `; exit 0`, or piping stdout into head/tail)
  const EXIT_MASK_OR_RE = /\|\|\s*(?:true|exit\s+0|:)\b|(?:;|&&)\s*exit\s+0\s*$/i;
  const OUTPUT_PIPE_MASK_RE = /\|\s*(?:head|tail|cat|more|less|Select-Object|Out-Null)\b/i;
  if (EXIT_MASK_OR_RE.test(opts.cmd) || OUTPUT_PIPE_MASK_RE.test(opts.cmd)) {
    failClosed("MASKED_EXIT_CODE_COMMAND", {
      command: opts.cmd,
      hint: "Never mask test runner exit codes with `|| true`, `exit 0`, or stdout pipes (`| head`/`| tail`). `qa-run` automatically compresses output to <= 40 lines while preserving raw.log.",
    });
  }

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

  if (counts.skipped > 0 && tierNum >= 2) {
    secondaryConditions.push("skipped_tests_present");
    if (primaryStatus === "PASS" && counts.passed === 0 && !opts.allowZeroTests) {
      primaryStatus = "FAIL";
      confidence = "low";
      confidenceRationale =
        "0 tests passed while discovered tests were skipped; skipped tests never establish PASS.";
      failures.push({
        classification: "test_defect",
        summary: `0 passed, ${counts.skipped} skipped — skipped tests cannot satisfy Tier ${tierNum} verification.`,
      });
    }
  }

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

function normalizeErrorSignature(sig) {
  return String(sig || "")
    .trim()
    .replace(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/g, "<TS>")
    .replace(/\b0x[0-9a-fA-F]+\b/g, "<HEX>")
    .replace(/\s+/g, " ")
    .slice(0, 300);
}

function cmdAttempt(cwd, opts) {
  if (!opts.lineage) {
    failClosed("MISSING_LINEAGE_ID", {
      usage:
        "node .opencode/scripts/factory-gate.mjs attempt --lineage <id> [--signature \"<sig>\"] [--action \"<summary>\"] [--new-cycle --reason \"<why>\"] [--status]",
    });
  }

  const lineageId = sanitizeSegment(opts.lineage);
  const stateDir = join(cwd, ".orchestrator", "state");
  mkdirSync(stateDir, { recursive: true });
  const lineagePath = join(stateDir, `lineage-${lineageId}.json`);

  let state = {
    schemaVersion: "1.0",
    lineageId,
    cycle: 1,
    maxCycles: 2,
    maxPerCycle: 3,
    maxTotalAttempts: 6,
    revisedCycleReason: null,
    updatedAt: new Date().toISOString(),
    attempts: [],
  };

  if (existsSync(lineagePath)) {
    try {
      const parsed = JSON.parse(readFileSync(lineagePath, "utf8"));
      if (parsed && Array.isArray(parsed.attempts)) {
        state = { ...state, ...parsed };
      }
    } catch { /* ignore corrupt lineage file and reinitialize */ }
  }

  if (opts.statusOnly) {
    const inCycle = state.attempts.filter((a) => a.cycle === state.cycle).length;
    console.log(
      JSON.stringify({
        status: "OK",
        lineageId,
        cycle: state.cycle,
        attemptsInCurrentCycle: inCycle,
        totalAttempts: state.attempts.length,
        maxPerCycle: state.maxPerCycle,
        maxTotalAttempts: state.maxTotalAttempts,
        revisedCycleReason: state.revisedCycleReason,
        recentAttempts: state.attempts.slice(-6),
      })
    );
    return;
  }

  if (opts.newCycle) {
    const reason = String(opts.reason || "").trim();
    if (!reason) {
      failClosed("MISSING_NEW_CYCLE_REASON", {
        hint: "Pass --reason \"<materially-revised-approach>\" when authorizing the single revised cycle.",
      });
    }
    if (state.cycle >= state.maxCycles) {
      console.log(
        JSON.stringify({
          status: "HALT_ESCALATE",
          reason: "MAX_REVISED_CYCLES_EXCEEDED",
          lineageId,
          cycle: state.cycle,
          totalAttempts: state.attempts.length,
          hint: "Constitution permits at most 1 materially revised cycle (max 2 cycles / 6 attempts total). Escalate to the user.",
          recentAttempts: state.attempts.slice(-6),
        })
      );
      return;
    }
    state.cycle += 1;
    state.revisedCycleReason = reason;
    state.updatedAt = new Date().toISOString();
    writeFileSync(lineagePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
    console.log(
      JSON.stringify({
        status: "ALLOW",
        event: "NEW_CYCLE_AUTHORIZED",
        lineageId,
        cycle: state.cycle,
        revisedCycleReason: reason,
        totalAttempts: state.attempts.length,
        remainingInCycle: state.maxPerCycle,
        remainingInLineage: Math.max(0, state.maxTotalAttempts - state.attempts.length),
      })
    );
    return;
  }

  if (!opts.signature) {
    failClosed("MISSING_FAILURE_SIGNATURE", {
      hint: "Pass --signature \"<concise-error-signature>\" (or --status to inspect without recording).",
    });
  }

  const normSig = normalizeErrorSignature(opts.signature);
  const sigHash = sha256(normSig).slice(0, 16);
  const actionText = String(opts.action || "").trim();

  if (state.attempts.length >= state.maxTotalAttempts) {
    console.log(
      JSON.stringify({
        status: "HALT_ESCALATE",
        reason: "LINEAGE_LIMIT_REACHED",
        lineageId,
        cycle: state.cycle,
        totalAttempts: state.attempts.length,
        maxTotalAttempts: state.maxTotalAttempts,
        hint: "Hard limit of 6 repair attempts per task lineage reached. Stop mutating code and escalate to the user with Option A / Option B.",
        recentAttempts: state.attempts.slice(-6),
      })
    );
    return;
  }

  const sameSigInCycle = state.attempts.filter(
    (a) => a.cycle === state.cycle && a.signatureHash === sigHash
  ).length;
  const totalInCycle = state.attempts.filter((a) => a.cycle === state.cycle).length;

  if (sameSigInCycle >= state.maxPerCycle || totalInCycle >= state.maxPerCycle) {
    console.log(
      JSON.stringify({
        status: "HALT_ESCALATE",
        reason: "CYCLE_LIMIT_REACHED",
        lineageId,
        cycle: state.cycle,
        attemptsInCurrentCycle: totalInCycle,
        sameSignatureInCycle: sameSigInCycle,
        totalAttempts: state.attempts.length,
        canAuthorizeRevisedCycle: state.cycle < state.maxCycles,
        hint:
          state.cycle < state.maxCycles
            ? "3 attempts exhausted in Cycle 1. Either escalate to the user OR have architect-orchestrator authorize 1 materially revised approach via `--new-cycle --reason \"...\"`."
            : "Cycle 2 exhausted. Stop mutating code and escalate to the user.",
        recentAttempts: state.attempts.slice(-6),
      })
    );
    return;
  }

  const duplicateActionWarning =
    Boolean(actionText) &&
    state.attempts.some((a) => a.action && a.action.toLowerCase() === actionText.toLowerCase());

  const entry = {
    n: state.attempts.length + 1,
    cycle: state.cycle,
    signature: normSig,
    signatureHash: sigHash,
    action: actionText || null,
    timestamp: new Date().toISOString(),
  };
  state.attempts.push(entry);
  state.updatedAt = entry.timestamp;
  writeFileSync(lineagePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");

  const nextInCycle = totalInCycle + 1;
  console.log(
    JSON.stringify({
      status: "ALLOW",
      lineageId,
      attemptNumber: entry.n,
      cycle: state.cycle,
      attemptInCycle: nextInCycle,
      remainingInCycle: state.maxPerCycle - nextInCycle,
      remainingInLineage: state.maxTotalAttempts - entry.n,
      ...(nextInCycle === state.maxPerCycle ? { lastAttemptInCycle: true } : {}),
      ...(duplicateActionWarning
        ? {
          warning: "DUPLICATE_ACTION_DETECTED",
          hint: "This exact repair action was already attempted earlier in this lineage; choose a materially different hypothesis.",
        }
        : {}),
      previousAttempts: state.attempts.slice(0, -1).slice(-4),
    })
  );
}

function cleanSemverSpec(rawVer) {
  const s = String(rawVer || "").trim();
  if (
    !s ||
    s === "*" ||
    s === "latest" ||
    s.startsWith("workspace:") ||
    s.startsWith("file:") ||
    s.startsWith("link:") ||
    s.startsWith("portal:") ||
    s.startsWith("git+") ||
    s.startsWith("http:") ||
    s.startsWith("https:")
  ) {
    return null;
  }
  const m = s.match(/(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/);
  return m ? m[1] : "latest";
}

function parsePkgArg(spec) {
  const raw = String(spec || "").trim();
  if (!raw) return null;
  let ecosystem = "npm";
  let rest = raw;
  const ecoMatch = raw.match(/^(npm|pypi|cargo|go):(.+)$/i);
  if (ecoMatch) {
    ecosystem = ecoMatch[1].toLowerCase();
    rest = ecoMatch[2];
  }
  let name = rest;
  let version = "latest";
  const atIdx = rest.lastIndexOf("@");
  if (atIdx > 0) {
    name = rest.slice(0, atIdx);
    const rawVer = rest.slice(atIdx + 1).trim();
    if (ecosystem === "go" && rawVer && rawVer !== "latest") {
      version = rawVer.startsWith("v") ? rawVer : `v${rawVer}`;
    } else {
      version = cleanSemverSpec(rawVer) || "latest";
    }
  }
  return { ecosystem, name, version, source: "cli" };
}

function collectChangedDepsFromGit(cwd) {
  const state = getTreeState(cwd, "check-deps");
  const diffBase = state.head === "UNBORN_HEAD" ? EMPTY_TREE_HASH : "HEAD";
  const candidateFiles = Array.from(
    new Set([...Object.keys(state.trackedDiffHashes), ...Object.keys(state.untrackedHashes)])
  );

  const deps = [];
  const seen = new Set();
  const pushDep = (ecosystem, name, rawVer, file) => {
    const ver =
      ecosystem === "go"
        ? String(rawVer || "").trim()
        : cleanSemverSpec(rawVer);
    if (!ver || !name) return;
    const key = `${ecosystem}:${name}@${ver}`;
    if (seen.has(key)) return;
    seen.add(key);
    deps.push({ ecosystem, name, version: ver, source: file });
  };

  for (const f of candidateFiles) {
    const abs = join(cwd, f);
    if (!existsSync(abs)) continue;
    const lower = f.toLowerCase();
    if (!/(^|\/)(package\.json|pyproject\.toml|cargo\.toml|go\.mod)$/.test(lower)) continue;

    let addedLines = [];
    if (f in state.untrackedHashes) {
      addedLines = readFileSync(abs, "utf8").split(/\r?\n/);
    } else {
      const patch = `${runGit(["diff", "-U0", diffBase, "--", f], cwd)}\n${runGit(["diff", "--cached", "-U0", diffBase, "--", f], cwd)}`;
      addedLines = parseAddedLinesFromUnifiedDiff(patch).map((e) => e.text);
    }

    if (lower.endsWith("package.json")) {
      let pkgJson = null;
      try {
        pkgJson = JSON.parse(readFileSync(abs, "utf8"));
      } catch { /* ignore malformed package.json during diff parse */ }
      const allowedDeps = {
        ...(pkgJson?.dependencies || {}),
        ...(pkgJson?.devDependencies || {}),
        ...(pkgJson?.optionalDependencies || {}),
      };
      for (const line of addedLines) {
        const m = line.match(/^\s*"([^"]+)"\s*:\s*"([^"]+)"/);
        if (m && m[1] in allowedDeps && allowedDeps[m[1]] === m[2]) {
          pushDep("npm", m[1], m[2], f);
        }
      }
    } else if (lower.endsWith("cargo.toml")) {
      for (const line of addedLines) {
        const simple = line.match(/^\s*([A-Za-z0-9_-]+)\s*=\s*"([^"]+)"/);
        const table = line.match(/^\s*([A-Za-z0-9_-]+)\s*=\s*\{[^}]*\bversion\s*=\s*"([^"]+)"/);
        if (
          simple &&
          !["name", "version", "edition", "rust-version", "license", "description", "resolver"].includes(simple[1])
        ) {
          pushDep("cargo", simple[1], simple[2], f);
        } else if (table && !/\b(?:path|git)\s*=/.test(line)) {
          pushDep("cargo", table[1], table[2], f);
        }
      }
    } else if (lower.endsWith("pyproject.toml")) {
      for (const line of addedLines) {
        const pep621 = line.match(/^\s*"([A-Za-z0-9_.-]+)(?:\[[^\]]+\])?\s*(?:==|>=|~=|\^)\s*([0-9][^";\s]*)"/);
        if (pep621) {
          pushDep("pypi", pep621[1], pep621[2], f);
        }
      }
    } else if (lower.endsWith("go.mod")) {
      for (const line of addedLines) {
        if (line.includes("=>") || /^\s*(?:module|go|toolchain|replace|exclude|retract)\b/.test(line)) {
          continue;
        }
        const cleaned = line.replace(/^\s*require\s+/, "");
        const goMod = cleaned.match(
          /^\s*([A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)+)\s+(v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+incompatible)?)\b/
        );
        if (goMod && !/\/\/\s*indirect\b/.test(line)) {
          pushDep("go", goMod[1], goMod[2], f);
        }
      }
    }
  }

  return deps;
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "opencode-factory-gate/3.4 (supply-chain-cooldown-check)",
      },
    });
    if (res.status === 404) {
      return { notFound: true };
    }
    if (!res.ok) {
      return { networkError: `HTTP_${res.status}` };
    }
    const data = await res.json();
    return { data };
  } catch (err) {
    return { networkError: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

async function verifySingleDepRegistry(dep) {
  const COOLDOWN_DAYS = 7;
  const nowMs = Date.now();

  if (dep.ecosystem === "npm") {
    const encoded = dep.name.startsWith("@")
      ? `@${encodeURIComponent(dep.name.slice(1))}`
      : encodeURIComponent(dep.name);
    const res = await fetchJsonWithTimeout(`https://registry.npmjs.org/${encoded}`);
    if (res.notFound) return { ...dep, verdict: "PHANTOM_NOT_FOUND" };
    if (res.networkError) return { ...dep, verdict: "OFFLINE", error: res.networkError };

    const timeMap = res.data?.time || {};
    const resolvedVer =
      dep.version === "latest" ? res.data?.["dist-tags"]?.latest : dep.version;
    const pubIso = resolvedVer ? timeMap[resolvedVer] : null;
    if (!pubIso) {
      return {
        ...dep,
        resolvedVersion: resolvedVer || null,
        verdict: "VERSION_NOT_FOUND",
      };
    }
    const ageDays = Number(((nowMs - Date.parse(pubIso)) / 86400000).toFixed(2));
    const pkgCreatedIso = timeMap.created || pubIso;
    const pkgCreatedAgeDays = Number(((nowMs - Date.parse(pkgCreatedIso)) / 86400000).toFixed(2));
    return {
      ...dep,
      resolvedVersion: resolvedVer,
      publishedAt: pubIso,
      ageDays,
      newlyRegisteredPackageWarning: pkgCreatedAgeDays < 30,
      verdict: ageDays >= COOLDOWN_DAYS ? "PASS" : "COOLDOWN_VIOLATION",
    };
  }

  if (dep.ecosystem === "pypi") {
    const res = await fetchJsonWithTimeout(`https://pypi.org/pypi/${encodeURIComponent(dep.name)}/json`);
    if (res.notFound) return { ...dep, verdict: "PHANTOM_NOT_FOUND" };
    if (res.networkError) return { ...dep, verdict: "OFFLINE", error: res.networkError };

    const resolvedVer = dep.version === "latest" ? res.data?.info?.version : dep.version;
    const files = resolvedVer ? res.data?.releases?.[resolvedVer] : null;
    const pubIso = Array.isArray(files) && files[0]?.upload_time_iso_8601 ? files[0].upload_time_iso_8601 : null;
    if (!pubIso) {
      return { ...dep, resolvedVersion: resolvedVer || null, verdict: "VERSION_NOT_FOUND" };
    }
    const ageDays = Number(((nowMs - Date.parse(pubIso)) / 86400000).toFixed(2));
    return {
      ...dep,
      resolvedVersion: resolvedVer,
      publishedAt: pubIso,
      ageDays,
      verdict: ageDays >= COOLDOWN_DAYS ? "PASS" : "COOLDOWN_VIOLATION",
    };
  }

  if (dep.ecosystem === "cargo") {
    const res = await fetchJsonWithTimeout(`https://crates.io/api/v1/crates/${encodeURIComponent(dep.name)}`);
    if (res.notFound) return { ...dep, verdict: "PHANTOM_NOT_FOUND" };
    if (res.networkError) return { ...dep, verdict: "OFFLINE", error: res.networkError };

    const versions = Array.isArray(res.data?.versions) ? res.data.versions : [];
    const resolvedVer = dep.version === "latest" ? res.data?.crate?.max_stable_version || res.data?.crate?.max_version : dep.version;
    const verEntry = versions.find((v) => v.num === resolvedVer);
    if (!verEntry?.created_at) {
      return { ...dep, resolvedVersion: resolvedVer || null, verdict: "VERSION_NOT_FOUND" };
    }
    const ageDays = Number(((nowMs - Date.parse(verEntry.created_at)) / 86400000).toFixed(2));
    const crateCreated = res.data?.crate?.created_at || verEntry.created_at;
    const pkgCreatedAgeDays = Number(((nowMs - Date.parse(crateCreated)) / 86400000).toFixed(2));
    return {
      ...dep,
      resolvedVersion: resolvedVer,
      publishedAt: verEntry.created_at,
      ageDays,
      newlyRegisteredPackageWarning: pkgCreatedAgeDays < 30,
      verdict: ageDays >= COOLDOWN_DAYS ? "PASS" : "COOLDOWN_VIOLATION",
    };
  }

  if (dep.ecosystem === "go") {
    const escapedMod = dep.name.replace(/[A-Z]/g, (ch) => `!${ch.toLowerCase()}`);
    const goVer =
      dep.version === "latest"
        ? null
        : dep.version.startsWith("v")
          ? dep.version
          : `v${dep.version}`;
    const url = goVer
      ? `https://proxy.golang.org/${escapedMod}/@v/${encodeURIComponent(goVer)}.info`
      : `https://proxy.golang.org/${escapedMod}/@latest`;
    const res = await fetchJsonWithTimeout(url);
    if (res.notFound || res.networkError === "HTTP_410") return { ...dep, verdict: "PHANTOM_NOT_FOUND" };
    if (res.networkError) return { ...dep, verdict: "OFFLINE", error: res.networkError };

    const pubIso = res.data?.Time || null;
    const resolvedVer = res.data?.Version || goVer;
    if (!pubIso) {
      return { ...dep, resolvedVersion: resolvedVer || null, verdict: "VERSION_NOT_FOUND" };
    }
    const ageDays = Number(((nowMs - Date.parse(pubIso)) / 86400000).toFixed(2));
    return {
      ...dep,
      resolvedVersion: resolvedVer,
      publishedAt: pubIso,
      ageDays,
      verdict: ageDays >= COOLDOWN_DAYS ? "PASS" : "COOLDOWN_VIOLATION",
    };
  }

  return { ...dep, verdict: "UNSUPPORTED_ECOSYSTEM" };
}

async function cmdCheckDeps(cwd, opts) {
  let cveApproved = null;
  if (opts.cveApproved) {
    const cve = String(opts.cveApproved).trim();
    if (!/^(?:CVE-\d{4}-\d{4,}|GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4})$/i.test(cve)) {
      failClosed("INVALID_CVE_APPROVAL_ID", {
        provided: cve,
        expected: "Valid CVE-YYYY-NNNN or GHSA-xxxx-xxxx-xxxx identifier explicitly approved by the user.",
      });
    }
    cveApproved = cve.toUpperCase();
  }

  const explicitSpecs = (opts.pkgs || [])
    .flatMap((p) => String(p).split(","))
    .map((p) => parsePkgArg(p))
    .filter(Boolean);
  const targets = explicitSpecs.length > 0 ? explicitSpecs : collectChangedDepsFromGit(cwd);

  if (targets.length === 0) {
    console.log(
      JSON.stringify({
        status: "PASS",
        checkedCount: 0,
        note: "No added or upgraded third-party dependencies detected in manifests.",
        packages: [],
      })
    );
    return;
  }

  if (opts.offline) {
    console.log(
      JSON.stringify({
        status: "OFFLINE_UNVERIFIED",
        checkedCount: targets.length,
        note: "Offline mode requested; verify 7-day release-age cooldown and registry existence before release.",
        packages: targets,
      })
    );
    return;
  }

  const results = [];
  for (const dep of targets) {
    results.push(await verifySingleDepRegistry(dep));
  }

  const phantom = results.filter((r) => r.verdict === "PHANTOM_NOT_FOUND" || r.verdict === "VERSION_NOT_FOUND");
  if (phantom.length > 0) {
    failClosed("SLOPSQUAT_OR_PHANTOM_PACKAGE", {
      phantomPackages: phantom,
      results,
      hint: "Package or version does not exist in official registry (hallucinated API/package or slopsquatting risk).",
    });
  }

  const cooldownViolations = results.filter((r) => r.verdict === "COOLDOWN_VIOLATION");
  if (cooldownViolations.length > 0 && !cveApproved) {
    failClosed("SEVEN_DAY_COOLDOWN_VIOLATION", {
      cooldownViolations,
      results,
      hint: "7-Day Dependency Release-Age Cooldown requires packages to be published >= 7 days ago unless user-approved for an urgent CVE (--cve-approved CVE-YYYY-NNNN).",
    });
  }

  const offlineItems = results.filter((r) => r.verdict === "OFFLINE");
  if (offlineItems.length > 0) {
    console.log(
      JSON.stringify({
        status: "OFFLINE_UNVERIFIED",
        checkedCount: results.length,
        offlineCount: offlineItems.length,
        packages: results,
        hint: "Registry unreachable in current environment; verify 7-day cooldown in CI or networked shell before release.",
      })
    );
    return;
  }

  const newlyRegistered = results.filter((r) => r.newlyRegisteredPackageWarning);
  console.log(
    JSON.stringify({
      status: "PASS",
      checkedCount: results.length,
      ...(cveApproved ? { cveApprovedOverride: cveApproved } : {}),
      ...(newlyRegistered.length > 0
        ? {
          slopsquattingReviewWarning: newlyRegistered.map((r) => `${r.ecosystem}:${r.name}`),
          hint: "Package itself was first created < 30 days ago; verify publisher provenance against slopsquatting.",
        }
        : {}),
      packages: results,
    })
  );
}

function findLatestQaReport(cwd, taskFilter = null) {
  const qaRoot = join(cwd, "artifacts", "qa-reports");
  if (!existsSync(qaRoot)) return null;
  const sanitizedFilter = taskFilter ? sanitizeSegment(taskFilter) : null;
  const candidates = [];

  try {
    for (const taskEntry of readdirSync(qaRoot, { withFileTypes: true })) {
      if (!taskEntry.isDirectory()) continue;
      if (sanitizedFilter && taskEntry.name !== sanitizedFilter) continue;
      const taskDir = join(qaRoot, taskEntry.name);
      for (const runEntry of readdirSync(taskDir, { withFileTypes: true })) {
        if (!runEntry.isDirectory()) continue;
        const reportAbs = join(taskDir, runEntry.name, "report.json");
        if (!existsSync(reportAbs)) continue;
        try {
          const st = statSync(reportAbs);
          const parsed = JSON.parse(readFileSync(reportAbs, "utf8"));
          const completedMs = parsed?.completed_at ? Date.parse(parsed.completed_at) : NaN;
          candidates.push({
            relPath: toPosix(join("artifacts", "qa-reports", taskEntry.name, runEntry.name, "report.json")),
            sortMs: Number.isFinite(completedMs) ? completedMs : st.mtimeMs,
            report: parsed,
          });
        } catch { /* skip malformed report */ }
      }
    }
  } catch {
    return null;
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.sortMs - a.sortMs || b.relPath.localeCompare(a.relPath));
  return candidates[0];
}

function cmdFinalCheck(cwd, opts = {}) {
  const tierNum = Math.min(4, Math.max(0, Number.isFinite(Number(opts.tier)) ? Number(opts.tier) : 2));
  const state = getTreeState(cwd, "final-check");
  const diffBase = state.head === "UNBORN_HEAD" ? EMPTY_TREE_HASH : "HEAD";
  const changedFiles = Array.from(
    new Set([...Object.keys(state.trackedDiffHashes), ...Object.keys(state.untrackedHashes)])
  ).sort();

  // 1. Diff hygiene scan across all dirty/untracked files
  const hygiene = scanDeltaHygiene(cwd, changedFiles, state, diffBase);
  if (hygiene.blockingIssues.length > 0) {
    failClosed("DIFF_HYGIENE_VIOLATION", {
      scannedFilesCount: changedFiles.length,
      blockingIssues: hygiene.blockingIssues,
      ...(hygiene.warnings.length > 0 ? { hygieneWarnings: hygiene.warnings } : {}),
    });
  }

  // 2. Check QA evidence & non-secret workspace fingerprint freshness on Tier >= 2
  const currentFp = getNonSecretDirtyFingerprint(cwd);
  let qaEvidence = null;
  if (tierNum >= 2 && !opts.allowNoQa) {
    const latestQa = findLatestQaReport(cwd, opts.task || null);
    if (!latestQa) {
      failClosed("MISSING_QA_EVIDENCE", {
        tier: `Tier ${tierNum}`,
        ...(opts.task ? { task: sanitizeSegment(opts.task) } : {}),
        hint: "Tier >= 2 tasks require a verified QA run (`factory-gate.mjs qa-run`). Pass `--tier 0`, `--tier 1`, or `--allow-no-qa` only for docs/cosmetic tasks.",
      });
    }

    const qaStatus = latestQa.report?.status;
    if (qaStatus !== "PASS" && qaStatus !== "PLATFORM_REQUIRED") {
      failClosed("UNRESOLVED_QA_STATUS", {
        reportPath: latestQa.relPath,
        qaStatus: qaStatus || "UNKNOWN",
        hint: "Latest QA report is not PASS (or PLATFORM_REQUIRED); resolve test failures before concluding.",
      });
    }

    const testedFp = latestQa.report?.tested_state?.dirty_state_fingerprint || null;
    if (!testedFp || testedFp !== currentFp.fingerprint) {
      failClosed("STALE_QA_FINGERPRINT", {
        reportPath: latestQa.relPath,
        testedFingerprint: testedFp,
        currentFingerprint: currentFp.fingerprint,
        hint: "Production or test files changed after the last QA run; re-run `factory-gate.mjs qa-run` on the final workspace state.",
      });
    }

    qaEvidence = {
      reportPath: latestQa.relPath,
      status: qaStatus,
      fingerprintVerified: true,
    };
  }

  const dependencyManifestsModified = changedFiles.filter((f) =>
    /(^|\/)(package\.json|pyproject\.toml|cargo\.toml|go\.mod)$/i.test(f)
  );

  console.log(
    JSON.stringify({
      status: "PASS",
      tier: `Tier ${tierNum}`,
      head: state.head,
      dirtyFilesCount: changedFiles.length,
      workspaceFingerprint: currentFp.fingerprint,
      ...(qaEvidence ? { qaEvidence } : { qaEvidence: "SKIPPED_FOR_LOW_TIER_OR_FLAG" }),
      ...(dependencyManifestsModified.length > 0
        ? {
          dependencyManifestsModified,
          dependencyHint: "Ensure `factory-gate.mjs check-deps` passed for modified dependency manifests.",
        }
        : {}),
      ...(hygiene.warnings.length > 0 ? { hygieneWarnings: hygiene.warnings } : {}),
    })
  );
}

async function main() {
  const args = process.argv.slice(2);
  const sub = args[0];
  let cwd = process.cwd();
  let id = "latest";
  let resetDiff = false;
  const verifyOpts = { planFile: null, strictScope: false };
  const qaOpts = {};
  const finalCheckOpts = { tier: 2, task: null, allowNoQa: false };
  const attemptOpts = { lineage: null, signature: null, action: null, newCycle: false, reason: null, statusOnly: false };
  const depOpts = { pkgs: [], cveApproved: null, offline: false };
  const rest = [];

  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--dir" && args[i + 1]) {
      cwd = resolve(args[++i]);
    } else if (args[i] === "--id" && args[i + 1]) {
      id = args[++i];
    } else if (args[i] === "--reset-diff") {
      resetDiff = true;
    } else if (args[i] === "--plan" && args[i + 1]) {
      verifyOpts.planFile = args[++i];
    } else if (args[i] === "--strict-scope") {
      verifyOpts.strictScope = true;
    } else if (args[i] === "--task" && args[i + 1]) {
      const v = args[++i];
      qaOpts.task = v;
      finalCheckOpts.task = v;
    } else if (args[i] === "--cmd" && args[i + 1]) {
      qaOpts.cmd = args[++i];
    } else if (args[i] === "--tier" && args[i + 1]) {
      const v = args[++i];
      qaOpts.tier = v;
      finalCheckOpts.tier = v;
    } else if (args[i] === "--timeout" && args[i + 1]) {
      qaOpts.timeout = args[++i];
    } else if (args[i] === "--run-id" && args[i + 1]) {
      qaOpts.runId = args[++i];
    } else if (args[i] === "--allow-zero-tests") {
      qaOpts.allowZeroTests = true;
    } else if (args[i] === "--allow-no-qa") {
      finalCheckOpts.allowNoQa = true;
    } else if (args[i] === "--lineage" && args[i + 1]) {
      attemptOpts.lineage = args[++i];
    } else if (args[i] === "--signature" && args[i + 1]) {
      attemptOpts.signature = args[++i];
    } else if (args[i] === "--action" && args[i + 1]) {
      attemptOpts.action = args[++i];
    } else if (args[i] === "--new-cycle") {
      attemptOpts.newCycle = true;
    } else if (args[i] === "--reason" && args[i + 1]) {
      attemptOpts.reason = args[++i];
    } else if (args[i] === "--status") {
      attemptOpts.statusOnly = true;
    } else if (args[i] === "--pkg" && args[i + 1]) {
      depOpts.pkgs.push(args[++i]);
    } else if (args[i] === "--cve-approved" && args[i + 1]) {
      depOpts.cveApproved = args[++i];
    } else if (args[i] === "--offline") {
      depOpts.offline = true;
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
    cmdVerify(cwd, agent, id, verifyOpts);
  } else if (sub === "scan-diff") {
    cmdScanDiff(cwd);
  } else if (sub === "attempt") {
    cmdAttempt(cwd, attemptOpts);
  } else if (sub === "check-deps") {
    await cmdCheckDeps(cwd, depOpts);
  } else if (sub === "route") {
    cmdRoute(cwd, rest);
  } else if (sub === "map") {
    await cmdMap(cwd);
  } else if (sub === "impact") {
    await cmdImpact(cwd, rest);
  } else if (sub === "qa-run") {
    cmdQaRun(cwd, qaOpts);
  } else if (sub === "final-check") {
    cmdFinalCheck(cwd, finalCheckOpts);
  } else {
    failClosed("UNKNOWN_SUBCOMMAND", { subcommand: sub });
  }
}

main().catch((err) => {
  failClosed("UNHANDLED_ERROR", { message: err instanceof Error ? err.message : String(err) });
});
