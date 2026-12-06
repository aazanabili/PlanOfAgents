---
description: Perform pre-release verification, multi-platform build checks, and release preparation across Web, Windows, Linux, Android, and Apple
agent: architect-orchestrator
---

Execute the **Release Preparation & Multi-Platform Verification Gate** for:

$ARGUMENTS

Follow these mandatory steps:
1. Run `node .opencode/scripts/factory-gate.mjs map` and full pre-flight verification (running `node .opencode/scripts/factory-gate.mjs snapshot` before each subagent turn and `node .opencode/scripts/factory-gate.mjs verify <agent-id>` after each turn):
   - Dispatch **`qa-test-assurance`** to run the complete test suite across all target platforms, writing `artifacts/qa-reports/<task-id>/<run-id>/report.json` and returning the compact receipt.
   - Dispatch **`secops-auditor`** to perform final AppSec and dependency audit (`pnpm audit`, `cargo audit`, supply-chain 7-day cooldown verification) and return the compact receipt.
2. For platforms requiring specialized host hardware (e.g. Apple macOS/Xcode runner on a Windows/Linux dev host), verify whether local runtime is available; if not, flag `PLATFORM_REQUIRED` honestly in the report, and assign the creation or update of the GitHub Actions release workflow to **`worker-executor` ("The Worker")** within the release plan (never edited directly by the orchestrator).
3. Consult **`mcp-seo-geo-agent`** and **`devops-k8s-cloudflare-sre`** in parallel via Compact Task Cards (`.orchestrator/proposals/mcp-*` and `a10-*`), passing only release-relevant `READ_FILES` and `ACTIVE_DOMAINS` matching the actually shipped target platforms to `mcp-seo-geo-agent`, to verify App Store metadata, ASO, `robots.txt`, sitemaps, staging/preview `X-Robots-Tag: noindex`, CDN/WAF bot-rule alignment with the AI Crawler Matrix, Docker container tags, and Cloudflare rules; ensure **`qa-test-assurance`** executes the SEO smoke suite and Lighthouse CI gate (`> 90/100` across 3 runs).
4. Obtain explicit User approval before modifying version numbers, tagging Git releases, or initiating publication.
5. Run `factory-gate.mjs snapshot`, direct **`worker-executor` ("The Worker")** to bump version numbers, generate changelog entries, and update release manifests according to the approved plan, run `factory-gate.mjs verify worker-executor`, and verify final QA/diff-hygiene parity via `node .opencode/scripts/factory-gate.mjs final-check --tier 4`.
6. Only after explicit User confirmation, execute release tags and publication (keeping `ask` prompts on `git commit`, `git push`, and `gh release`).
7. Conclude with the mandatory 5-bullet Strict Final Report.

