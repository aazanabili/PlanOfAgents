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
| **Massive-Scale AI Vector Search (>10M–1B+ vectors)** | **Qdrant** or **Milvus** | Payload index on `tenant_id`; Scalar/Binary Quantization; Transactional Outbox sync from PostgreSQL. |
| **Offline-First Client Persistence (Win/Linux/Android/iOS/Web)** | **SQLite (`SQLCipher`) / IndexedDB** | Hardware-backed encryption key (DPAPI / libsecret / Keystore / Keychain); causal version checks; financial actions remain `PENDING_VERIFICATION` offline. |

## 2. The 6 Canonical Redis Patterns

1. **Instant Session & Token Revocation:** Store active session IDs and revoked refresh-token JTIs with exact `TTL` for `<1ms` cross-device logout/ban enforcement across Web, Desktop, and Mobile.
2. **Distributed Locks & Durable Idempotency:** Use `SET t:{tenant_id}:idemp:{key} payload_hash NX PX 86400000` with monotonic fencing tokens to prevent duplicate mutations or double charges from mobile retries.
3. **Atomic Distributed Rate Limiting:** Execute `Sliding Window` or `Token Bucket` checks via atomic Redis Lua scripts.
4. **Real-Time Multi-Device Sync Broker:** Use `Redis Pub/Sub` or `Redis Streams` to broadcast live events across WebSocket/SSE nodes to connected Windows, Linux, Android, iOS, and Web clients.
5. **Bounded Background Queues (`BullMQ` / Streams):** Offload PDF generation, emails,IndexNow pings, and AI jobs with exponential backoff, jitter, fresh per-attempt tenant context, and a Dead-Letter Queue (`DLQ`).
6. **Tenant-Scoped Cache-Aside:** Prefix every cache key with `t:{tenant_id}:...`, invalidate explicitly on write, and configure `allkeys-lru` for cache partitions.

## 3. Cross-Store Sync (Transactional Outbox) & Safe Migrations

- **Transactional Outbox:** Never dual-write to PostgreSQL and Redis/Vector/NoSQL inside an HTTP handler. Commit the entity + `outbox_events` row atomically in PostgreSQL, then relay idempotently via a background worker.
- **Zero-Downtime Migration Protocol (`Expand -> Migrate -> Switch -> Contract`):** Never drop or rename active columns in a single release while older mobile/desktop apps are in the wild.

