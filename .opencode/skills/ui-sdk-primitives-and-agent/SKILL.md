---
name: ui-sdk-primitives-and-agent
description: Optional (Recommended Opt-In, Beta-aware) guide for building interactive Web/Tauri/Electron UI with UI SDK (`@ui-sdk/*`, ui-sdk.dev, vercel-labs/ui) headless behaviors, the runtime agent bridge (createAgent / registerTools / WebMCP), and its testing helpers. Load ONLY when STACK_AND_PATTERNS_MATRIX.md selects @ui-sdk/* or the task touches code importing it.
compatibility: opencode
---

# UI SDK Primitives & Agent Bridge (Opt-In)

**Scope:** DOM-based surfaces only (Web, Tauri WebView, Electron). Never apply to Jetpack Compose, SwiftUI, Flutter, or other non-DOM targets; use `ui-craft-and-anti-slop/references/native-android-ios.md` there.
**Additive only:** This skill never replaces Radix/Base UI/Headless UI/shadcn or existing project components. Use it for new components, or incrementally in brownfield repos without touching existing ones. All `ui-craft-and-anti-slop` rules still apply on top.

## 0. Verify Before Writing Code (Mandatory)

The API surface below comes from public documentation summaries and was not verified against an installed package. Before implementing:
1. Check the installed version and publish date (`pnpm view @ui-sdk/core version time --json`); enforce the **7-Day Release-Age Cooldown** and pin the exact version in `pnpm-lock.yaml` (package is `0.1.x` beta; expect breaking changes).
2. Read the official skill bundled with the package: `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`, plus https://ui-sdk.dev/docs. **If they disagree with this file, the official files win; report the drift.**
3. Install only with `pnpm` (never `npm`/`npx`). Do not use `npx skills add`.

## 1. Architecture (as documented)

- `@ui-sdk/core`: 50+ framework-agnostic behaviors (e.g. `createPopup`, `createSelection`, `createListbox`, `createRovingFocus`, `createTypeahead`, `createReorder`, `createVirtualizer`).
- `definePrimitive({ name, api, slots })`: one framework-agnostic definition of state, actions, and semantic slots. Keep it in a shared package (e.g. `packages/ui-primitives`) so the shared-core rule is respected.
- `createParts(primitive, { slot: "element" })` from `@ui-sdk/<react|vue|svelte|solid|web|angular>/primitive`: adapters expose unstyled parts.
- Styling: parts ship no styles; state is exposed via `data-*` attributes (`data-slot`, `data-open`, `data-highlighted`, `data-selected`, `data-disabled`) and CSS variables.

## 2. Craft Rules (compose with ui-craft-and-anti-slop)

1. Style only via project semantic tokens from `DESIGN.md`. Do **not** ship `@ui-sdk/core/web.css` as the final look unless `DESIGN.md` explicitly chooses it.
2. Use CSS logical properties; verify with `dir="rtl"` (Arabic survival: full).
3. Keep visible `:focus-visible` rings, `tabular-nums` on numbers, and WCAG 2.2 AA contrast; behaviors give ARIA/keyboard logic, not visual quality.
4. Do not hand-roll popup/listbox/combobox/tabs focus and keyboard logic on DOM targets when a behavior covers it (unless the project chose another headless library).

## 3. Agent Bridge Security (Mandatory When `createAgent` / `registerTools` Is Used)

The bridge lets agents `snapshot()`, `query()`, and `act()` on live UI and can register tools through WebMCP (`navigator.modelContext`). Treat it as a privileged control channel:
1. **Deny-by-default `allow`:** every `createAgent`/`registerTools` call passes an explicit `allow({ component, action })` allowlist; never `() => true`.
2. **Human confirmation** for any financial, account, permission, or destructive action (documented marker: `step.confirm` / `data-agent-confirm`; verify against official docs).
3. **Zero Client Authority:** `allow` is a UX guard, not authorization. The server re-checks authn, RBAC/ABAC, tenant scope, and amounts on every resulting request.
4. **No secrets/PII in `snapshot()`:** exclude tokens, card data, other tenants' data, and sensitive field values from exposed state.
5. **Lifecycle:** dispose the agent and unregister tools on logout, tenant switch, and unmount.
6. Untrusted page content (user text, emails, documents) must not be able to trigger `act()` without confirmation (indirect prompt injection).
7. Routing: `factory-gate.mjs route` escalates files using these APIs to Tier 2+ with `secopsRequired: true`; `mcp-seo-geo-agent` and `cross-platform-ui` are consulted.

## 4. Testing

- `@ui-sdk/core/testing` (documented): `checkPattern(root, patternName)` for WAI-ARIA pattern conformance, `setPlatform("apple" | "other")`, plus RTL and SSR checks. Use as a fast Tier 1-2 accelerator inside the project's existing runner (`vitest` via `qa-run`).
- When `createAgent` is present, add negative tests: a disallowed action is rejected, and a sensitive action requires confirmation.
- This does not replace Playwright for Tier 3-4 flows (cookies, CSP, payments, real navigation).
