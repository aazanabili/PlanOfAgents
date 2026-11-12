---
name: polyglot-db-selector
description: Polyglot Database, Redis 6 Canonical Patterns, Offline-First Client Sync, and Zero-Downtime Migration (Expand-Migrate-Switch-Contract) Skill.
compatibility: opencode
---

# Polyglot Persistence, Redis & Cross-Platform Sync Engineering Skill

Use this skill when designing, migrating, or querying SQL, Redis, NoSQL, Vector databases, or local client storage (`DATA_TOPOLOGY.md`).

## 1. Decision Matrix: Which Store for Which Workload?

| Workload Type | Recommended Engine(s) | Mandatory Security & Consistency Invariants |
| :--- | :--- | :--- |
| **Core Identity, Tenancy, Billing & Double-Entry Ledger** | **PostgreSQL** (Primary SQL) | `Serializable` or `SELECT ... FOR UPDATE` row locks; `BigInt` minor units for money; Row-Level Security (RLS) + Composite FKs with `tenant_id`. |
| **In-Memory Speed, Locks, Sessions, Rate-Limiting, Queues, Pub/Sub** | **Redis / Valkey** | Enforce the **6 Canonical Redis Patterns** below; namespace keys `t:{tenant_id}:...`; never use as sole financial authority; forbid `KEYS *`. |
| **AI Embeddings, Semantic Search & Hybrid RAG (<10M vectors)** | **PostgreSQL (`pgvector`)** | Transactional with relational metadata; HNSW index; mandatory `WHERE tenant_id = $1` pre-filtering. |
| **Massive-Scale AI Vector Search (>10M–1B+ vectors)** | **Qdrant** (Rust) or **Milvus** | Payload index on `tenant_id`; Scalar/Binary Quantization; Transactional Outbox sync from PostgreSQL. |
| **Offline-First Client Persistence & Local-First Sync (Win/Linux/Android/iOS/Web)** | **SQLite (`SQLCipher`) / `PGlite` (Wasm Postgres) / `Turso (libSQL)`** synced via **`PowerSync`**, **`ElectricSQL`**, **`Rocicorp Zero`**, or **`Loro` / `Yjs` (CRDTs)** | Hardware-backed encryption key (DPAPI / libsecret / Keystore / Keychain); tenant-scoped sync buckets/shapes; causal version checks; financial actions remain `PENDING_VERIFICATION` offline. |

## 1B. Modern Local-First & Offline Sync Engine Selection

When the application requires instant `<1ms` local reads/writes and seamless offline-to-online synchronization across Web, Windows, Linux, Android, and Apple:
1. **`ElectricSQL` (Postgres $\rightarrow$ Client SQLite / `PGlite`):** Best for streaming partial Postgres "shapes" over standard HTTP/CDN to local client SQLite or in-browser/desktop **`PGlite`** (real PostgreSQL compiled to WebAssembly).
2. **`PowerSync` (Bidirectional Postgres $\leftrightarrow$ SQLite across Mobile & Desktop):** Best for production cross-platform apps (Flutter, React Native, KMP, Tauri, Web) needing strict user/tenant sync bucket rules and offline write queues backed by SQLite.
3. **`Rocicorp Zero`:** Best for reactive, zero-latency relational queries on the client with server-authoritative conflict resolution.
4. **`Turso / libSQL` (Embedded SQLite Replicas):** Best when desktop/mobile/edge nodes need embedded local SQLite replicas with automatic background sync and native vector search.
5. **`Loro` (Rust CRDTs) / `Yjs` / `Automerge`:** Best for multi-user real-time collaborative documents, canvases, or conflict-free concurrent field merging.

## 2. The 6 Canonical Redis Patterns

1. **Instant Session & Token Revocation:** Store active session IDs and revoked refresh-token JTIs with exact `TTL` for `<1ms` cross-device logout/ban enforcement across Web, Desktop, and Mobile.
2. **Distributed Locks & Durable Idempotency:** Use `SET t:{tenant_id}:idemp:{key} payload_hash NX PX 86400000` with monotonic fencing tokens to prevent duplicate mutations or double charges from mobile retries.
3. **Atomic Distributed Rate Limiting:** Execute `Sliding Window` or `Token Bucket` checks via atomic Redis Lua scripts.
4. **Real-Time Multi-Device Sync Broker:** Use `Redis Pub/Sub` or `Redis Streams` to broadcast live events across WebSocket/SSE nodes to connected Windows, Linux, Android, iOS, and Web clients.
5. **Bounded Background Queues (`BullMQ` / Streams):** Offload PDF generation, emails, `IndexNow` pings, webhook retries, and AI/RAG jobs using **BullMQ** (see Section 4 below for the 7 mandatory BullMQ laws).
6. **Tenant-Scoped Cache-Aside:** Prefix every cache key with `t:{tenant_id}:...`, invalidate explicitly on write, and configure `allkeys-lru` **strictly on the dedicated Cache Redis instance** (never on the BullMQ Redis instance).

## 3. Cross-Store Sync (Transactional Outbox) & Safe Migrations

- **Transactional Outbox:** Never dual-write to PostgreSQL and Redis/BullMQ/Vector/NoSQL inside an HTTP handler. Commit the entity + `outbox_events` row atomically in PostgreSQL, then relay idempotently to BullMQ / Vector DB / Redis via a background relay.
- **Zero-Downtime Migration Protocol (`Expand -> Migrate -> Switch -> Contract`):** Never drop or rename active columns in a single release while older mobile/desktop apps are in the wild.

## 4. Production BullMQ Architecture (When & How to Use BullMQ)

Use **BullMQ** whenever a Node.js/TypeScript backend requires background jobs, delayed execution, cron/repeatable schedules, webhook processing, multi-step workflows (`FlowProducer`), or rate-limited external API calls (for Python `uv` services use `ARQ`/`Celery`; for Rust `cargo` services use `Apalis`/`Redis Streams`).

Whenever BullMQ is used, enforce these **7 Mandatory Production Laws**:
1. **Redis `noeviction` Isolation (Critical):** BullMQ **MUST** run on a Redis/Valkey instance configured with `maxmemory-policy noeviction`. Never run BullMQ on a shared Redis instance with `allkeys-lru` or `volatile-*` eviction, as Redis will silently evict BullMQ lock/job keys under memory pressure and corrupt queues. If caching needs `allkeys-lru`, provision a separate Redis instance/deployment for Cache vs. BullMQ.
2. **Never Enqueue Inside an Uncommitted DB Transaction:** Never call `queue.add()` before the PostgreSQL transaction commits (a fast BullMQ worker can pick up the job in `<2ms` before `COMMIT` finishes and fail with missing rows, or execute a job whose DB transaction later rolled back). Use the **Transactional Outbox** or strictly post-commit hooks.
3. **Deterministic `jobId` Deduplication & Fresh Tenant Context:** Always supply a deterministic business `jobId` (e.g., `{ jobId: \`t_\${tenantId}_invoice_\${invoiceId}_v\${version}\` }`) so duplicate enqueue attempts are deduplicated natively. Validate payload schema (Zod/TypeBox) and initialize a **fresh, isolated `TenantContext` and DB transaction** inside every job attempt—never trust stale serialized roles.
4. **Memory Hygiene (`removeOnComplete` / `removeOnFail`) & DLQ:** Never leave completed or failed job hashes in Redis indefinitely. Configure bounded retention (`removeOnComplete: { age: 3600, count: 1000 }`, `removeOnFail: { age: 86400, count: 5000 }`), bounded `attempts` (`3–5`) with exponential backoff + jitter, and route permanently exhausted jobs (`UnrecoverableError` or max attempts reached) to an audited **Dead-Letter Queue (`DLQ`)**.
5. **Sandboxed Processors for CPU-Heavy Work:** Execute CPU-intensive tasks (PDF rendering, image/video processing, crypto, large parsing) in BullMQ **Sandboxed Processors** (isolated worker threads/child processes) so the Node.js event loop never stalls lock heartbeats (preventing false `stalled` job re-executions).
6. **DAG Workflows via `FlowProducer`:** For multi-step pipelines (e.g., `Parse Upload -> Generate Embeddings -> Upsert Vector Store -> Send Push Notification`), use BullMQ's atomic **`FlowProducer`** parent-child dependencies rather than fragile ad-hoc nested `queue.add()` chains.
7. **Graceful Shutdown (`worker.close()`):** Handle `SIGTERM`/`SIGINT` by calling `await worker.close()` and `await queue.close()` so active jobs finish cleanly and release locks before Kubernetes terminates the container (`terminationGracePeriodSeconds`).

