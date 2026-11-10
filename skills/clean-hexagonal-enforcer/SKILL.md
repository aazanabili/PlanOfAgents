---
name: clean-hexagonal-enforcer
description: Enforces Clean Code, Hexagonal Architecture (Ports & Adapters), Shared Core vs. Native Shell separation across 5 platforms, and quantitative static analysis gates.
compatibility: opencode
---

# Clean Code & Hexagonal Architecture Enforcement Skill

Use this skill during code generation, refactoring, and `secops-auditor` code reviews to guarantee that all generated code is easy to understand, modify, and extend in the future.

## 1. Hexagonal Architecture (Ports & Adapters) Blueprint

Every backend service and complex client module must separate concerns into 3 concentric rings:

```text
packages/ or apps/<service>/src/
├── domain/          # Pure business entities, value objects, invariants, domain events (ZERO external framework/DB imports)
├── application/     # Use cases, orchestrators, inbound/outbound Port interfaces, typed Result<T, E>
└── infrastructure/  # Adapters: HTTP controllers, PostgreSQL/ORM repos, Redis adapters, Stripe SDK, OS Native IPC bridges
```

- **Rule of Dependency:** Source code dependencies can only point **inward** (`infrastructure -> application -> domain`).
- **Future-Proof Swap Guarantee:** Replacing Redis with Dragonfly, swapping an ORM, or changing a UI framework must only require editing an adapter inside `infrastructure/`, leaving `domain/` and `application/` 100% untouched.

## 2. Quantitative Maintainability Checklist

Before marking any code task complete, verify:
1. **Single Responsibility & Modularity:** Each file/module has one clear reason to change (split files exceeding ~350 lines into focused cohesive modules).
2. **Low Cognitive & Cyclomatic Complexity (`<= 10`):** Flatten nested `if/else` chains using guard clauses (early returns) and small pure helper functions.
3. **100% Strict Typing:** Zero `any`, zero `@ts-ignore` / `# type: ignore` without documented justification, zero unsafe `.unwrap()` in production Rust code.
4. **Intention-Revealing Names & Zero Magic Values:** Replace magic numbers/strings with named constants/enums; name functions after their business intent (`revokeExpiredTenantSessions`, not `handleData`).
5. **Single Source of Truth Across 5 Platforms:** Validation schemas, DTOs, error codes, and shared client state machines live in `packages/shared-contracts` and `packages/client-core`—never copy-pasted between Web, Windows, Linux, Android, and iOS.

## 3. Automated Architecture & Conventions Gate (`conventions.test.ts` / `arch_test`)

Instead of relying solely on human memory or post-hoc prompts, every repository should maintain a fast (<1s) automated **Architecture & Conventions Test** (`tests/conventions.test.ts` or equivalent) executed by `qa-test-assurance` on every check:
- **Hexagonal Import Guard:** Fail immediately if any file inside `domain/` or `application/` imports from `infrastructure/`, `adapters/`, ORM packages, Redis clients, or UI frameworks.
- **Generated-File Integrity Guard:** Fail if any `*.generated.*` or generated contract client file was hand-edited without running the canonical code generator.
- **No Arbitrary Sleeps Guard:** Flag raw `setTimeout` / `sleep()` calls in tests or concurrency paths where deterministic condition polling or atomic barriers belong.
- **i18n Locale Completeness Guard:** Verify that every translation key added in English (`en`) has a corresponding complete entry in Arabic (`ar`) with zero missing placeholders.

