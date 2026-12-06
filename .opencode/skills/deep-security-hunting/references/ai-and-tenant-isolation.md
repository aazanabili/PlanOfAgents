# Multi-Tenant Isolation, Concurrency/FinTech & AI/LLM Attack Classes

Use this reference when auditing Backend APIs, PostgreSQL, Redis, Vector DBs, Financial Ledgers, and MCP/WebMCP/LLM integrations.

## 1. Multi-Tenant Data & Cache Isolation Attack Classes

- **Cross-Tenant IDOR / BOLA & Nested ORM Writes:** Can an authenticated user in `Tenant A` read, update, connect, upsert, or delete a record belonging to `Tenant B` by passing `Tenant B`'s UUID in a body field, query parameter, or nested GraphQL/ORM relation?
  - *Required Control:* Derive `tenant_id` strictly from verified session context, enforce Composite Foreign Keys `(tenant_id, id)`, and enable PostgreSQL Row-Level Security (`RLS`).
- **Redis & Cache Key Cross-Contamination:** Are Redis keys, rate-limit buckets, Pub/Sub channels, or HTTP/CDN responses missing the `t:{tenant_id}:...` namespace prefix, allowing one tenant to read cached data or exhaust rate limits of another?
- **Vector Database Semantic Leakage (RAG):** Do `pgvector`, `Qdrant`, or `Milvus` similarity searches execute before filtering by `tenant_id` and ACL permissions, allowing top-K retrieval to leak embeddings/chunks from other tenants?
- **Connection Pool & Worker Context Bleed:** Does a pooled DB connection or background queue worker (`BullMQ`) retain `SET app.current_tenant_id` or user auth context from a previous request/job after an unhandled exception?

## 2. Financial Ledger, Concurrency & Idempotency Attack Classes

- **Read-Check-Write Race (Double-Spend / Overselling):** Can concurrent requests from mobile and web pass a balance/inventory check simultaneously before either commits?
  - *Required Control:* Atomic conditional updates (`UPDATE ... WHERE balance >= amount`), `SELECT ... FOR UPDATE` row locks, or `Serializable` isolation, paired with an append-only `BigInt` Double-Entry Ledger.
- **Idempotency-Key Bypass or Payload Mismatch:** What happens if a client sends the same `Idempotency-Key` with a *different* monetary amount or destination, or if two identical retries arrive while the first request is still in flight?
  - *Required Control:* Lock the idempotency key in Redis/DB (`NX`), compare the canonical payload hash, reject payload mismatches with `422/409`, and fence stale workers with monotonic tokens.
- **Webhook Replay & Forgery:** Does the webhook handler verify the raw unparsed body with timing-safe HMAC, enforce timestamp skew bounds, and deduplicate the provider `event_id` atomically before applying financial effects?

## 3. AI, LLM & MCP/WebMCP Protocol Attack Classes (OWASP Agentic Top 10)

- **Indirect Prompt Injection to Tool Execution (`ASI01` / `ASI02`):** Can untrusted external content (emails, web pages, uploaded documents, database records, user comments, GitHub issues, error logs) read by an agent or RAG pipeline inject instructions that trigger state-changing MCP/WebMCP tools or exfiltrate data via outbound URLs/images?
  - *Required Control:* Treat all retrieved data as untrusted; enforce deterministic server-side authorization on every MCP tool call; require explicit human-in-the-loop confirmation for sensitive/financial/destructive tool invocations.
- **MCP Tool Poisoning, Description Injection & Rug-Pulls (`ASI04`):** Does the system connect to unpinned third-party MCP servers whose tool descriptions/schemas could embed hidden prompt-injection directives or mutate after approval ("rug-pull")?
  - *Required Control:* Pin and review MCP server versions/digests, sanitize/bound external tool metadata, and isolate MCP processes with minimal filesystem/network/env privileges.
- **Memory/Context Poisoning & Rules-File Backdoors (`ASI06`):** Can untrusted inputs persist adversarial instructions into long-term agent memory, RAG stores, or workspace rule files (including hidden Unicode Tag `U+E0000..U+E007F` or Trojan Bidi overrides)?
  - *Required Control:* Tenant-scope and schema-validate persistent agent memory, scan configuration/rule files via `factory-mode.mjs doctor` / `factory-gate.mjs scan-diff`, and never execute untrusted repository `preinstall`/`postinstall` hooks blindly.
- **Slopsquatting / HalluSquatting Supply Chain (`ASI04`):** Were newly added packages verified to exist with established provenance and `>= 7` days release age (`factory-gate.mjs check-deps`) rather than hallucinated package names?


