# React web + React Native: how much can one design system share?

Researched 2026-12-03 for ticket `issues/02-web-rn-shared-components.md`. Numbers (versions, dates, stars) were pulled from the GitHub API / npm registry that day.

## สรุปสั้น (ไทย)

- **แนะนำทาง A: แชร์แค่ tokens แล้วแยก component package ตามแพลตฟอร์ม** ตรงกับแผน MVP อยู่แล้ว (web ใช้ MUI theme, RN ได้ tokens ก่อน) และเป็นทางเดียวที่ไม่บังคับให้ทีม web เลิกใช้ MUI
- **Universal lib (Tamagui, gluestack-ui, NativeWind, RN Web) ไม่เข้ากับโค้ด MUI ที่มีอยู่** เพราะแต่ละตัวมี component + styling engine ของตัวเอง ถ้าเอามาใช้ฝั่ง web ก็ต้องรันคู่กับ MUI หรือย้ายออกจาก MUI ไปเลย
  - Tamagui ออก major 2 ครั้งในปีนี้ (v2 พ.ค., v3 ต.ค. 2026) ถือว่าเปลี่ยนเร็ว
  - gluestack-ui v5 (มิ.ย. 2026) **เลิกซัพพอร์ต Next.js และ universal template ไปแล้ว** ตอนนี้เน้น native อย่างเดียว
  - NativeWind v5 ยังเป็น RC (docs บอกว่า "not intended for production use") ส่วน v4.2.7 คือตัว stable
- **Token JSON → RN theme ทำได้ด้วย Style Dictionary** มี transform group `react-native` ให้ (name/camel, size/object, color/css) แต่**ไม่มี format สำหรับ RN โดยเฉพาะ** ต้องใช้ `javascript/es6` หรือ `javascript/esm` + `.d.ts` แทน และต้องเขียน custom transform เองสำหรับ size (ให้ออกเป็นตัวเลขเฉยๆ) กับ typography/shadow (built-in ออกมาเป็น CSS string)
- **ทีม 2 คน:** ทาง A ไหว ภาระหลักคือ package web (MUI theme + wrapper) ส่วน RN ตอน MVP แค่เพิ่ม output ใน token build อีกตัว แต่พอถึงเฟส 2 ถ้าต้องทำ RN component เองทั้งชุดจะหนักเท่ากับดูแล lib ที่สอง ควรเลือกตั้ง RN component บน lib ที่มีอยู่แล้ว (เช่น React Native Paper) หรือให้ทีม RN ร่วมดูแล

---

## 1. The options

| | A. Shared tokens, separate component packages | B. Universal UI lib (one component set) | C. Hybrid: tokens shared, RN builds on an existing RN lib themed from tokens |
|---|---|---|---|
| Web consumers keep MUI | Yes | No (or run two systems side by side) | Yes |
| One component codebase | No | Yes | No |
| Fits MVP plan (web first, RN tokens only) | Yes, exactly | Would force RN-capable choice up front | Yes (C is A's phase 2) |
| Visual parity web vs RN | Only as good as tokens + discipline | High | Medium (depends on how far the RN lib can be themed) |
| Load on 2 devs | Low in MVP, rises in phase 2 | High: migration + tracking fast-moving upstream | Medium |

C is really "A, plus a choice for phase 2". So the real decision is A/C vs B.

## 2. Option A/C: shared tokens, per-platform components

How it looks:
- `tokens` (JSON, single source) → build step → `@org/tokens` with per-platform outputs (CSS vars / MUI theme object for web, JS/TS theme object for RN).
- `@org/web` → MUI theme + thin wrappers around MUI components.
- `@org/native` (phase 2) → RN components, ideally on top of an existing RN lib, themed from the same tokens.

Why it fits:
- MUI is web-only. `@mui/material@9.6.0` peer-depends on `react-dom` and `@emotion/react` (`npm view @mui/material peerDependencies`), so MUI components cannot be reused on RN anyway. No official MUI React Native package was found (web search turned up only third-party "MUI-like" RN libs and an old community issue, mui/material-ui#593).
- Tokens are the part that actually transfers well across platforms (colors, spacing, radii, typography scale).

Cost:
- Two component APIs to keep consistent (prop names, variants). This is a docs/review discipline problem, not a tooling one.
- Drift risk: web and RN components can look different over time. Mitigation: same tokens, same Figma components, same variant names.

Possible base libraries for RN components in phase 2 (no recommendation yet; depends on what RN teams already use, see ticket 04):
- **React Native Paper** (Material Design for RN, closest visual cousin to MUI): https://github.com/callstack/react-native-paper. Stable `5.15.5` on npm, `v6.0.0-alpha.5` released 2026-12-02, MIT, active. A major (v6) is in alpha, so expect a migration at some point.
- **Restyle** (Shopify; a typed theme system "for building UI libraries", not a component kit): https://github.com/Shopify/restyle. `2.4.5`, last release 2025-03-19. Slow-moving, which is either "stable" or "quiet"; unverified which.
- **Unistyles** (styling/theming engine): https://github.com/jpudysz/react-native-unistyles. `3.9.0` (2026-11-25). README: "Requirements: React Native 0.85+ with the New Architecture", depends on `react-native-nitro-modules`. Only works if RN teams are on New Arch.
- Plain `StyleSheet` + a tokens theme object + React context. Zero dependency, most work per component.

## 3. Option B: universal UI libraries

Common problem for all of them: they bring their own components and their own styling engine. On web that means **either replacing MUI or running two component systems in the same app** (two themes to keep in sync, two sets of Buttons). Nothing found in their docs addresses coexisting with MUI; treat that as unsupported/unverified.

### Tamagui
- Repo: https://github.com/tamagui/tamagui (MIT, ~14.3k stars, last push 2026-12-01). Latest `3.3.3` (2026-11-13).
- Parts: `@tamagui/core` (style lib, "Core depends only on React"), `@tamagui/static` (optimizing compiler, optional), Tamagui UI components. Bundler guides for Next.js, Expo, Vite, Webpack, Metro. Source: https://tamagui.dev/docs/intro/introduction
- Churn: `v2.0.0` on 2026-05-23, `v3.0.0` on 2026-10-10 (GitHub releases). v3 "removes legacy aliases and hidden wrappers, uses web-standard prop names", adds a C++ native runtime (opt-in beta, New Arch only), React Strict DOM support, and a Tailwind syntax. Source: https://github.com/tamagui/tamagui/releases/tag/v3.0.0 , https://tamagui.dev/blog/version-three
- Two breaking majors in ~5 months is a real maintenance cost for a 2-person team that would have to absorb each one for every consumer.

### gluestack-ui
- Repo: https://github.com/gluestack/gluestack-ui (~5.4k stars, by GeekyAnts). Latest `v5.0.16` (2026-12-01).
- Model: "not a pre-packaged dependency. Choose the components you need and copy-paste them directly into your Expo and React Native projects", styled with NativeWind (README).
- **v5 (2026-06-25) dropped web/Next.js**: "Next.js Support Dropped: Because NativeWind v5 currently does not support Next.js ... we have officially dropped Next.js support." Universal (Next.js + Expo) templates removed, `ui-next-adapter` deprecated. Source: https://github.com/gluestack/gluestack-ui/releases/tag/v5.0.0
- Note: v5 is built on NativeWind v5, which NativeWind itself still labels pre-release (see below).
- License: README and npm say MIT, but GitHub's API finds no LICENSE file at the repo root (the README's LICENSE link points to a file that doesn't exist). npm `@gluestack-ui/core` declares `MIT`. Worth a legal glance if chosen.
- Copy-paste model means you own the code: fine for an app, awkward for a shared lib (you'd vendor and maintain the components yourself anyway).
- Verdict: no longer a "universal" option for web as of v5.

### NativeWind
- Repo: https://github.com/nativewind/nativewind (MIT, ~8.1k stars). Stable `nativewind@4.2.7` (2026-09-14); `5.0.0-rc.2` (2026-11-30) on the `rc` dist-tag.
- v5 docs: uses "Tailwind CSS v4 and react-native-css"; banner says "This is a pre-release version of Nativewind. It is not intended for production use." On web: "Nativewind is a small polyfill for adding `className` support to React Native Web." Source: https://www.nativewind.dev/v5
- It's a styling layer, not a component library. Tailwind-based, so it doesn't map onto an MUI/Emotion web codebase.

### React Native Web (RNW)
- Repo: https://github.com/necolas/react-native-web (MIT, ~22.2k stars). Latest `0.21.4` (2026-10-08); still 0.x after many years; canary builds published daily.
- What it is: runs RN components (`View`, `Text`, `TextInput`...) in the browser via React DOM. Used by Twitter and Flipkart per docs. Source: https://necolas.github.io/react-native-web/docs/
- Direction matters: RNW lets you write components **in RN and render them on web**. To share with an MUI web codebase you'd have to rewrite web components as RN components, i.e. leave MUI. It doesn't help reuse MUI components on RN.

### React Strict DOM (RSD, Meta)
- Repo: https://github.com/facebook/react-strict-dom (MIT). npm `0.0.55`, still 0.0.x.
- "standardizes the development of styled React components for web and native ... helping teams at Meta ship features faster". Write `html.div` + `css.create`, renders DOM on web, RN on native. Examples for Expo, Next.js, Vite.
- Promising direction (Tamagui v3 also adopts it) but pre-1.0. Too early to base a department lib on.

### Summary for B
None of these lets web teams keep MUI and also share components with RN. Choosing B = a department-wide migration away from MUI on web, which is way bigger than the MVP scope and not what the map agreed.

## 4. One token JSON → RN theme

### What Style Dictionary gives you out of the box
Style Dictionary: https://github.com/amzn/style-dictionary, Apache-2.0, latest `v5.8.0` (2026-11-03). v5 needs Node 22+ and aligns reference syntax with DTCG (`{ref.foo}`). Source: https://github.com/amzn/style-dictionary/releases/tag/v5.0.0

- **Transform group `react-native`** = `name/camel`, `size/object`, `color/css`. Source: https://styledictionary.com/reference/hooks/transform-groups/predefined/
  - `size/object` turns `10px` into `{ original: "10px", number: 10, decimal: 0.1, scale: 160 }` "for React Native support". Source: https://styledictionary.com/reference/hooks/transforms/predefined/
  - `color/css` gives hex, or `rgba(...)` when there's transparency. RN accepts both.
- **No RN-specific format.** Use a JS format instead: `javascript/es6` (named exports), `javascript/esm` (default export object), `javascript/module` (CJS), plus `typescript/es6-declarations` for types. Source: https://styledictionary.com/reference/hooks/formats/predefined/
- **Composite tokens** (typography, shadow, border): built-in transforms only produce **CSS shorthand strings**; nothing outputs RN style objects.

### What you'd write yourself (small, one-time)
1. A size transform that outputs a plain number (RN dimensions are unitless numbers) instead of the `size/object` object. Most teams do this; it's ~10 lines with `StyleDictionary.registerTransform`.
2. A typography transform/format that outputs `{ fontFamily, fontSize, fontWeight, lineHeight, letterSpacing }` objects with numeric values (RN `lineHeight` is absolute, not a multiplier, so a ratio token needs converting).
3. Shadows: RN's `boxShadow` style prop accepts a web-style string or array, but **only on the New Architecture**, outset on Android 9+, inset Android 10+. Source: https://reactnative.dev/docs/view-style-props . If some RN apps are still on the old architecture, you'd need to emit legacy `shadowColor/shadowOffset/...` + `elevation` instead.
4. Output one `theme.ts` (light/dark objects) that RN teams import into whatever they use (`StyleSheet`, React context, Paper's theme, Restyle's `createTheme`, Unistyles themes).

### Existing adapters
- **@tokens-studio/sd-transforms** `2.0.3` (MIT, peer-dep `style-dictionary ^5.0.0`): transforms for tokens exported from Tokens Studio (math resolution, `ts/size/px`, CSS color/shadow, etc.). `platform` option is `'css' | 'compose'` only; **no RN/JS handling** mentioned. Only relevant if Figma tokens come out of Tokens Studio. Source: https://github.com/tokens-studio/sd-transforms
- No maintained, official "tokens → RN theme" adapter was found. The RN side is normally the custom transforms above.

So the same Style Dictionary config can have a `web` platform (CSS vars / MUI theme input) and an `rn` platform (`react-native` group + custom size/typography/shadow transforms → `javascript/esm` + d.ts) running off the same JSON. That keeps the MVP promise "RN gets tokens" cheap.

## 5. Can 2 people maintain it?

Rough judgment (not measured):

- **A, MVP (web components + RN tokens):** Yes. RN cost in MVP = one extra Style Dictionary platform + a few custom transforms + a test that the output type-checks. Main load is the web package (MUI theme mapping, wrappers, Storybook).
- **A/C, phase 2 (RN components):** This is effectively a second component library. Doable only if (a) it's built on an existing RN lib rather than from scratch, (b) scope is limited to the components RN teams actually need, and/or (c) an RN team co-owns `@org/native`. Otherwise every new web component turns into two.
- **B (universal lib):** Not realistic for 2 people right now. It means migrating every MUI web app, plus tracking upstream breaking changes (Tamagui: 2 majors in 2026; gluestack: dropped web in v5; NativeWind v5 still RC; RNW/RSD still 0.x). One upstream pivot lands on every consumer at once.

## 6. Unverified / open

- Whether any universal lib can coexist cleanly with MUI in the same web app: no official docs found; would need a spike.
- Which RN architecture (old vs New Arch) and which RN libs the RN teams use today. This decides shadow token output and whether Unistyles/Tamagui native runtime are even options. Depends on ticket 04 (team stack survey).
- Restyle activity: last release 2025-03; couldn't tell from metadata if it's "done" or winding down.
- gluestack-ui LICENSE file missing at repo root (npm says MIT).
- Tamagui's "v3 upgrade" effort for real projects: only read the release notes, not tried.
- The maintenance-load estimates in §5 are judgment, not data.
