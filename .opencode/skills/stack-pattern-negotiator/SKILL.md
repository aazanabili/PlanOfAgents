---
name: stack-pattern-negotiator
description: Interactive Tech-Stack, Cross-Platform Framework, Library, and Clean/Hexagonal Architectural Pattern Negotiator. Guides selection across Web, API, Windows, Linux, Android, Apple (iOS/macOS), AI/Data, and Edge/Systems, and generates STACK_AND_PATTERNS_MATRIX.md.
compatibility: opencode
---

# Dynamic Stack, Cross-Platform Framework & Clean Pattern Negotiation Skill

Use this skill during **Stage 1A** at the start of any project or major subsystem to present, compare, and lock the optimal languages, runtimes, cross-platform frameworks, libraries, and Clean/Hexagonal coding idioms with the user before writing production code.

---

## 1. Platform-by-Platform Negotiation Menu (Best, Fastest & Most Secure Options)

When negotiating the tech stack with the user, evaluate workload, latency, memory footprint, offline requirements, and team velocity across these canonical options:

### A. Web Frontend & Full-Stack Web
- **Primary Standard (Best Ecosystem & Type Safety):** **TypeScript (`strict: true`, zero `any`)** + **Next.js (App Router)** / **React**, **SvelteKit**, or **Astro** (content-heavy/SEO-first).
- **Headless UI Behaviors & Agentic WebMCP (Recommended Opt-In, Beta-Aware):** **UI SDK (`@ui-sdk/core` + framework adapter, Vercel Labs)** offers 50+ headless interaction behaviors (accessible popups, selection, typeahead, virtualization) and a runtime agent bridge (`createAgent` / `registerTools`) for WebMCP. Offer it alongside stable options (Radix UI, Base UI, Headless UI, shadcn) for new Web/Tauri/Electron UI or for new complex components in brownfield repos. It is `0.1.x` beta: pin exact versions, apply the 7-Day Cooldown, and record the choice in `STACK_AND_PATTERNS_MATRIX.md`. If chosen, load the `ui-sdk-primitives-and-agent` skill. Not applicable to non-DOM targets (Compose, SwiftUI, Flutter).
- **High-Compute Browser Modules (Fastest & Memory-Safe):** **Rust compiled to WebAssembly (`Wasm`)** + `WebGPU` / Web Workers for client-side cryptography, media processing, CAD/canvas engines, or heavy financial calculations.

### B. Backend APIs, Microservices & FinTech Engines
- **Option 1 — Ultra-Low Latency & Maximum Memory/Concurrency Safety (`Rust`):**
  - **Rust (`cargo`)** with **Axum** or **Actix-Web** + **SQLx / SeaORM**. Zero garbage-collector pauses, compile-time data-race immunity (`Borrow Checker`), minimal RAM footprint; ideal for financial ledgers, payment switches, high-frequency APIs, and core infrastructure.
- **Option 2 — Cloud-Native High-Concurrency Services (`Go`):**
  - **Go (Golang)** with `net/http` / **Chi** / **Fiber** + **sqlc**. Fast compilation, lightweight `Goroutines`, memory-safe, simple operational profile for distributed microservices and network proxies.
- **Option 3 — Unified Full-Stack TypeScript & Edge-Ready APIs (`TypeScript`):**
  - **TypeScript (`pnpm` or `Bun`)** with **Hono** (Web-Standards router running identically on Node.js, Bun, and Cloudflare Workers with zero-codegen `hc` RPC type safety), **Fastify**, or **NestJS**.
  - **Enterprise Reliability Layer (`Effect-TS`):** Use **Effect** (`Effect<Success, Error, Requirements>`) when compile-time typed error tracking, structured fiber concurrency, automatic retries, dependency injection, and OpenTelemetry tracing are required in TypeScript.

### C. Windows & Linux Desktop Applications
- **Option 1 — Unified Lightweight Cross-Platform Desktop (`Tauri v2` — Recommended Default):**
  - **Tauri v2** (**Rust** OS-native backend + **TypeScript** WebView frontend). Produces `<15 MB` binaries, minimal RAM usage, and strict capability-based IPC ACL security across Windows, Linux, and macOS.
- **Option 2 — Pure Native Rust GUI (Zero JS/WebView):**
  - **Dioxus** or **Slint** (100% Rust across Desktop, Mobile, and WebAssembly) or **Rust + GTK4 / libadwaita** for native Linux desktop apps.
- **Option 3 — Deep Native Windows System Apps:**
  - **C# / .NET 8+ with `Native AOT`** (WinUI 3 / Avalonia UI) or **Rust (`windows-rs`)** for zero-runtime native machine code and deep Windows OS integration.
- **Option 4 — Legacy Chromium Ecosystem (When Required):**
  - Hardened **Electron** (`contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, strict `contextBridge`).

### D. Android Applications
- **Option 1 — Official Native Android (Best & Most Secure Native):**
  - **Kotlin (K2 Compiler)** + **Jetpack Compose** + **Coroutines & Structured Concurrency**, backed by Android Keystore / StrongBox.
- **Option 2 — Shared Native-Speed Core (`Rust` via `UniFFI` / `JNI`):**
  - Write performance-critical or security-critical core logic (cryptography, offline sync, parsers) in **Rust** and expose safe Kotlin bindings via **Mozilla `UniFFI`**.

### E. Apple Ecosystem (`iOS, iPadOS & macOS`)
- **Option 1 — Official Native Apple (Best, Fastest & Concurrency-Safe):**
  - **Swift 6** (with **Compile-Time Strict Concurrency Checking** eliminating data races and `ARC` deterministic memory management without GC pauses) + **SwiftUI**, backed by Apple Keychain (`WhenUnlockedThisDeviceOnly`) & Secure Enclave.
- **Option 2 — Shared Native-Speed Core (`Rust` via `UniFFI` / `XCFramework`):**
  - Share the exact same **Rust** core with SwiftUI via `UniFFI` generated Swift bindings.

### F. Unified 5-Platform Frameworks (Web + Windows + Linux + Android + Apple)
Present these modern cross-platform trade-offs when the user wants maximum code sharing across all 5 platforms:
1. **`Tauri v2` (Desktop + Mobile iOS/Android) + `TypeScript` + `Rust` Core:** Single Web UI + Rust native core across Windows, Linux, macOS, Android, and iOS.
2. **`Kotlin Multiplatform (KMP)` + `Compose Multiplatform (CMP)`:** 100% shared Kotlin business logic (`Ktor`, `SQLDelight`, `Coroutines`), with either **100% shared native-compiled UI (`Compose Multiplatform` across Android, iOS, Desktop, and Web/Wasm)** or native **SwiftUI + Jetpack Compose** shells.
3. **`Lynx (ReactLynx)` (ByteDance's Rust-Powered Dual-Threaded Mobile Engine):** Uses React/TypeScript and real CSS Grid/Flexbox with a physically separated UI thread and logic thread for instant first-frame startup and 120fps native mobile animations.
4. **`Flutter` (Dart + Impeller Engine) or `React Native (New Architecture / JSI / Fabric)`:** Mature cross-platform ecosystems with broad plugin support.
5. **`Dioxus` (Pure Rust Full-Stack Cross-Platform):** Single Rust codebase targeting Web, Desktop, and Mobile without JavaScript.

### G. AI/ML Pipelines, Modern Auth, Fast Linters, Edge Computing & Low-Level Tooling
- **Modern Authentication & Identity (`Passkeys / WebAuthn` & `OAuth 2.1`):**
  - Default to phishing-resistant **Passkeys / WebAuthn (`FIDO2`)**, **OAuth 2.1 with mandatory PKCE**, and modern TypeScript-first auth libraries (**`Better-Auth`** or `Auth.js` / `Lucia` patterns) with **`Argon2id`** password hashing and instant Redis session revocation.
- **Ultra-Fast Rust-Powered Linters & Type-Checkers:**
  - Enforce **`Biome`** or **`Oxlint`** (alongside `tsc --noEmit`) for 20x–50x faster TypeScript/JS preflight checks, **`Ruff` + `ty` / `Pyright`** for Python (`uv`), and **`cargo clippy` (pedantic)** for Rust.
- **AI / LLM / RAG Pipelines:** **Python** managed strictly via **`uv`** (never `pip`/`poetry`) + **Pydantic v2** + **FastAPI** + `mypy`/`pyright --strict` + `ruff`, paired with **Rust** for high-throughput inference/tokenization.
- **Low-Level Native C-ABI & Cross-Compilation:** **Zig** (`zig build` / `zig cc`) as a modern, memory-conscious replacement for `C/C++` toolchains and painless cross-compilation across Windows, Linux, macOS, and Android NDK.
- **Async Queues & Durable Execution Workflows:**
  - **BullMQ** (on a dedicated `noeviction` Redis instance) for fast background jobs, scheduled tasks, and DAG flows (`FlowProducer`) in Node.js/TypeScript.
  - **Temporal.io** or **Restate** (Rust-powered durable execution) when long-running financial Sagas or multi-step AI agent workflows require crash-proof deterministic state replay.

---

## 2. Clean & Hexagonal Architecture Baseline

1. **Modular Monolith First:** Default to a strict Modular Monolith with explicit domain boundaries unless independent scaling proves microservices are necessary.
2. **Hexagonal (Ports & Adapters) / Clean Architecture:** Isolate pure `domain/` and `application/` logic from `infrastructure/` and `adapters/` (HTTP, PostgreSQL, Redis, BullMQ/Temporal, Stripe, Native OS IPC).
3. **Shared Core (`packages/shared-contracts`, `packages/core-sdk`):** Centralize schemas, validation, state machines, and calculations so logic is never duplicated across the 5 platforms.
4. **Explicit Typed Errors:** Enforce `Result<T, E>`, `Effect<A, E, R>`, or Rust/Kotlin/Swift typed error unions; forbid untyped exceptions or `any`.

---

## 3. Required Deliverable: `STACK_AND_PATTERNS_MATRIX.md`

After negotiating with the user (and testing via `war-room-debate`), generate `STACK_AND_PATTERNS_MATRIX.md` containing:
- Selected languages, exact runtime versions, and package managers (`pnpm`, `uv`, `cargo`, `zig`, etc.).
- Approved frameworks and libraries per layer (Web, Desktop, Mobile, API, Auth, SQL, Redis, Local-First Sync, BullMQ/Durable Workflows, Vector, Testing, Observability).
- **"How We Use Each Library" (Idioms & Anti-Patterns Table):** Exact required coding idioms and forbidden patterns that `secops-auditor` and `conventions.test` must enforce.
