---
description: Perform pre-release verification, multi-platform build checks, and release preparation across Web, Windows, Linux, Android, and Apple
agent: architect-orchestrator
---

Execute the **Release Preparation & Multi-Platform Verification Gate** for:

$ARGUMENTS

Follow these mandatory steps:
1. Run full pre-flight verification:
   - Dispatch **`qa-test-assurance`** to run the complete test suite across all target platforms, producing `artifacts/qa-reports/<task-id>/<run-id>/report.json`.
   - Dispatch **`secops-auditor`** to perform final AppSec and dependency audit (`pnpm audit`, `cargo audit`, supply-chain cooldown verification).
2. For platforms requiring specialized host hardware (e.g. Apple macOS/Xcode runner on a Windows/Linux dev host), verify whether local runtime is available; if not, flag `PLATFORM_REQUIRED` honestly in the report, and assign the creation or update of the GitHub Actions release workflow to **`worker-executor` ("The Worker")** within the release plan (never edited directly by the orchestrator).
3. Consult **`mcp-seo-geo-agent`** and **`devops-k8s-cloudflare-sre`** to verify App Store metadata, ASO, robots.txt, sitemaps, Docker container tags, and Cloudflare rules.
4. Obtain explicit User approval before modifying version numbers, tagging Git releases, or initiating publication.
5. Direct **`worker-executor` ("The Worker")** to bump version numbers, generate changelog entries, and update release manifests according to the approved plan.
6. Only after explicit User confirmation, execute release tags and publication (keeping `ask` prompts on `git commit`, `git push`, and `gh release`).
7. Conclude with the mandatory 5-bullet Strict Final Report.

