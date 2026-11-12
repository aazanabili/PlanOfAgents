---
name: deep-security-hunting
description: Coverage-Led Security Vulnerability Hunting, Adversarial Disproval, and Trust-Boundary Verification Skill (derived from Cloudflare Security Audit methodology). Covers Web, APIs, Tenancy, Local IPC, Desktop/Mobile Bridges, and AI/LLM surfaces.
compatibility: opencode
---

# Deep Security Hunting & Adversarial Verification Skill

Use this skill when `secops-auditor` conducts security reviews, threat modeling, or full codebase security audits across **Web, Backend/APIs, Windows, Linux, Android, and Apple (iOS/macOS)**.

Read the specialized hunting guides in `references/`:
- [`references/desktop-mobile-ipc-attacks.md`](references/desktop-mobile-ipc-attacks.md) — Attack classes for Desktop/Mobile apps, WebView/Native Bridges, Local IPC (Named Pipes, Unix Sockets, XPC, Binder, DBus), Privileged Helpers, and Account-Switch Leakage.
- [`references/ai-and-tenant-isolation.md`](references/ai-and-tenant-isolation.md) — Attack classes for Multi-Tenant Data/Cache/Vector Isolation, Prompt Injection to Tool Execution, and Financial/Concurrency Races.

---

## 1. Core Security Audit Principles (Zero Noise, Real Impact)

1. **Trust-Boundary Proof Required:** A security finding is only valid when there is a concrete attacker starting capability, an entry channel, a crossed trust boundary (e.g., anonymous -> authenticated, User A -> User B, Tenant A -> Tenant B, untrusted WebView -> native OS shell), and an unauthorized security/financial outcome.
2. **Adversarial Self-Disproval Before Reporting:** Before reporting any vulnerability candidate, actively attempt to **disprove** it by checking upstream middleware, database RLS policies, schema validators, OS sandbox entitlements, or framework defaults.
3. **Defense-in-Depth Gaps vs. Real Vulnerabilities:**
   - If Layer A (e.g., parameterized SQL or strict schema validation) completely blocks the attack, the absence of Layer B is a **`Hardening Note`**—never report it as a critical/blocking vulnerability that halts delivery.
4. **The Three Verdicts (+ Hardening Note):**
   - **`confirmed`**: Complete source trace from untrusted input to boundary violation with verified exploitability. Blocks release (`FAIL`).
   - **`needs_validation`**: Plausible boundary flaw where a decisive fact depends on external runtime/packaging/OS configuration (e.g., production Cloudflare WAF rule, code-signing entitlement, or installer ACL not visible in source). State the exact missing fact to verify.
   - **`rejected`**: Candidate disproved by an existing control.
   - **`hardening_note`**: Non-exploitable defense-in-depth improvement.

---

## 2. Six-Step Structured Audit Workflow

1. **Reconnaissance:** Map trust boundaries, entry points (HTTP, WebSocket, Webhook, CLI, Deep Links, IPC, MCP/WebMCP), identities/tenants, and sensitive sinks (SQL, Redis, Ledger, Filesystem, Shell, Native Bridges).
2. **Supply-Chain & 7-Day Cooldown Check:** Verify lockfiles, check for known CVEs, and ensure newly added or upgraded third-party packages satisfy the **7-Day Minimum Release-Age Policy** (unless an approved CVE fix).
3. **Coverage-Led Hunting:** Systematically inspect each trust boundary against the attack classes in `.opencode/rules/02-cross-platform-security-policy.md` and `references/`.
4. **Adversarial Candidate Disproval:** Trace dataflow and guards to eliminate false positives.
5. **Minimal Safe Remediation:** Provide the smallest complete code/config fix that closes the boundary violation without breaking Hexagonal architecture.
6. **Evidence Matrix Synchronization:** Record verified outcomes in `SECURITY_EVIDENCE_MATRIX.md` (Section J2).

