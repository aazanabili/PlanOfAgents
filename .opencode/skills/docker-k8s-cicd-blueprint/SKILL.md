---
name: docker-k8s-cicd-blueprint
description: Production Blueprints for Hardened Multi-Stage Dockerfiles, Kubernetes (K8s/Helm) High-Availability & Zero-Trust Manifests, Multi-OS GitHub Actions CI/CD (Web, Windows, Linux, Android, Apple macOS/iOS), and Cloudflare Zero-Trust Setup.
compatibility: opencode
---

# Docker, Kubernetes, Multi-OS GitHub Actions & Cloudflare Zero-Trust Blueprint Skill

Apply these battle-tested rules whenever generating container, orchestration, or CI/CD files across Web, Windows, Linux, Android, and Apple (iOS/macOS):

## 1. Hardened Multi-Stage Dockerfile Checklist
- Use exact version tags and SHA256 digests (`node:22-alpine@sha256:...`).
- **Stage 1 (`deps`):** Copy only `package.json` and `pnpm-lock.yaml`, run `pnpm install --frozen-lockfile`.
- **Stage 2 (`builder`):** Copy source, build artifacts, prune `devDependencies`.
- **Stage 3 (`runner`):** Minimal image, `USER 10001:10001` (non-root), copy only compiled build artifacts, set `NODE_ENV=production`, expose internal port, define bounded `HEALTHCHECK`.

## 2. Kubernetes (K8s / K3s) Production Checklist
- **Zero-Downtime Rollouts:** `strategy: RollingUpdate` with `maxUnavailable: 0`, `maxSurge: 1`, `terminationGracePeriodSeconds: 30`, and `preStop` sleep hook so load balancers drain connections cleanly.
- **Pod Security Standards (Restricted):**
```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities:
    drop: ["ALL"]
  seccompProfile:
    type: RuntimeDefault
```
- **Network Isolation:** Include a default-deny `NetworkPolicy` per namespace and explicit allow rules between Ingress -> App Pods -> PostgreSQL / Redis / Vector StatefulSets.
- **Database Migrations:** Run `Expand` schema migrations as a pre-upgrade Job/Hook before rolling out new replica sets (`Expand -> Migrate -> Switch -> Contract`).

## 3. Multi-OS GitHub Actions CI/CD Pipeline Architecture (`.github/workflows/`)
Every repository must implement 4 automated gates in GitHub Actions:
- **Gate 1 — Static, Clean Code & Security Preflight:** Lockfile integrity (`pnpm install --frozen-lockfile`), ESLint/Biome/Clippy/Ruff complexity checks, TypeScript `--noEmit`, secret scanning (`Gitleaks`), and dependency/container scanning (`Trivy`).
- **Gate 2 — Isolated Polyglot QA Matrix:** Spin up ephemeral PostgreSQL (`pgvector`), Redis, and Qdrant/MongoDB service containers; invoke test suites; archive `artifacts/qa-reports/<task-id>/<run-id>/report.json`.
- **Gate 3 — 5-Platform Native Build & Signing Matrix:**
  - `ubuntu-latest`: Build WebApp, Linux Desktop (`.AppImage`, `.deb`, Flatpak), and Android (`.apk`, `.aab`).
  - `windows-latest`: Build and Authenticode-sign Windows Desktop (`.exe`, `.msix`).
  - `macos-latest`: Build, code-sign, notarize, and run XCTest/Simulator checks for Apple iOS (`.ipa`) and macOS (`.dmg` / `.app`).
- **Gate 4 — Zero-Downtime Deployment & Auto-Rollback:** Deploy to VPS / Kubernetes behind Cloudflare Tunnel / mTLS, verify health endpoints, and automatically roll back on failure.

