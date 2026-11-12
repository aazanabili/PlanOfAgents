---
description: Critique, polish, and harden UI screens/components to eliminate AI Slop and enforce Native Platform Craft across Web, Desktop, and Mobile
agent: architect-orchestrator
---

Consult **`cross-platform-ui`** to load the **`ui-craft-and-anti-slop`** skill (including `references/craft-floor.md` and `references/native-android-ios.md`), prepare a comprehensive UI review and polish plan (`Critique + Polish + Harden`), write the approved plan in `.orchestrator/plans/ui-polish-<component-name>.md`, and direct **`worker-executor` ("The Worker")** to execute the polish on:

$ARGUMENTS

Follow these mandatory steps:
1. Assign Risk Tier `Tier 1` (Cosmetic/Presentation) by default. If the polish modifies financial figures, currency formatting, permissions, or authentication displays, escalate immediately to `Tier 3` and require SecOps auditing. Verify compliance with `DESIGN.md`, contrast (`WCAG 2.2 AA >= 4.5:1`), spacing rhythm, numeric alignment (`tabular-nums`), and full bidirectional layout support (`RTL Survival: full`).
2. Detect and eliminate all **AI Slop** tells (nested cards inside cards, purple-blue AI gradients, low-contrast muted gray text, redundant eyebrow pills, or unstyled `::selection`/scrollbars/focus rings).
3. For **Android** or **Apple (iOS/macOS)** targets, enforce the native platform craft checks (`Android Material 3 Slop Test` or `Apple HIG Slop Test`) and verify Dark Mode and font scaling (`1.3x` / `Dynamic Type`).
4. Execute all production file edits exclusively via **`worker-executor` ("The Worker")** and verify build/typecheck integrity.
5. Dispatch **`qa-test-assurance`** to verify visual/accessibility/RTL checks. If escalated to `Tier 3`, dispatch **`secops-auditor`** to audit security and privilege presentation. Emit reports and conclude with the mandatory 5-bullet Strict Final Report.
