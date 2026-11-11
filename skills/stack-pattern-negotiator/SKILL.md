---
name: stack-pattern-negotiator
description: Interactive Tech-Stack, Cross-Platform Framework, Library, and Clean/Hexagonal Architectural Pattern Negotiator. Guides selection across Web, Windows, Linux, Android, and Apple (iOS/macOS) and generates STACK_AND_PATTERNS_MATRIX.md.
compatibility: opencode
---

# Dynamic Stack, Cross-Platform Framework & Clean Pattern Negotiation Skill

Use this skill during **Stage 1A** at the start of any project or major module to negotiate and lock the optimal languages, frameworks, libraries, and Clean/Hexagonal coding idioms with the user before writing production code.

## 1. Structured Negotiation Dimensions

Evaluate workload, latency, offline requirements, and target platforms (**Web, Windows, Linux, Android, Apple iOS/macOS**) across:

1. **Core Languages & Package Managers:**
   - **TypeScript / Node.js:** `pnpm` strictly enforced (never `npm`/`yarn`), `strict: true`, zero `any`.
   - **Python:** `uv` strictly enforced (never `pip`/`poetry`), `mypy`/`pyright --strict` + `ruff`.
   - **Rust:** `cargo` for Tauri Desktop core (Windows/Linux/macOS), WebAssembly, or ultra-low-latency workers (`clippy` pedantic, zero unsafe `.unwrap()` in prod paths).
   - **Go / Kotlin / Swift:** Where high-concurrency services or native Android/iOS bridges are required.

2. **5-Platform Strategy (Shared Core + Native Shells):**
   - **Shared Contract & Core Layer (`packages/shared-contracts`, `packages/client-core`):** Write DTO schemas, API clients, state machines, and offline sync queues once.
   - **WebApp:** Next.js / React / Astro / PWA.
   - **Desktop (Windows, Linux, macOS):** **Tauri v2 (Rust + Web)** (recommended for security, small binary size, and low RAM) or hardened **Electron**.
   - **Mobile (Android & Apple iOS):** **Flutter**, **React Native (New Architecture)**, or **Kotlin Multiplatform (KMP) + SwiftUI/Jetpack Compose**.

3. **Architecture & Maintainability Pattern:**
   - **Modular Monolith First:** Default to a strict Modular Monolith with clear domain boundaries unless independent scaling proves microservices are necessary.
   - **Hexagonal (Ports & Adapters) / Clean Architecture:** Separate pure `domain/` & `application/` from `infrastructure/` & `adapters/` (HTTP, PostgreSQL, Redis, BullMQ, Stripe, Native OS IPC).
   - **Async Background Jobs & Workflows (`BullMQ`):** When the project needs background processing, scheduled jobs, webhook retries, AI/RAG pipelines, or PDF/email generation in Node.js/TypeScript, select **BullMQ** (backed by a `noeviction` Redis instance) behind an application `JobQueuePort` interface.
   - **Explicit Error Handling:** Typed `Result<T, E>` or structured domain errors across boundaries.

## 2. Required Deliverable: `STACK_AND_PATTERNS_MATRIX.md`

After negotiating with the user (and testing via `war-room-debate`), generate `STACK_AND_PATTERNS_MATRIX.md` containing:
- Selected languages, exact runtime versions, and package managers.
- Approved libraries per layer (Web, Desktop, Mobile, API, Auth, SQL, Redis, BullMQ/Queues, Vector, Testing, Observability).
- **"How We Use Each Library" (Idioms & Anti-Patterns Table):** Exact required coding idioms and forbidden patterns that `secops-auditor` must reject.

