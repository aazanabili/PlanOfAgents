---
description: Adopt an existing (brownfield) project into the Autonomous Factory (scan codebase, infer tech stack, and establish ARCHITECTURE_LOCK.md with STATUS: LOCKED (ADOPTED))
agent: architect-orchestrator
---

Activate **Mode 0 (Brownfield Adoption)** for this existing repository:

$ARGUMENTS

Follow these mandatory steps:
1. Run `node .opencode/scripts/factory-gate.mjs map` to generate `.orchestrator/REPO_MAP.md` and dispatch `@explore` to inspect package manifests (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, etc.), existing database migrations, platform clients (Web, Desktop, Mobile), and CI configs.
2. Synthesize the existing tech stack, coding patterns, and data topology:
   - Author `STACK_AND_PATTERNS_MATRIX.md` reflecting the discovered languages, frameworks, and package manager.
   - Author `DATA_TOPOLOGY.md` documenting discovered relational, vector, cache, or local-first databases.
   - Author `DESIGN.md` capturing the current UI component system and styling conventions.
   - Author or update `PRODUCT.md` capturing the current SEO/GEO baseline (indexability, rendering mode, existing `robots.txt`/sitemaps, and webmaster/analytics setup).
3. Review findings with the User (in the user's conversation language or English) and propose the adoption baseline.
4. Upon user approval, create `ARCHITECTURE_LOCK.md` with `STATUS: LOCKED (ADOPTED)`, enabling immediate usage of `/feature`, `/fix`, `/refactor`, `/ui-polish`, `/migrate`, `/audit`, and `/release` without requiring a greenfield rebuild.
5. Conclude with the mandatory 5-bullet Strict Final Report.

