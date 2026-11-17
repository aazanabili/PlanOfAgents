---
description: Critique, polish, and harden UI screens/components to eliminate AI Slop and enforce Native Platform Craft across Web, Desktop, and Mobile
agent: architect-orchestrator
---

Consult **`cross-platform-ui`** to load the **`ui-craft-and-anti-slop`** skill (including `references/craft-floor.md` and `references/native-android-ios.md`), prepare a comprehensive UI review and polish plan (`Critique + Polish + Harden`), write the approved plan in `.orchestrator/plans/ui-polish-<component-name>.md`, and direct **`worker-executor` ("The Worker")** to execute the polish on:

$ARGUMENTS

Follow these mandatory steps:
1. Run `node .opencode/scripts/factory-gate.mjs route <target-files...>`. Default is `Tier 1` (Cosmetic/Presentation), or elevated to `Tier 2/3` with `secopsRequired: true` if the router or diff detects untrusted HTML/URL sinks, financial figures, permissions, or authentication states. Verify compliance with `DESIGN.md`, contrast (`WCAG 2.2 AA >= 4.5:1`), spacing rhythm, numeric alignment (`tabular-nums`), and full bidirectional layout support (`RTL Survival: full`).
2. If the router outputs `"SPECIALISTS": "NONE"`, author `.orchestrator/plans/ui-polish-<component-name>.md` directly; otherwise consult **`cross-platform-ui`** via a Compact Task Card (`.orchestrator/proposals/a5-<slug>.md`). Detect and eliminate all **AI Slop** tells (nested cards inside cards, purple-blue AI gradients, low-contrast muted gray text, redundant eyebrow pills, or unstyled `::selection`/scrollbars/focus rings).
3. For **Android** or **Apple (iOS/macOS)** targets, enforce the native platform craft checks (`Android Material 3 Slop Test` or `Apple HIG Slop Test`) and verify Dark Mode and font scaling (`1.3x` / `Dynamic Type`).
4. Run `node .opencode/scripts/factory-gate.mjs snapshot`, execute all production file edits in a single session via **`worker-executor` ("The Worker")**, and verify via `node .opencode/scripts/factory-gate.mjs verify worker-executor`.
5. Dispatch **`qa-test-assurance`** (and **`secops-auditor`** when `secopsRequired: true` or `Tier >= 3`) in parallel for `Tier 1–2` or sequentially for `Tier 3`, and conclude with the mandatory 5-bullet Strict Final Report.
