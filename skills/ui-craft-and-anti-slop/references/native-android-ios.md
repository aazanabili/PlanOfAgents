# Native Android (Material 3) & Apple iOS/macOS (HIG) Platform Craft & Verification

When `cross-platform-ui` builds or reviews mobile and native applets (Flutter, React Native, Kotlin/Jetpack Compose, SwiftUI), enforce each OS's native laws so the app feels 100% first-party on that device.

---

## 1. Android Platform Rules (Material Design 3)

### The Android Slop Test
The most common cross-platform flaw is an iOS-styled or Web-styled app wearing an Android icon: a bottom bar copied from iPhone, a top-left back arrow that ignores the system Back gesture, or Cupertino switches/dialogs on Android.

### Mandatory Android Mechanics
- **Adaptive Material Navigation:** Bottom `NavigationBar` (3–5 destinations) on compact phone widths; `NavigationRail` or `NavigationDrawer` on tablets/foldables/desktop. Never stretch a phone bottom bar across a tablet!
- **Predictive System Back:** Always honor Android's system Back button and edge-swipe predictive back gesture; never trap the user.
- **Edge-to-Edge Window Insets:** Handle `statusBars`, `navigationBars`, `displayCutout`, and `ime` (keyboard) insets so content draws smoothly behind system bars without controls being covered.
- **Touch Targets & Units:** Minimum **`48x48 dp`** touch targets with `>= 8 dp` separation. Use **`sp`** units for all typography so system font-size scaling works.
- **Material 3 Color Roles & Tonal Elevation:** Use semantic roles (`primary`, `onPrimary`, `surface`, `surfaceContainer`, `outline`, `error`) and Dynamic Color (Material You on Android 12+) where appropriate.
- **Native Verification Commands (When Android Emulator/ADB is Available):**
  1. Capture real device/emulator screenshots: `adb exec-out screencap -p > artifacts/android-screen.png`
  2. Test Dark Mode: `adb shell cmd uimode night yes`
  3. Test Accessibility Font Scaling (`1.3x` to catch clipped labels): `adb shell settings put system font_scale 1.3` (restore to `1.0` after testing).

---

## 2. Apple iOS / iPadOS / macOS Platform Rules (Human Interface Guidelines — HIG)

### The Apple Slop Test
Would an iPhone or Mac user immediately spot "ported from a website or Android"? Avoid custom hamburger menus, Material ripples, floating action buttons (FABs), or broken swipe-back gestures.

### Mandatory Apple Mechanics
- **Safe Area & Dynamic Island:** Lay out strictly within Safe Area insets; never let interactive controls collide with the notch, Dynamic Island, Home Indicator, or rounded screen corners.
- **HIG Navigation:** Bottom `TabBar` for 2–5 top-level sections (sections only, never actions), standard navigation stack with large collapsible titles (`prefersLargeTitles`), and dismissible sheets for self-contained subtasks.
- **Left-Edge Swipe Back:** Keep the interactive pop gesture (`interactivePopGestureRecognizer`) alive on every pushed screen.
- **Touch Targets & Dynamic Type:** Minimum **`44x44 pt`** tappable area. Support **Dynamic Type** (`UIFontMetrics` / SwiftUI text styles) with an `11 pt` minimum floor and `17 pt` default body size.
- **Semantic System Colors, Materials & SF Symbols:** Use semantic colors (`label`, `secondaryLabel`, `systemBackground`, `separator`), native blur materials, and **SF Symbols** aligned to text baselines. Honor `UIAccessibility.isReduceMotionEnabled` with crossfades instead of large slides.
- **Native Verification Commands (When macOS / Xcode Simulator is Available):**
  1. Capture booted Simulator screenshot: `xcrun simctl io booted screenshot artifacts/ios-screen.png`
  2. Flip Dark Appearance: `xcrun simctl ui booted appearance dark`
  3. Verify large Dynamic Type truncation before sign-off.

