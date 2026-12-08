# Platform strategy

## Web

Generate MUI theme options for palette, typography, spacing, shape, breakpoints, shadows, motion and layering. Integrate through the official ThemeProvider and component theme configuration. Keep app access to direct component imports, original props, slots, `sx`, `styled`, `useTheme` and augmentation. Map recipes by actual component keys and slots. Verify selector ordering and specificity against overlapping states, including focus plus error, and consumer overrides. Verify spacing conversion so resolved dimensions are not scaled twice. Validate Emotion cache placement, server output, hydration and first-paint theme on Next.js. [MUI themed components](https://mui.com/material-ui/customization/theme-components/) · [MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/)

## Native

Compile typed View, Text and Image style recipes with shared Native values and explicit iOS and Android overrides. Use Native events and runtime measurements for interaction and responsiveness. Preserve input control, selection, keyboard behavior, refs, callbacks, accessibility, font scaling and the underlying component's style contract. Keep activation rules separate from visual states, including disabled/loading Button and read-only TextInput. Use actual device or simulator evidence for each platform. [React Native Pressable](https://reactnative.dev/docs/0.85/pressable) · [React Native TextInput](https://reactnative.dev/docs/0.85/textinput)

| Capability risk | Proposed handling and evidence |
| --- | --- |
| CSS Grid, selectors, pseudo-elements, browser-only media queries | Treat as Web-specific. Native uses a typed equivalent where valid or an explicit fallback. Verify diagnostics on both targets. |
| Logical units and spacing | Preserve units through Core. Specify px-to-logical interpretation and explicit root baseline or fallback for rem before locking the schema. Test font scaling and platform breakpoint overrides. |
| Wide-gamut colors, multilayer shadows, gradients and filters | Classify by platform, OS, version, renderer and style category. Verify conversions or record explicit fallbacks. Use separate platform screenshots. |
| Hover, focus-visible and native touch feedback | Observe supported platform signals. Verify keyboard, pointer and touch behavior independently where applicable. |
| RTL and custom fonts | Define supported locales, asset ownership, font-family aliases and fallback metrics before fixing the recipe and theme contract. Verify directions and scaling on both OSes if in the launch matrix. |

For each component, slot, property or state, accept direct support or a reliable transformation, then try an explicit fallback. Report optional skips and transformations or fallbacks that affect fidelity. Required unsupported values and invalid configurations block compilation.

## Proposed initial compatibility matrix

These are candidate test lines. Exact patched versions, package metadata, OS and browser targets, license, maintenance, security and bundle impact need verification before pinning dependencies. Each consumer uses its own matched platform dependencies.

| Area | Candidate baseline | Evidence or remaining check |
| --- | --- | --- |
| Node.js | 22.x, at least 22.18 | Check exact patched release across all tooling. [Nx Node compatibility](https://nx.dev/docs/technologies/node/introduction) |
| pnpm | 10.x | Pin via packageManager and commit the generated lockfile. [pnpm installation](https://pnpm.io/installation) |
| Nx | 22.x | Pin all Nx plugins together and recheck support window. [Nx release policy](https://nx.dev/docs/reference/releases) |
| TypeScript | 5.9.x | Exercise SDK declarations in each consumer and keep compiler settings strict. [Nx TypeScript compatibility](https://nx.dev/docs/technologies/typescript/introduction) |
| React and React DOM | 19.2.x on Web, matching patches. React 19.2.3 on candidate Expo line | Native has no React DOM dependency. Verify any standalone Native fixture against its own peer manifest. [MUI installation](https://mui.com/material-ui/getting-started/installation/) · [Expo SDK 56](https://docs.expo.dev/versions/v56.0.0/) |
| MUI | 9.x | Check if consumers require 7.x first. Validate browser floor and corresponding Next.js integration package. [MUI v9 migration](https://mui.com/material-ui/migration/upgrade-to-v9/) |
| Emotion | 11.x | Check exact React, styled and cache peer compatibility with selected MUI patches. [MUI installation](https://mui.com/material-ui/getting-started/installation/) |
| React Native and Expo | RN 0.85.x and Expo SDK 56.x | Expo development builds for iOS and Android. Include a standalone RN fixture for portable SDK import and runtime verification. [Expo SDK 56](https://docs.expo.dev/versions/v56.0.0/) |
| Metro | RN 0.85 tooling uses Metro 0.84.x baseline. Expo uses SDK-managed Metro | Confirm Expo's actual resolved version and bundle both environments. [RN 0.85 Metro manifest](https://raw.githubusercontent.com/facebook/react-native/v0.85.0/packages/metro-config/package.json) |
| Next.js | 16.x App Router | Validate the matching MUI Emotion cache integration in a production build. Ask about Pages Router if an existing consumer requires it. [Next.js 16 guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
