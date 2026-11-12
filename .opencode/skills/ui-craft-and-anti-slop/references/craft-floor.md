# Web & Desktop Craft Floor (Mechanical Verification & Anti-Slop Rules)

Apply these checks together on every built Web (Next.js/React) and Desktop (Windows/Linux/macOS Tauri & Electron) view before declaring UI work complete.

## 1. Mechanical Verification Checklist

- **Contrast (WCAG 2.2 AA+):** Body and placeholder text `>= 4.5:1`, large text `>= 3:1`. On colored surfaces, tint secondary text from that surface's hue or foreground—never flat neutral gray.
- **Depth & Elevation:** Shadows must carry a vertical offset and soft blur layered realistically, or use tonal surface elevation in Dark Mode. A zero-offset colored glow is decoration, not elevation.
- **Spacing & Rhythm:** Tight internal grouping, generous section separation, and strictly more space above a heading than below it (`margin-block-start > margin-block-end`).
- **Typography:**
  - Body reading measure: `60ch–75ch` maximum line width.
  - Display headings: `text-wrap: balance`; body copy: `text-wrap: pretty`.
  - Numeric alignment: `font-variant-numeric: tabular-nums` on all financial amounts, tables, timers, and metrics.
  - Arabic typography: pair clean Arabic sans/naskh fonts (e.g., `IBM Plex Sans Arabic`, `Cairo`, `Tajawal`, `Readex Pro`) with balanced Latin faces and adjust `line-height` (`1.6–1.75`) so diacritics and descenders never clip.
- **Browser & Desktop Surfaces:**
  - Theme `::selection`, `caret-color`, custom scrollbars, and `:focus-visible` outlines from the semantic palette.
  - On Windows/Linux/macOS desktop apps (Tauri/Electron), match custom titlebars/window controls to the OS convention (right side on Windows/Linux, traffic lights on left on macOS), prevent accidental text selection on chrome/buttons (`user-select: none`), and preserve native keyboard shortcuts (`Ctrl/Cmd+C`, `Ctrl/Cmd+V`, `Esc`, `Tab`).
- **Actionable Copy:** Buttons name their exact action (`Save Invoice`, `Revoke Session`—never vague `Submit` or `OK`). Error messages state **what went wrong** and **how to recover**.

## 2. Refused Slop Patterns (Rewrite Immediately If Found)

- Same-size 3-column cards of `icon-in-colored-square + heading + 2 lines of muted text` repeated down the page.
- Cards nested inside other cards (`Card > Card`).
- Hero metric cliché (`huge gradient number + tiny uppercase label`) used as filler when real product workflow belongs there.
- Unnecessary modals for tasks that require neither interruption nor destructive confirmation.
- Hard neobrutalist offset shadows (`box-shadow: 4px 4px 0 #000`) unless the project's `DESIGN.md` explicitly chose neobrutalism.
- Monospace font used as a "tech costume" on ordinary prose instead of code, IDs, hashes, or financial figures.

