---
name: ui-craft-and-anti-slop
description: Design System Generator (DESIGN.md), Anti-AI-Slop Detector, Arabic RTL Survival Rules, Accessible Motion (GSAP/Reduced Motion), and Native Platform Slop Tests across Web, Windows, Linux, Android (Material 3), and Apple (iOS/macOS HIG).
compatibility: opencode
---

# UI Craft, Design Intelligence & Anti-AI-Slop Skill

Use this skill whenever designing, building, polishing, or reviewing user interfaces across **Web, Windows, Linux, Android, and Apple (iOS/macOS)**.

Read the companion reference files in `references/` when working on specific surfaces:
- [`references/craft-floor.md`](references/craft-floor.md) — Mechanical craft rules and Anti-AI-Slop bans for Web & Desktop.
- [`references/native-android-ios.md`](references/native-android-ios.md) — Native Android (Material 3) & Apple iOS/macOS (HIG) slop tests and emulator/simulator verification commands.

---

## 1. Canonical Design Context (`PRODUCT.md` & `DESIGN.md`)

Before building UI screens on a new project or redesigning an existing one, establish or read `DESIGN.md` at the project root:
1. **Design Dials (`Variance`, `Motion`, `Density` — Scale 1–10):**
   - **Variance (`1–10`):** `1–3` = clean centered functional layout; `4–7` = balanced editorial hierarchy; `8–10` = bold asymmetric visual storytelling.
   - **Motion (`1–10`):** `1–2` = instant/minimal transitions; `3–6` = purposeful micro-interactions & exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`); `7–10` = choreographed scroll/FLIP/GSAP sequences.
   - **Density (`1–10`):** `1–3` = spacious marketing/luxury; `4–6` = standard consumer app; `7–10` = high-density pro dashboard/IDE/trading terminal.
2. **Semantic Color Tokens (Never Raw Hex in Components):**
   - Define `surface`, `surface-elevated`, `text-primary`, `text-secondary` (tinted from the surface hue, never dead neutral gray on colored backgrounds), `accent-primary`, `border-subtle`, `status-success/warning/danger` for both Light and Dark appearances.
3. **Arabic RTL Survival Level (`full` Required):**
   - Every layout must survive `dir="rtl"` mirroring without broken directional icons, clipped Arabic typography line-heights (`line-height >= 1.5` for Arabic body text), or hardcoded `left`/`right` CSS (use logical properties: `inset-inline-start`, `margin-inline-end`, `padding-inline`, `text-align: start`).

---

## 2. The 10 Universal Anti-AI-Slop Laws

Never ship default "AI-generated template" clichés unless explicitly requested by the user:
1. **No Nested Cards:** Never put cards inside cards, or wrap every section in identical 3-column rounded cards with an icon badge on top. Use spacing, hairlines (`1px` subtle borders), or tonal surface shifts instead.
2. **No AI Purple-to-Blue Gradients or Gradient Text:** Emphasis comes from typographic scale, weight, and contrast—never from rainbow/purple gradient text.
3. **No Eyebrow/Kicker Spam Above Every Heading:** Let headings carry their own hierarchy without putting a tiny uppercase badge above every single title.
4. **No Thick Colored Left/Right Borders (>1px) on Cards/Alerts:** Use subtle full borders, tonal fills, or an icon indicator instead of `border-left: 4px solid`.
5. **No Unstyled Browser Defaults:** Always theme text `::selection`, caret color, focus rings (`:focus-visible`), scrollbars, and apply `font-variant-numeric: tabular-nums` to all tables, prices, counters, and timestamps.
6. **No Emoji as UI Icons:** Use a single coherent vector icon family (e.g., Lucide, Phosphor, SF Symbols on Apple, Material Symbols on Android) with consistent stroke width.
7. **One Authored Motion Moment:** Prefer crisp exponential ease-out transitions; in React/Web with GSAP, always use `useGSAP()` for automatic cleanup and `gsap.matchMedia()` to respect `prefers-reduced-motion: reduce`.
8. **Single State Owner:** Every durable UI state has one named owner and one obvious writer; handle all 8 states (`loading`, `empty`, `success`, `error`, `validation`, `permission_denied`, `offline_pending`, `cancelled`).
9. **Platform Authenticity:** Never ship web-styled controls or iOS Cupertino widgets on Android, and never ship Android Material ripples/FABs on iOS.
10. **Hardware-Tier Adaptation:** On mobile/desktop heavy visual views (WebGL, canvas, local AI), detect device RAM/GPU capabilities and degrade gracefully on low-tier hardware.

