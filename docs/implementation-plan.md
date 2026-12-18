# Implementation plan

## Progress

Phase 0 is **Verified**. The owner confirmed a greenfield launch. Phase 1 is **Verified** for the foundation scope on Node 22.23.5 and pnpm 10.34.2. Phase 2 is **Verified** for the schema and validation scope. Phase 3 is **Verified**. The owner delegated the precedence decision and the documented order was adopted. Phase 4 is **Verified** for compiler infrastructure. Phase 5 is **In progress** with the initial Web slice **Verified**. Phase 6 is **Verified** for the Native adapter slice. Phase 7 is **In progress** with ten Native foundation exports and seven interactive controls implemented. The owner deferred device verification and authorized starting Phase 8. Phase 8 is **Verified in available environments for the initial slice**. Phase 9 local distribution is **Verified**. The first release candidate, `1.5.0-rc.1`, is published on GitHub Packages.

### Phase 1 foundation

The private pnpm/Nx workspace includes strict TypeScript, tagged playground projects, ESLint dependency rules, Node tests, GitHub Actions configuration and a generated lockfile. The three playgrounds use Vite with direct MUI usage, Next.js App Router, and Expo with React Native primitives. SDK integration and internal modules follow their owning phases.

The lockfile resolved Nx 22.7.12, TypeScript 5.9.3, ESLint 10.16.0, MUI 9.6.0, Emotion React 11.14.0 and Styled 11.14.1, Vite 7.3.8, Next 16.4.6, React and React DOM 19.2.3, Expo 56.0.24 and RN 0.85.3. The Expo Metro wrapper resolved Metro 0.84.5. ESLint moved from 9 to 10 because the registry marked the resolved 9.x version unsupported. The boundary tests now assert the specific tag-based denial when Nx also reports an undeclared dependency.

| Acceptance gate | Evidence |
| --- | --- |
| Clean installation | Registry access restored. `pnpm install` generated the lockfile. `pnpm install --frozen-lockfile` passed in a fresh workspace copy with no installed modules or build outputs. |
| TypeScript compilation | `pnpm typecheck` passed for all three playgrounds, including Next.js route type generation. |
| Lint and dependency constraints | `pnpm lint` passed. `pnpm test:integration` passed two cases proving the Web and Native project tags reject imports of the opposite framework. |
| Unit test infrastructure | `pnpm test` passed both workspace tests. Coverage was outside this foundation check. |
| Independent playground development | `pnpm dev:web`, `pnpm dev:next` and `pnpm dev:native` ran concurrently and each returned HTTP 200 from its local endpoint. `pnpm build` passed Vite and Next.js builds and Expo exports for iOS and Android. Vite reported dependency warnings for client directives in MUI while bundling the client app. `pnpm --filter playground-native exec expo export --platform ios --platform android --source-maps --output-dir /tmp/yakgin-metro-audit` also passed. Neither Native source map contained MUI, Emotion or React DOM modules. |
| Platform-free Core boundary | Core layer restrictions are configured. The future Core implementation and its plain-Node tests are owned by Phase 3. |

Git metadata is absent from the workspace, so the GitHub Actions workflow was verified through its local commands. Native device and simulator runs remain for later platform verification.

### Phase 2 JSON contract

The owner approved a documented DTCG token subset, named theme snapshots, WCAG 2.2 AA for Web and explicit Native accessibility verification. The initial contract uses logical directions and family names, with additional launch RTL and custom-font requirements deferred until identified.

Added the Draft 2020-12 schema, valid editable template and Button/TextInput reference configuration, a private framework-independent TypeScript schema project, structural and semantic validators, fixture tests and a CLI integrated into CI. The [format guide](specifications/universal-design-system.md) links to the detailed specifications and describes the future extractor contract. Ajv 8.20.0 (MIT) handles Draft 2020-12 validation against the trusted local schema. jsonc-parser 3.3.1 (MIT) detects duplicate keys that native JSON parsing would discard. These dependencies are scoped to validation tooling and are absent from playground runtime imports.

| Acceptance gate | Evidence |
| --- | --- |
| Reference and template | `pnpm validate:config` passed both files. `pnpm validate:config tests/schema/fixtures/minimal.valid.json` passed. |
| Structural and semantic failures | `pnpm test` passed 13 tests, including 11 schema tests. The fixture `pnpm validate:config tests/schema/fixtures/missing-reference.invalid.json` exited 1 and reported the affected slot property. Tests cover invalid fields, aliases, types, cycles, modes, slots, orders, compound conditions and platform override isolation. |
| Workspace and isolation | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test:integration` and `pnpm build` passed. The schema runs in plain Node; no platform frameworks are part of its interface or dependencies. |
| Coverage | `node --test --experimental-test-coverage --test-coverage-include='packages/schema/src/*.ts' tests/schema/validation.test.mjs` reported 96.70% lines and 91.06% branches for executable schema sources. |
| Extractor readiness | The documented contract and CLI allow independent producers to emit and validate Universal JSON. Adapter rendering and application of style precedence belong to later phases. |

### Phase 3 Universal Core

Implemented a framework-independent engine for typed tokens, theme selection, breakpoints, compound and state rules, style merges, and target/OS overrides. Successful construction snapshots validated input. Queries return immutable data with dependency lists or winning declaration paths. Per-context token, theme and breakpoint caches avoid repeating static work. The [Core guide](architecture/universal-core.md) documents the interface, errors and interaction eligibility.

The schema validator and Core now share the token evaluator for reference, type, composite and cycle behavior. The ESLint exception for the canonical JSON schema is scoped to its exact import in the schema entry file. Adapters will choose when capability limitations require using a preserved fallback.

| Acceptance gate | Evidence |
| --- | --- |
| Plain Node and framework isolation | `pnpm typecheck`, `pnpm lint` and `pnpm test:integration` passed. Three boundary tests include rejection of React Native imports in the Core. |
| Resolution, determinism and immutable input | `pnpm test` passed 25 tests, including 12 Core tests covering dependencies, caching, snapshots, fallback and reset semantics, alias limits, and query errors. |
| Theme, state and target behavior | Tests verify composite aliases under theme overrides, focus plus error, disabled and pressed, width thresholds and the universal, Web, Native and OS precedence cases. |
| Regression gates | `pnpm install --frozen-lockfile`, `pnpm validate:config` and `pnpm build` passed, including both Expo exports. |
| Coverage | `node --test --experimental-test-coverage --test-coverage-include='packages/core/src/*.ts' --test-coverage-include='packages/schema/src/*.ts' tests/core/engine.test.mjs tests/schema/validation.test.mjs` measured 99.42% lines and 90.42% branches for Core and 98.31% lines and 91.16% branches combined. |

An informal reference-config benchmark under Node 22.23.5 averaged 2.31 ms for engine initialization over 100 iterations and 0.030 ms for a warm Button resolution over 10,000 iterations. Warm token and theme reads each averaged approximately 0.0003 ms over 20,000 iterations. These are local observations without performance thresholds.

Phase 4 can now define the normalized compiler input and adapter contract, add capability reporting, and verify reproducible generation with isolated build targets. Platform rendering, selector specificity, and real device interactions follow the compiler phase.

### Phase 4 compiler and adapter infrastructure

Implemented the framework-neutral adapter contract, target registration, normalized build input, capability evaluation, diagnostics and artifact verification. Core recipe layers now feed both runtime resolution and compilation. Theme and platform token references resolve before lowering. Ordered variant, state and responsive predicates remain available for adapter mapping without expanding combinations.

The compiler preserves required declarations by using supported or equivalent values and compatible explicit fallbacks. Unsupported optional capabilities generate warnings. Required failures prevent output. Successful builds produce metadata with a canonical configuration SHA-256, an artifact manifest, universal data, and human-readable and JSON reports. The artifact writer stages and verifies files, rejects unsafe or colliding paths, and refuses to replace unmanaged or modified output.

| Acceptance gate | Evidence |
| --- | --- |
| Shared normalized input and target isolation | Compiler tests pass the same frozen normalized object to fixture Web and Native adapters. Each receives only its target-context rules and resolved values. Neither platform framework is a compiler dependency. |
| Capability and validation behavior | Eight compiler tests cover invalid input, target registration, multi-level capability decisions, explicit fallbacks, required errors, artifact collisions and protected output replacement. |
| Reproducibility and output verification | Two `pnpm compile:design-system configs/design-system.json <output>` runs each produced eight verified files. `diff -rq` found no differences. The invalid fixture exited 1 and left its output directory absent. |
| Workspace regression checks | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm validate:config`, `pnpm test`, `pnpm test:integration` and `pnpm build` passed. The test commands passed 36 cases in total. |
| Coverage | `node --test --experimental-test-coverage --test-coverage-include='packages/compiler/src/*.ts' tests/compiler/compiler.test.mjs` measured 96.53% lines and 90.60% branches. |

The Phase 4 CLI emits the universal artifact set. Production MUI and Native outputs await Phases 5–6. Start with the MUI Button and TextField slice, then verify both platforms before expanding mappings once slice sequencing is confirmed. [Compiler guide](architecture/compiler.md)

### Phase 5 Web vertical slice

Implemented the production MUI build adapter and a private Web provider using generated theme options. Button and TextInput lower to direct MUI Button and TextField usage. The Web slice applies global tokens and preserves original props, slot props, style APIs and consumer overrides. Vite and Next.js use the same generated preset. The Next.js example uses the official App Router Emotion integration. The [MUI coverage guide](adapters/mui.md) maps the supported slots, properties, variants, states and limitations, and the [pinned inventory](requirements/mui-inventory.md) records upstream availability.

| Slice gate | Evidence |
| --- | --- |
| Resolved global values and typed themes | `pnpm compile:web` emitted the Web preset and augmentation. `pnpm typecheck` verified a custom typography variant and the custom tablet breakpoint in both Web apps. Adapter unit tests cover palette, spacing, shape, shadow, motion, breakpoints and capability reporting. |
| Browser behavior and consumer overrides | `pnpm test:web` passed both production Chromium suites. Tests verified direct MUI components, hover-independent pressed styling, focus visibility, focus plus error, responsive padding, loading behavior, original slot props, `sx` precedence and named/explicit mode switching. The browser also exercised `styled`, `useTheme` and typed token access in the playground. |
| Next.js first paint and hydration | Chromium with JavaScript disabled verified dark page and input styles and Emotion rules in the document head. With JavaScript enabled it verified hydration, interactivity and preference changes. |
| Web runtime isolation | Vite sourcemaps and Next.js production browser sourcemaps, generated with `DESIGN_SYSTEM_BUNDLE_AUDIT=1`, were inspected. No React Native, Expo, Core, schema, compiler or build adapter source paths appeared across 255 Vite paths and 440 Next.js paths. |
| Workspace regression | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm validate:config`, `pnpm compile:design-system`, `pnpm test`, `pnpm test:integration` and `pnpm build` passed. The unit, boundary and browser test commands passed 41 cases total. |
| Coverage | `node --test --experimental-test-coverage --test-coverage-include='packages/mui-adapter/src/*.ts' tests/web/adapter.test.mjs` measured 95.62% lines and 76.63% branches for the Web build adapter. |

Chromium required private copies of the workspace host's missing NSPR, NSS and ALSA shared libraries. CI is configured to install Playwright browser dependencies. TextInput adornment recipe slots remain unsupported and produce diagnostics. Divergent non-palette globals in system mode emit a warning and use the light snapshot globally, while named modes use their own full snapshot. No full accessibility audit, additional browser matrix or packed-consumer verification is claimed here. The next slice is the Native adapter using the same two recipes.

### Phase 6 React Native adapter slice

Compiled the shared Button and TextInput design into separate iOS and Android presets. The Native provider and hooks use React Native appearance, window dimensions and layout direction, and retain dynamic recipe predicates. The Expo playground uses real Pressable and TextInput primitives to supply state signals. The [Native adapter guide](adapters/native.md) records the unit, property, timing and platform capability rules.

The build-orchestration scripts are typechecked separately from the framework-neutral compiler project. This keeps compiler checks independent of React Native's ambient declarations. The compiler and runtime entry points remain separate. The Expo app alone adds the SDK 56-matched `expo-system-ui@56.0.5` (MIT) for Android automatic appearance.

| Slice gate | Evidence |
| --- | --- |
| Compiled styles and isolation | `pnpm compile:native` produced ten verified artifacts. `pnpm typecheck` checked generated declarations against React Native 0.85.3 style types. The joint adapter test verifies that the MUI and Native presets share the same source configuration identity. |
| Modes, responsive and Native states | Six adapter tests verify iOS and Android overrides, explicit and system modes, width thresholds, state predicates, typed slots, reset behavior, typography, layout direction, motion, and capability fallbacks. The iOS and Android TextInput minimum heights resolve to 44 and 48 respectively. |
| Unsupported and required behavior | Tests verify optional and required diagnostics, a rem fallback, rejection of text properties on view slots, wide-gamut skips, conditional shadows and pointer-only hover. |
| Native Metro isolation | `pnpm test:native:bundle` exported and inspected both production Metro source maps. The audit verified the Native provider and resolver and found no MUI, Emotion, React DOM, React Native Web, Core, schema, compiler or Web adapter source modules. |
| Regression gates | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm validate:config`, `pnpm test`, `pnpm test:integration` and `pnpm build` passed. The test totals are 42 unit, four boundary, two Chromium and one Metro bundle audit. `pnpm --filter playground-native exec expo config --type public --json` confirmed automatic appearance for the iOS and Android playground. |
| Coverage | `node --test --experimental-test-coverage --test-coverage-include='packages/native-adapter/src/*.ts' tests/native/adapter.test.mjs` measured 94.26% lines and 70.25% branches. The pure Native recipe resolver reached 97.83% lines and 92.86% branches. |

The conservative Android target reports unsupported box shadows unless its minimum API is provided. The initial profiles omit Web-style focus-visible, unsupported gradients, and hover on touch-only devices. Expo exports and unit tests verify adapter behavior and runtime graph isolation. Device or simulator checks for native focus, text entry, accessibility and rendering remain open. Phase 7 starts with the themed Native Button and TextInput components.

### Phase 7 Native Button and TextInput

The Native SDK exports a themed Button built on Pressable and a themed TextInput that retains one React Native TextInput as the focusable element. Both use generated recipes and apply consumer styles after resolved slot styles. Button preserves Pressable state callback styles and blocks activation while disabled or loading. TextInput preserves callback and ref behavior, including read-only, disabled, controlled and uncontrolled usage. The Expo playground exercises the SDK controls directly. [Button API](components/native-button.md) · [TextInput API](components/native-text-input.md)

| Slice gate | Evidence |
| --- | --- |
| Native component behavior | `pnpm test:native:components` passed five React Native Testing Library tests covering callbacks, refs, press style arrays and callbacks, loading and disabled semantics, editable and read-only behavior, controlled and uncontrolled input, theme and size selection. The tests use React Native's Jest mocks. |
| Native production bundles | `pnpm build` produced Expo iOS and Android exports. `pnpm test:native:bundle` located both controls and the Native provider in each Metro source map and found no Web framework or compiler source modules. |
| Independent Web tarballs | An independent Vite consumer installed each temporary archive with `npm install <archive>`, passed `tsc -p tsconfig.json`, built production sourcemaps and opened the resulting app in Chromium. The upgraded archive changed the tested Button color from RGB(27, 66, 166) to RGB(84, 46, 163), radius from 8 to 12 px, and minimum height from 44 to 48 px. The install excluded React Native and the consumer source checksum stayed unchanged. |
| Independent Native tarballs | An independent Expo consumer installed each archive, passed TypeScript, and ran `expo export --platform ios --platform android --source-maps`. Both maps included the packed Native entry and excluded MUI, Emotion and React DOM, and bundled output changed after upgrade. The Expo consumer source checksums stayed unchanged. |
| Rollback | Reinstalling the original archive restored all three measured Web styles. On iOS and Android, the rollback export restored the original source set and source contents, including the packaged Native entry. The rebuilt Hermes bytecode hashes differed from the baseline exports. Bytecode reproducibility remains unverified. |
| Packed Web declaration regression | Independent TypeScript compilation exposed missing MUI augmentations in emitted declarations. `pnpm test:web` now checks that the Web entry's declarations retain the generated augmentation import for custom breakpoints and typography. Both independent Web installs compiled with the fix. |
| Workspace regression and coverage | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm validate:config`, `pnpm compile:design-system` and `pnpm build` passed. `pnpm test`, `pnpm test:integration`, `pnpm test:web`, `pnpm test:native:components` and `pnpm test:native:bundle` passed 55 checks. `pnpm --filter @design-system/native exec jest --runInBand --coverage --collectCoverageFrom='src/{Button,TextInput,accessory}.tsx'` measured 86.66% lines and 86.48% branches for the three component source files. |
| Actual device behavior | Pending on iOS and Android. Verify touch and disabled/loading activation, focus and error styles during entry, keyboard and read-only behavior, ref focus and clear, style overrides, VoiceOver and TalkBack, font scaling, and touch target size. The current Linux workspace has no connected mobile runner or installed Android SDK. |

Both temporary archives were verification builds using separate SDK entry points. Phase 8 extended those checks to independent packed Next.js. Final release artifact verification belongs to Phase 9. Coverage expansion follows the joint checkpoint and owner confirmation of launch scope. [Native component composition decision](architecture/decisions/0009-native-control-composition.md)

#### Device acceptance checklist

Start the Expo playground with `pnpm dev:native` and open it on each platform. Record the OS/version, device or simulator, color mode, and font scale alongside any screenshots and findings.

1. Tap **Save** and check that the press style is visible and the count increases once. Turn loading on, check that the label stays visible beside the indicator, and confirm that tapping Save leaves the count unchanged. Turn loading off and check that Save works again.
2. Use **Focus email** and check that the input receives focus and opens the email keyboard. Type an invalid address while focused and check that both the error feedback and focus are visible. Use **Clear email** and check that the value and error clear. Try typing into both read-only and disabled examples and verify their distinct accessibility states.
3. Repeat the interactions with VoiceOver on iOS and TalkBack on Android. Check the Button role, label, busy and disabled announcements where supported, the input label and error feedback, and reading order. Increase the system text size and check touch targets, scrolling, and legibility with the keyboard open. Check light and dark modes and record expected platform differences.

### Phase 8 consumer and visual validation

Added shared fixture identifiers and expectations to a framework-free private workspace project. Vite and Next.js use direct MUI controls and Expo uses the SDK's Native controls. The current inventory covers primary, pressed, disabled and outlined Button and focused and focused-invalid TextInput. Fixture dependencies are restricted to the playgrounds by Nx. [Visual validation](visual-validation.md) · [Fixture architecture](architecture/decisions/0010-shared-visual-fixtures.md)

| Acceptance gate | Evidence |
| --- | --- |
| Web and Next.js playgrounds | `pnpm test:web` passed 11 checks, including eight visual matrix cases, existing behavior and Next.js SSR and hydration checks, and one declaration regression. The matrix captures 32 screenshots across two apps, two widths, two color modes and four states. It compares sampled rendered pixels and exact computed style values against saved expectations. |
| Native playground | `pnpm build` produced iOS and Android Expo exports. `pnpm test:native:components` passed five tests and `pnpm test:native:bundle` audited both Metro maps. `pnpm test` verifies the shared fixture values on generated iOS and Android styles, including the platform-specific input height. Mobile runtime checks and Native screenshots are deferred as requested. |
| Independent packed consumers | Phase 7 verified Vite and Expo. Phase 8 installed the same private archives using `npm install <archive>` in a standalone Next.js App Router app. Each of baseline, upgrade and rollback passed `next build`, `tsc --noEmit`, dark first paint with JavaScript disabled, hydration and click behavior, and an audit of ten client maps. The restored archive returned the tested Button to RGB(27, 66, 166), 8 px radius and 44 px minimum height. Consumer source checksums stayed unchanged. |
| Automated regression | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm validate:config`, `pnpm compile:design-system` and `pnpm build` passed. The unit, boundary, Web, Native component and Native bundle suites passed 65 checks. |
| Coverage | Node coverage across schema, Core and compiler test suites reached 97.79% lines and 92.33% branches. Core reached 99.52% lines and 94.82% branches. Token evaluation reached 99.41% lines and 95.59% branches. Compiler capabilities reached 98.58% lines and 97.59% branches. The schema entry file reached 84.34% branch coverage. Remaining gaps include defensive validation branches and compiler artifact error paths. |
| Performance and documentation | Recorded local compile times, production bundle sizes, the screenshot procedure, and device limits. Added configuration, integration, troubleshooting, migration and release guides for the currently supported features. [Getting started](getting-started.md) · [Performance baseline](visual-validation.md#local-performance-baseline) |

Broader component coverage, Native screenshots, physical interaction and full device accessibility verification remain open. Final SDK packaging proceeds in Phase 9 with registry settings subject to approval.

### Phase 9 distribution

Added a single local npm archive under the specification's temporary name `@company/design-system`. It contains separate ESM Web, Native, tokens and schema exports with per-entry declarations. The compiler creates one immutable configuration snapshot and generates the Web, Android and iOS payloads and compatibility reports together. The packaging manifest is private and unlicensed pending release approval. [SDK entry decision](architecture/decisions/0002-independent-sdk-entries.md) · [Release guide](releasing.md)

`pnpm package:build` creates the baseline archive. `pnpm package:verify --out-dir artifacts` builds the baseline and upgraded designs, compares baseline archive hashes, rejects different content using the same version, and verifies independent installs. CI runs package verification after the workspace build, visual and integration checks. The changelog and migration guide cover upgrading and restoring the design with unchanged consumer source. [Changelog](../distribution/CHANGELOG.md) · [Migration guide](migration-guide.md)

| Acceptance gate | Evidence |
| --- | --- |
| Pack and reproducibility | `pnpm package:verify --out-dir artifacts/phase-9` produced 41 files per archive. The baseline was 72,988 bytes with SHA-256 `36a862d775eacddf7578b0fa0280eaed1c5366656b2ce973f2579a3a00ba255f`. A separate rebuild matched byte for byte. Changing the configuration while reusing its version exited with an error and preserved the original archive. The upgraded archive was 72,797 bytes with SHA-256 `79cc7f977fca7ef51945a45d89ebf8ea09dba78a5b8b6014193c11d440a04abc`. |
| Node and declarations | Independent npm installs resolved `/tokens` and `/schema` in Node ESM and strict TypeScript NodeNext for baseline, upgrade and rollback. The verifier checked immutable token values and validated the bundled JSON with no installed framework peer. The three app consumers also passed their TypeScript builds. |
| Web and Next.js installs | Independent Vite and Next.js apps passed production builds, browser bundle audits, interaction and exact Button style checks against both archives. Next.js also passed dark initial HTML paint and hydration. The upgrade rendered purple with a 12 px radius and 48 px minimum height. Rollback restored blue with an 8 px radius and 44 px minimum height. |
| Native installs | Independent Expo apps exported iOS and Android for all three installs. The Metro maps contained the Native SDK and excluded MUI, Emotion and React DOM. Upgraded Native recipe values were present in the packaged sources and the original SDK source was restored by rollback. This verifies compiled payloads and bundle isolation. Device verification remains deferred. |
| Dependency isolation and immutable updates | Web installs excluded React Native, and the three app consumers resolved React to the same local copy as their SDK entry. Checksums confirmed that the consumer source files stayed unchanged during upgrade and rollback. The SDK runtime uses its bundled design snapshot. |
| Workspace regression | Frozen install, ESLint, TypeScript, configuration validation, universal compilation and all three production playground builds passed. The existing unit, boundary, Web, Native component and Metro bundle suites passed 65 checks. |

The verified 1.0.0 baseline and 1.1.0 upgrade fixture are local tarballs under `artifacts/phase-9/`. Publishing requires an approved package name, registry, visibility, license and exact release artifact.

### Native foundation expansion

Implemented the Phase 7 foundation tier in the order requested by the specification. The Native SDK now exports View, Text, Pressable, Image, ScrollView, Stack, HorizontalStack, VerticalStack, Spacer and Divider. The Expo playground uses all ten. New recipe entries are optional for earlier configurations. The shared schema version stays at 1.0.0. Broader Web mappings and Native interactive, display, overlay and advanced components remain open. [Foundation API](components/native-foundation.md) · [Optional recipe decision](architecture/decisions/0011-optional-native-foundation-recipes.md)

| Acceptance gate | Evidence |
| --- | --- |
| Recipe and component behavior | `pnpm validate:config` verified the reference and template. `pnpm test` passed 45 tests, including both OS profiles for typed foundation slots and Image capability restrictions. `pnpm test:native:components` passed ten tests covering the new foundation controls alongside Button and TextInput. |
| Workspace regression and Expo builds | `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test:integration`, `pnpm test:web` and `pnpm test:native:bundle` passed. The automated suites passed 71 checks overall. Both Metro source maps contain the new component modules. New Native-specific recipes produce optional MUI diagnostics, and the existing MUI behavior and visual matrix passed. |
| Previous design compatibility | `pnpm package:build --config <original-design.json> --out-dir <temporary-directory>` packed the current SDK against the configuration embedded in 1.0.0. The build emitted the foundation declarations while using the previous generated recipes. |
| Local package and independent consumers | `pnpm package:verify --out-dir artifacts/native-foundation` passed isolated Node, Vite, Next.js and Expo checks for the 1.2.0 baseline, 1.3.0 test upgrade and rollback. `pnpm package:build` produced `artifacts/company-design-system-1.2.0.tgz` with the updated README. All other archive files match the verified baseline. Earlier release artifacts were preserved. |

Device layout, scrolling, gestures, text scaling and accessibility testing remain deferred. The 1.2.0 candidate retains private and unlicensed metadata.

### Orange arcade playground example

Added the [Ember Arcade configuration](../configs/design-system.retro.json) and a Vite preview at `/retro.html`. `pnpm dev:retro` generates the Web preset from that configuration. The preview uses direct MUI controls, with dark and light orange palettes, hard shadows, square controls, a pixel flame, and an interactive credit counter. The default Vite, Next.js and Expo commands still generate from the reference JSON. The example has no new runtime dependencies. [Configuration guide](configuration-reference.md#orange-pixel-arcade-example)

### Native interactive expansion

The owner approved the next interactive batch. IconButton, Switch, Checkbox, Radio and SearchInput are exported from the Native SDK and demonstrated together in the Expo playground. The reference JSON, template and Ember Arcade example supply their recipes. The controls keep caller-owned selection, use native callbacks and accessibility props, and resolve optional recipes for compatibility with earlier designs. The schema remains at 1.0.0 and there are no new runtime dependencies. [Interactive API](components/native-interactive.md) · [State ownership decision](architecture/decisions/0012-native-interactive-state.md)

| Acceptance gate | Evidence |
| --- | --- |
| Configurations and adapter | `pnpm validate:config` passed for all three JSON examples. The Ember Arcade example compiled separately for Web and Native. The Native adapter tests cover both platform presets, interactive slots and the Switch track geometry diagnostic. |
| Component behavior | `pnpm test:native:components` passed 16 tests, including six new cases covering accessible icon names, controlled Switch callbacks and color overrides, mixed Checkbox, Radio selection and controlled and uncontrolled search clearing. |
| Workspace regression and exports | Frozen installation, lint, TypeScript, universal compilation and all three playground builds passed. The unit, boundary, Native component, Native bundle and Web suites passed 78 checks. Both Metro maps include the five new exports. |
| Earlier configurations | The 1.4.0 package build passed using the design embedded in the 1.2.0 tarball and emitted declarations for all five new controls. |
| Independent consumers | `pnpm package:verify --out-dir artifacts` passed type checks, production builds, dependency isolation, token upgrade and rollback in independent Node, Vite, Next.js and Expo consumers. The byte-identical baseline is `artifacts/company-design-system-1.4.0.tgz`. Version 1.5.0 was a verification fixture. |

Device focus, gestures, keyboard and screen reader verification remain deferred. The 1.4.0 candidate is local, private and unlicensed.

### Playground feature coverage

Both Vite entries use the pinned MUI inventory in arcade library, player pass and scoreboard workflows. The default entry keeps the shared visual fixtures in a contact details flow. Expo uses all 17 implemented SDK components across player passes, teammate invites and saved games. The Vite and Expo playgrounds type-check, targeted ESLint passes, and Expo exports iOS and Android bundles. Chromium covers the Vite workflows and the existing Web visual matrix. Native device interaction and accessibility verification remain open. [Coverage inventory](requirements/component-coverage.md#playground-feature-coverage)

### Code quality and performance review

- **Compiler:** An unchanged build keeps the installed artifacts and their timestamps after verifying both manifests against their files. Local median time for the write step with ten unchanged Native artifacts fell from 55.4 ms to 23.7 ms over 21 alternating Node 22.23.5 runs. Modified and unmanaged output still fails verification.
- **Native:** The recipe resolver avoids temporary arrays in its inner loops. A local Node benchmark of 31,360 Android recipe resolutions per sample fell from 102.1 ms to 80.4 ms at the median across seven samples. All 112 sampled inputs produced equal styles and slot results. The provider freezes the selected platform preset on first use. Uncontrolled search tracks whether the field contains text, and the Expo pass and game filters own separate state.
- **Web:** Cached themes reuse generated CSS rule arrays, and library artwork loads as it approaches the viewport. Vite still reports a large shared arcade chunk. The packed consumer includes both Vite entries and checks the arcade artwork response.
- **Verification tooling:** The verifier releases browser contexts, preview processes and its temporary workspace on failure. Its source map audit retains only the SDK entry content used for comparison. Native device startup and memory profiling remain open.
- **Checks:** Workspace lint, type checks, config validation, unit and boundary tests, production Web tests, Native component and Metro audits, and packed consumer baseline, upgrade and rollback all passed. Chromium held the same DOM and listener counts across 60 tab and drawer cycles after warmup. In a separate snapshot run, V8 code accounted for about 95% of the net heap growth across 60 cycles. This check covers the exercised Web flow.

### BBL emphasized text styles

A check of the Figma file against `configs/design-system.bbl.json` found every variable value in sync and 12 of the 43 text styles missing. The converter now builds the "(M)" styles of Label, Hyperlink and Caption as `semantic.typography.<style>Emphasize`, and the BBL button label uses `labelMediumEmphasize` (weight 500). The other 31 styles keep their values. Verified with `pnpm validate:config`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, the `@ds/tokens` tests, and the computed button style in Chromium. Native devices are unverified.

### BBL button sizes and elevations

The BBL Button now uses the height, radius, padding, gap and label size of the Figma MainButton sm, md and lg sizes. The responsive padding step was removed because Figma uses the same spacing at every width. Outline buttons subtract the 1px border from their padding, because Figma draws the border inside. `semantic.elevation.1` to `.5` hold the Figma effect styles `elevation01` to `elevation05`. They are written by hand in `configs/design-system.bbl.base.json`, because the Figma Variables API returns only the shadow color. `semantic.shadow` is now an alias of level 2.

The owner approved the 40px small button with a 44 touch area on Native. Button adds the missing area with `hitSlop`.

Chromium measurements of every size and appearance matched Figma, and all five shadows rendered with the Figma values. Native devices are unverified. The default Android target skips the elevation tokens, because box shadows need a stated minimum API of 28.

Still different from Figma:

- MUI renders button labels in uppercase. The schema has no text transform property.
- MUI gives the solid button its default shadow on Web. The Figma button has none.
- The xs size and the negative, inverse and link variants are missing.
- IconButton sizes, the Hyperlink underline and a Badge recipe.

### Figma styles and component check

**Implemented but unverified against the live file.** Following [ADR 0014](architecture/decisions/0014-figma-component-check.md), `pnpm fetch:figma` also saves the component sets listed in `packages/figma-tokens/figma-components.json`, and the text and effect styles once the library is published. `pnpm tokens` builds typography from the type scale variables as before, turns effect styles into `semantic.elevation.<n>`, checks each text style against its token, and writes `packages/figma-tokens/snapshot/components.json`. `pnpm check:figma` compares that snapshot with the BBL recipes on web, iOS and Android in light and dark, and prints a report.

On 2026-12-09 the owner's token reached the API, and `/styles` returned no styles because the library is unpublished. A committed style list could not replace it: the Plugin API exposes only style keys, and 20 of the 48 styles have no node that uses them. The owner chose to continue without the designer, so the fetch skips the styles and the elevations stay in the base config. Publishing the library later moves the elevations and the Hyperlink underline check to Figma.

The first fetch on 2026-12-09 saved 8 component sets and left every config value unchanged (Figma only reordered the negative colors). The first report compared 90 MainButton variants and listed 41 differences: state overlays on ghost buttons, outline and ghost colors, disabled colors, the neutral pressed color turning blue, a 1px extra padding on small and medium outline buttons, the focus ring, and the iOS shadow. The xs size, linkText, inverse and negative variants are missing. CI runs `pnpm check:figma` as a report. Only MainButton has a variant mapping so far.

### BBL button colors and states

The BBL Button now follows the Figma colors for every mapped variant and state. Outline and ghost buttons use the action colors and show hover, focus and press with the Figma overlay colors. Filled buttons use the converter's blended state colors, now six instead of one, so the neutral pressed color no longer turns blue. Small and medium outline buttons subtract the border from their padding, and the iOS shadow and Android elevation are gone. The loading spinner follows the label color.

`pnpm check:figma` reported 16 differences at that point, all on purpose until the designer decides: the keyboard focus ring and the disabled colors, which still use opacity. A test fails if any other MainButton difference appears. Chromium measurements of every appearance, both colors and four states matched Figma. MUI still adds its default shadow to the solid button and paints the loading spinner with its disabled color on Web. Both were already the case and need adapter changes. Native devices are unverified.

### BBL IconButton

`pnpm check:figma` now also compares the Figma IconButton with the Native IconButton, which layers the `iconButton` recipe over the `button` recipe. A mapping can list several recipes and the platforms to compare. Web is left out because the SDK does not style the MUI IconButton yet. The snapshot now records icon colors.

The Native IconButton passes its appearance and intent to the `iconButton` recipe, and recipes that declare only size ignore them. The BBL recipe uses the Figma sizes (40, 44 and 56), padding, outline insets and icon colors per appearance and intent. As with Button, only the focus ring and the disabled colors still differ. The icon size (16, 20 or 24 in Figma) comes from the icon the app passes. The xs size, the inLine style and the inverse and negative variants are missing. Native devices are unverified.

### Figma showcase page

`pnpm dev:figma` opens the `apps/figma-showcase` app with the BBL configuration. It lists every token, and every variant of the 15 Figma component sets beside what the SDK renders on Web. Cells the SDK cannot render say why: a missing variant, no SDK component, no Web styling yet, or no mapping. `pnpm fetch:figma` now saves every listed set and a PNG of each of the 1,181 variants (not committed). The showcase is its own app with a `layer:app-figma` tag that may import `@ds/tokens`, so the Web playground stays a plain consumer for `pnpm package:verify`, and the SDK stays free of Figma.

Chromium showed all 1,181 Figma images and 90 SDK buttons. The Figma images are always Light mode, hover and press cells need a pointer, and MUI still uppercases the SDK labels. Successive fetches returned the semantic colors in different orders without changing a value, so the token files may show reordering diffs.

### Web Button text, shadow, spinner and IconButton

Token-based MUI text styles set `textTransform: none`, so Button labels show as written. MuiButton sets `disableElevation` by default because the recipe owns the shadow. The loading indicator rule now reaches the indicator inside MUI's loading wrapper. These apply to every configuration, including the reference.

The adapter maps the `iconButton` recipe to MuiIconButton. MUI IconButton has no variant prop, so the owner chose `data-appearance="solid"` or `"outline"`, with ghost as the default. The BBL `iconButton` recipe now carries the colors, border, radius and states for Web. Its `platformOverrides.native` resets them to `null`, because the Native IconButton draws the Button recipe underneath and passes only pressed, disabled and loading to the `iconButton` recipe. `pnpm check:figma` now compares IconButton on Web too. Chromium measured the Figma sizes, radius, colors, hover colors and borders. The reference playground's MUI IconButtons now follow the reference `iconButton` recipe.

### Negative Button and IconButton

On 2026-12-09 the owner approved the names for the missing Figma button variants: `intent="negative"` (isNegative), `intent="primaryInverse"` and `"neutralInverse"` (isInverse), `size="xsmall"` (xs), `appearance="link"` (Button linkText) and `appearance="inline"` (IconButton inLine). Small buttons keep the Figma look and get a larger invisible touch area: 44 on Native, 24 on Web. Link needs a `textDecoration` style property, which an ADR records when it lands.

The negative intent is done. The BBL `button` and `iconButton` recipes use the Figma negative colors, and the converter blends three more filled state colors (`semantic.color.negativeHovered`, `Pressed`, `Focused`). Web maps it to MUI `color="error"`. Rules without an intent now reach `color="error"` only when the recipe styles the negative intent, so the reference configuration leaves it on MUI's palette. `pnpm check:figma` maps isNegative and names a variant with a true boolean prop by the prop (`primary filled md hovered isNegative`). It compares 270 variants; only the focus ring and disabled colors differ. Chromium measured the light colors of every appearance at rest, hover and press on Button and IconButton, and they matched Figma. Native devices are unverified.

The xsmall size is done. It follows the Figma xs size: 28 high with 8 radius, 4/8 padding and the small label on Button, 28×28 with 6 padding on IconButton. Figma has no height variable for xs, so the recipe uses the 28 spacing token. Web maps it to MUI `size="xsmall"`, and the generated augmentation adds `xsmall` to the Button and IconButton size props only when the recipe styles it. The Native Button now also grows its touch area sideways when `minWidth` is below 44. `pnpm check:figma` compares 360 variants with the same open differences. Chromium measured the xs height, width, radius, padding, border, gap and label of every appearance on Button and IconButton, and they matched Figma. A TypeScript check accepted `size="xsmall"` with the BBL augmentation and rejected an unknown size. Native devices are unverified.

The inverse intents are done. `primaryInverse` and `neutralInverse` use the Figma inverse colors, and the converter blends six more filled state colors (`semantic.color.actionInverse*`, `secondaryInverse*`) from Figma's overlays, which Figma spells "Inverese". Web maps them to the custom MUI colors `primaryInverse` and `neutralInverse`. They have no palette entry, so only the recipe colors them, and the generated augmentation adds them to the Button and IconButton color props only when the recipe styles them. In `figma-components.json`, a mapping value such as `"{intent}Inverse"` builds on the option an earlier prop chose, so isInverse turns primary into primaryInverse and neutral into neutralInverse. `pnpm check:figma` compares 600 variants with the same open differences. Chromium measured every appearance at rest, hover and press for both intents on Button and IconButton, matched Figma, and logged no console warnings. Inverse buttons are meant for dark surfaces, so the white ones are hard to see on the showcase's light page. Native devices are unverified.

The link appearance is done, with the new `textDecoration` style property ([ADR 0015](architecture/decisions/0015-figma-button-variants.md)). The JSON Schema, TypeScript types, MUI and Native adapters accept `none` or `underline`; Web writes CSS `text-decoration` and Native writes `textDecorationLine` on text slots. The BBL `button` recipe gives `appearance: link` no padding, a 2 gap, the Hyperlink text styles and an underline, 24 high for large and medium and 20 for small and xsmall, with the ghost label colors for each intent and no state background, as in Figma. Web maps it to the custom MUI variant `link`, which the augmentation adds only when a recipe styles it. `pnpm check:figma` now compares the label underline, and skips the radius of a variant that draws no fill, stroke or effect, because Figma gives secondary and negative links the size radius and other links none. It compares 675 variants with the same open differences. Chromium measured all three sizes and four intents at rest, hover and press, matched Figma and logged no console warnings, and TypeScript accepted `variant="link"` with the BBL augmentation. The Web touch area of the 20-high small link is still below 24. Native devices are unverified. Next: inline, then the Web touch area.

### Publishing to GitHub Packages

The owner approved the package name `@thanawutpanthong/design-system`, private GitHub Packages, a proprietary license and tag-based publishing ([ADR 0016](architecture/decisions/0016-github-packages-release.md)). The manifest is no longer private and points `publishConfig` at GitHub Packages, the version is `1.5.0-rc.1`, and the docs, specification and package verifier use the new name. `.github/workflows/release.yml` runs on a `v*` tag: it reuses the CI workflow, builds the archive from the BBL design, runs `scripts/check-release-archive.mjs`, and publishes with `GITHUB_TOKEN`, to the `next` tag for release candidates. Locally, the BBL archive built in the workspace and in a fresh worktree after `pnpm install --frozen-lockfile`, the archive check passed and rejected a wrong design and a wrong tag, and `npm publish --dry-run --tag next` targeted `https://npm.pkg.github.com`. iOS and Android devices are unverified, so the first release is a candidate.

**Manual release, verified on GitHub** ([#14](https://github.com/ThanawutPanthong/design-system/issues/14), ADR 0016 as amended on 2026-12-14). This replaces the tag trigger and the private visibility above. A person runs `release.yml` from `main` and enters the version. `preflight` refuses another branch and runs `scripts/check-release-version.mjs`, which refuses a version that differs from `distribution/package.json`, whose tag is on origin or which is already in the registry, and stops on any registry answer other than "not found". Then the CI gates run, `publish` builds, checks and publishes the BBL archive with the same dist-tag rule, and `tag` creates `v<version>` on the released commit. `tag` is its own job, so it can be re-run without publishing again.

`tests/release/check-release-version.test.mjs` (in `pnpm test`) runs the script against a local bare repository and a local registry; removing its version, tag, published-version or registry-error check fails a test. Against GitHub Packages from a local machine the script accepted `1.5.0-rc.1` and refused `0.0.0`. The BBL archive passed the archive check, which refused a wrong version, and `npm publish --dry-run --tag next` targeted `https://npm.pkg.github.com`.

On 2026-12-18 the owner ran it from `main` at `ec50fe4`. Version `0.0.0` failed in `preflight` and the other jobs were skipped ([50243784588](https://github.com/ThanawutPanthong/design-system/actions/runs/50243784588)). Version `1.5.0-rc.1` passed all four jobs in 5.5 minutes ([50243880493](https://github.com/ThanawutPanthong/design-system/actions/runs/50243880493)): `preflight` got "not found" from the registry with `GITHUB_TOKEN`, `npm publish` used the `next` dist-tag, and `v1.5.0-rc.1` points to `ec50fe4`. The [package page](https://github.com/ThanawutPanthong/design-system/pkgs/npm/design-system) opens without signing in, so the package is public.

Not verified: installing the version from the registry, and whether `latest` also points to the candidate. The package page labels it "Latest", and reading the dist-tags needs a token with `read:packages`. The Release's Design Catalog and notes are under [Design Catalog](#design-catalog).

### Figma pull request

**In progress: verified on GitHub for the no-change outcome** ([#7](https://github.com/ThanawutPanthong/design-system/issues/7), [ADR 0017](architecture/decisions/0017-design-catalog-and-figma-pull.md)). `.github/workflows/figma-pull.yml` runs only from "Run workflow". It checks `FIGMA_TOKEN` with `scripts/check-figma-token.mjs`, which fails with renewal steps when the token is missing or Figma rejects it, then runs `pnpm fetch:figma --skip-images` and `pnpm pull`. `scripts/pull.mjs` converts and builds, then compares the committed token files, snapshot and `configs/design-system.bbl.json` with main. A file counts as changed only when its parsed JSON differs, because Figma sometimes returns the same values in another order. With no change the run ends without a branch or pull request. With a change it force-pushes one commit on main to the fixed branch `figma/pull` and opens the pull request, or updates the open one.

A pull request opened or updated with `GITHUB_TOKEN` starts its `pull_request` CI runs in an approval-required state, and a user with write access selects "Approve workflows to run" ([GitHub docs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)). The workflow relies on that approval. Dispatching CI would start it without the click, but GitHub does not document that a dispatched run reports on the pull request, and with the approval runs CI would run twice. A personal or GitHub App token would start CI without approval but adds a second secret to renew. The developer reviews the pull request anyway, so the approval is part of that review. Every pull that finds a change pushes a new commit, so each one needs the approval again. If the approval state does not appear on this repository, the owner's run will show it and the choice moves to another token.

Still open from ADR 0017: a pull that finds no change leaves an older open Figma pull request as it is.

Values that fail validation now open or update the Figma pull request as a draft with a report ([#9](https://github.com/ThanawutPanthong/design-system/issues/9)). `scripts/report-design-changes.ts` validates the new configuration and writes `valid=true|false` for the workflow; when it is invalid it prints each diagnostic's code, path and message once, with the base, Theme mode and platform places it applies to, instead of the change list. The workflow opens a draft, or converts the open pull request back to draft, and a later valid pull marks it ready for review, even if a person had set it to draft. Once someone approves the CI run, as for every Figma pull request, CI fails on the draft at `pnpm validate:config`. `tests/figma/pull-report.test.mjs` runs the pull and the report on the recorded variables: removing `content/action/onActionPrimary`, which the base configuration references, gives `changed=true` and `valid=false` with one `TOKEN_REFERENCE_NOT_FOUND` line, and a changed primitive gives `valid=true` with the change list. The pull request step's six draft and ready branches ran with stub `git` and `gh`. A Figma change the converter itself rejects, such as removing `surface/action/actionPrimary`, which the button state colors blend, still fails the run without a pull request; the error is only in the run log. The owner's deliberately invalid run on GitHub is not recorded yet.

The Design Version counter from ADR 0017 is in `packages/figma-tokens/design-version.json` ([#10](https://github.com/ThanawutPanthong/design-system/issues/10)). It starts at 0, meaning no Figma pull request has merged yet, so the first Figma pull request after it landed is Design Version 1. When the pull finds a change, `scripts/pull.mjs` sets the file to the committed (main's) value plus one and writes `design-version=N`; the workflow commits the file with the token files and states "Design Version N" in the pull request body. Pulling again starts from main and gives the same number, so merging increases the counter by exactly one, and a code-only change never touches it. `packages/figma-tokens/test/pull.test.js` checks main plus one, the same number on a second pull, and an untouched file when nothing changed. The schema, types and package exports are unchanged. Reading the counter for Releases belongs to #14 and #15. Not verified on GitHub yet: it needs the first real Figma change, like the changed and repeated runs of #7.

The pull request body now lists the changes from main in plain words ([#8](https://github.com/ThanawutPanthong/design-system/issues/8)), and each pull rewrites it. `scripts/design-changes.ts` compares two Universal JSON configurations and depends only on the schema types. Tokens are compared per Theme mode after the mode's overrides, and a change that is the same in every mode is listed once. An alias shows the referenced Token; Tokens that alias a changed Token are not listed again. Recipe changes name the component, the variant, state, compound (`when … + …`), breakpoint or platform, the slot and the property. Everything else is listed by path, including Token metadata of Tokens on both sides, the overrides of a Theme mode only one side has, platform Token overrides and recipe defaults. Order is fixed and key order does not matter. Values sit in code spans, because they come from Figma, and a value that only differs below the shown precision is shown exactly. `scripts/report-design-changes.ts` prints the list for the workflow and shortens it below GitHub's body limit. `tests/changes/design-changes.test.mjs` covers the #8 cases and the review findings. The report of the BBL configuration at `8b0b7ef` against the current one listed the link appearance rules that `c2282e8` added. The list only covers `configs/design-system.bbl.json`; a change only to the Figma component snapshot shows "No Token or Component recipe changes". The Design Catalog (#12) should call it from a Node build script: `scripts/` is not an Nx project, so importing it into the `layer:app-figma` app would bypass the boundary rules. Not yet seen on a real Figma pull request.

Locally, `packages/figma-tokens/test/pull.test.js` runs the script in a temporary repository with the variables Figma returned on 2026-12-09 (`test/fixtures/figma-variables.json`) and covers no change, a changed color and a reorder-only response. `test/check-figma-token.test.js` covers a missing token. A fake token got a 403 from Figma and the renewal steps. `pnpm pull` on the workspace with the saved 2026-12-09 fetch reported no change. Owner steps: add the `FIGMA_TOKEN` secret, enable "Allow GitHub Actions to create and approve pull requests", then record a changed run, a repeated run that updates the same pull request, a no-change run and the CI approval here.

On 2026-12-15 the owner added `FIGMA_TOKEN` and the setting was enabled, keeping the default workflow permissions read-only. The first run ([49457905671](https://github.com/ThanawutPanthong/design-system/actions/runs/49457905671)) took 1.5 minutes: the token check passed, the fetch saved the variables and 15 component sets without images (the library is still unpublished, so no styles), `pull.mjs` reported no change from Figma, the pull request step was skipped, and no `figma/pull` branch was created. The owner chose to leave the changed run, the repeated run and the CI approval until the designer's first real Figma change, so opening, updating and the approval are still unverified on GitHub and #7 stays open.

### Design Catalog

**Verified locally** ([#11](https://github.com/ThanawutPanthong/design-system/issues/11), [ADR 0017](architecture/decisions/0017-design-catalog-and-figma-pull.md)). `pnpm catalog:build --config <json> [--previous <json>] (--release <semver> | --preview pr-<n>) --design-version <n> --out <dir>` builds the Design Catalog from `apps/figma-showcase` as one static folder. It compiles the configuration into `packages/web/generated`, as `pnpm dev:figma` does, then runs `vite build --mode catalog --base ./`. The relative base lets the same folder live under `/v/<semver>/` or `/preview/pr-<n>/`. The build refuses a folder that is not empty, so a wrong `--out` deletes nothing, and fails if the output holds an image or font file.

The catalog has a Token page with one column per Theme mode, Light first, read from `getDesignSystemTheme(mode)`, and a Components page with the Figma layout, the live hover and press cells and the "why not rendered" reasons. It shows the Release or preview id with the Design Version, a fallback font note and a list of where Native differs. In catalog mode Vite swaps `figma-images.ts` for `no-figma-images.ts`, so the Figma column and its images are left out. `pnpm dev:figma` still shows the Figma column: Chromium found 375 loaded images in the MainButton section with the 1,181 local images.

`pnpm test:catalog` (`tests/catalog/catalog.test.mjs`) builds the BBL configuration into a temporary `v/0.0.0-test/` folder, serves it without rewrites and checks in Chromium the Light and Dark values of `content.action.actionPrimary`, five rendered `primary filled md` Buttons with the rest fill `rgb(0, 100, 255)` and a disabled last cell, the font and Native notes, no Figma column, no failed request and no image, font or Figma request. With the image alias switched off it fails. CI runs it last, because it leaves the BBL theme in `packages/web/generated`.

Found while writing the Native note: the BBL Button recipe styles focus only as `focusVisible`, and the Native Button resolves a `focused` state, so Native Buttons get no focus style from this recipe. The catalog's Native note says so. The fix is not decided yet and has not been checked on a device.

**Change page, verified locally** ([#12](https://github.com/ThanawutPanthong/design-system/issues/12)). `pnpm catalog:build` takes an optional `--previous <json>`, the previous Release's configuration. The build script validates both configurations and writes `describeDesignChanges(listDesignChanges(previous, next))` from `scripts/design-changes.ts` to a temporary JSON file. That is the same report `formatDesignChanges` turns into the Figma pull request body: lines of plain text and code parts, so the page puts names and values from Figma in `<code>` without parsing Markdown. In catalog mode Vite swaps `design-changes.ts` for that file, so the app does not import `scripts/`; `vite build --mode catalog` without the build script fails. The Changes page lists the Tokens, Component recipes and Other sections, or says "First Release: there is no earlier configuration to compare." without `--previous`. `pnpm dev:figma` has no previous Release and hides the Changes link. `pnpm test:catalog` also builds `v/0.0.1/` from two made-up configurations with pinned values (a Dark `actionPrimary` and the Button's `paddingInline`), so a Figma pull cannot break it, and checks that exactly those two lines show, with their names and values as code, and that the build without `--previous` says "First Release". It builds the BBL catalog last, so `packages/web/generated` still holds the BBL theme. The app repeats the report type in `apps/figma-showcase/design-changes.ts`; tsc does not compare it with `scripts/design-changes.ts`, so a change to the report shape needs both, and the catalog test catches a mismatch. The Markdown tests in `tests/changes/design-changes.test.mjs` pass unchanged. Which configuration counts as the previous Release is the release workflow's job ([#14](https://github.com/ThanawutPanthong/design-system/issues/14), [#15](https://github.com/ThanawutPanthong/design-system/issues/15)).

**Figma pull request preview, in progress: the preview verified on GitHub, the removal on close not yet** ([#13](https://github.com/ThanawutPanthong/design-system/issues/13), [ADR 0018](architecture/decisions/0018-github-pages-branch.md)). GitHub Pages serves the root of the `gh-pages` branch. `scripts/publish-pages.mjs deploy|remove preview/pr-<n>` changes only that folder in one commit, refuses any path that is not a preview (or, since #15, a new Release), refuses a folder without `index.html`, makes no commit when nothing changes, starts the branch with `.nojekyll`, and retries on top of a run that pushed first but stops on any other push failure. After opening or updating the Figma pull request, `figma-pull.yml` builds the catalog with `--preview pr-<n> --previous <main's configuration>` and the new Design Version, deploys it, and rewrites the body with the link `https://thanawutpanthong.github.io/design-system/preview/pr-<n>/`. A pull that fails validation builds nothing, removes the earlier preview and says so in the body; a preview that fails to build or deploy also removes the earlier one, and the body still gets the new change list with a link to the run. If the pull request closed during the run, the deploy step removes the preview again. `figma-preview-cleanup.yml` removes the folder when a `figma/pull` pull request from this repository closes or merges. It runs on `pull_request` with main's script. A preview's change page is headed "Changes from main".

`tests/pages/publish-pages.test.mjs` (in `pnpm test`) runs the script in a shallow clone of a local bare repository whose `gh-pages` holds `/`, `v/1.0.0/` and `preview/pr-4/`, and checks that deploying, redeploying and removing a preview leave every other file's blob unchanged, that wrong paths and a folder without `index.html` change nothing, the first deploy, an ignore rule in the checkout, a push race made by a `pre-receive` hook, a push refused by the hook that is not retried, and a failed fetch that reports its own error and leaves no temporary folder. Treating every failure as a race, or none, fails a test. `pnpm test:catalog` also builds `preview/pr-7` and checks its label and heading. The workflow's pull request, preview and body steps ran with stub `gh` and `pnpm` against a local bare repository for a new and an open pull request, valid and invalid, and an open draft that becomes valid. The real BBL catalog, deployed by the script to a local bare repository and served from `/design-system/preview/pr-1/`, opened in Chromium with no failed request.

On 2026-12-18 the owner renewed the expired `FIGMA_TOKEN` (the token check stopped the first run with the renewal steps) and ran the pull again ([50225071277](https://github.com/ThanawutPanthong/design-system/actions/runs/50225071277), 1.7 minutes). The designer had turned four Light colors from hex values into aliases of primitives with the same values, so only `dtcg/semanticColor.Light.json` and the Design Version changed and the body said "No Token or Component recipe changes". Every step passed: it opened [#24](https://github.com/ThanawutPanthong/design-system/pull/24) with the preview link, created `gh-pages` with `.nojekyll` and `preview/pr-24/`, and the body step ran. The owner then enabled GitHub Pages from `gh-pages` / root; the push made with `GITHUB_TOKEN` was built by "pages build and deployment", and Chromium opened `https://thanawutpanthong.github.io/design-system/preview/pr-24/` with "Preview pr-24 · Design Version 1", the "Changes from main" heading and no failed request. The owner approved the CI run (it passed) and #24 was merged, so main is Design Version 1. This also covers the changed run and the CI approval of #7 and the first increase of #10. The cleanup, then on `pull_request_target`, ended in `startup_failure` with no job ([50227834381](https://github.com/ThanawutPanthong/design-system/actions/runs/50227834381)), because GitHub blocks that event in public repositories since 2026-12-02; it is now on `pull_request`. `preview/pr-24` was removed by running `publish-pages.mjs remove` locally, which left only `.nojekyll`.

Not verified: the cleanup on `pull_request` when a person closes or merges the next Figma pull request, including whether it waits for "Approve workflows to run". Owner step: close or merge the next Figma pull request, confirm in Actions that "Remove the Figma preview" ran and that its preview link returns 404, and record it here. A pull that finds no change leaves an older pull request and its preview as they are.

**Release catalog and index, implemented but not verified on GitHub** ([#15](https://github.com/ThanawutPanthong/design-system/issues/15), [ADR 0018](architecture/decisions/0018-github-pages-branch.md)). `release.yml` now builds the version's Design Catalog before `npm publish` and keeps it as a run artifact. After publishing, `catalog` deploys it to `/v/<version>/` and `notes`, after `tag` and `catalog`, creates the GitHub Release with the Design Version, the catalog links and the changelog section. `preflight` also refuses a version without a changelog section. `scripts/previous-release.ts` picks the Release to compare with from the tags on origin. `pnpm catalog:build --release` writes `release.json`, and `scripts/publish-pages.mjs deploy v/<semver>` refuses a folder that exists and rebuilds the index from every `release.json` in the same commit.

`tests/pages/publish-pages.test.mjs` checks that a Release deploy leaves every other file's blob unchanged except the index, and refuses an existing Release, one that another run added during a push race, its removal, and a catalog built for another version. `tests/release/previous-release.test.mjs` and `tests/release/release-notes.test.mjs` cover the comparison rule, version order and notes. `pnpm test:catalog` publishes five Releases to a local bare repository and checks in Chromium the Design Version groups, order, prerelease labels, links, and that the index opens on the latest stable Release. The workflow's notes, catalog and deploy steps also ran, with their text taken from `release.yml` and a stub `gh`, for made-up versions `1.5.0-rc.2` and `1.5.0` against a local bare repository: the second release changed only its own folder and the index, and deploying `1.5.0-rc.2` again failed.

Not verified: the artifact upload and download, the job permissions, the GitHub Release and the Pages build, which need GitHub. Owner steps, after this is on `main`:

1. Add the catalog of `1.5.0-rc.1` from an up-to-date `main`. This was rehearsed against a local bare repository.

   ```sh
   git fetch --tags origin
   git worktree add --detach /tmp/rc1 v1.5.0-rc.1
   (cd /tmp/rc1 && pnpm install --frozen-lockfile && pnpm catalog:build --config configs/design-system.bbl.json --release 1.5.0-rc.1 --design-version 1 --out /tmp/rc1-catalog)
   echo '{"version":"1.5.0-rc.1","designVersion":1,"date":"2026-12-18"}' > /tmp/rc1-catalog/release.json
   node scripts/publish-pages.mjs deploy v/1.5.0-rc.1 /tmp/rc1-catalog
   (cd /tmp/rc1 && node "$OLDPWD/scripts/release-notes.ts" 1.5.0-rc.1 https://thanawutpanthong.github.io/design-system/v/1.5.0-rc.1/) > /tmp/rc1-notes.md
   gh release create v1.5.0-rc.1 --verify-tag --prerelease --title 1.5.0-rc.1 --notes-file /tmp/rc1-notes.md
   git worktree remove --force /tmp/rc1
   ```

2. After the next real release, open `/v/<version>/` and the index, check the GitHub Release, and record the run here.

## Phase gates

The full acceptance lists in [PROJECT_SPEC.md](../PROJECT_SPEC.md) apply in addition to the checkpoints below. Record status, exact verification commands and results, remaining gaps and decision links here as work advances.

| Phase | Prerequisite | Work in order | Exit evidence |
| --- | --- | --- | --- |
| 0. Requirements and architecture | Read primary spec and local instructions | Inspect workspace, map requirements and coverage, propose seams and test matrix, record decisions and questions | Required documents reviewed, dependency rules and scope explicit, unresolved choices assigned to gates, no implementation advances on expensive assumptions |
| 1. Foundation | Phase 0 review checkpoint and greenfield baseline | Establish Nx/pnpm, strict TS, lint tags, test harness and CI, independent React/Vite, Next.js and Native playground foundations. Retain valid AGENTS.md guidance. Add meaningful scripts as their functionality lands | Clean frozen-lockfile install, typecheck, lint and test harness, enforced graph constraints, independent playground development and framework-free core boundary |
| 2. JSON contract | Phase 1 and approved token/theme contract | Define schema, types, token and recipe grammar, semantic validation, versioning/migration and extractor interface. Create valid template and complete reference plus negative fixtures | Validate sample and template, reject invalid references/cycles/types/options/overrides, record DTCG support and framework-independent contract |
| 3. Universal Core | Phase 2 | Implement validation and resolution with ordered variant, compound, state and target rules, merge semantics and alias dependency tests | Plain Node test suite proves immutability, precedence, deterministic output, mode propagation, and target isolation |
| 4. Compiler | Phase 3 | Build adapter seam and target task composition. Create capability registration, structured reporting, reproducible artifact writer and independent target compilation tests | Same normalized input, stable artifacts, required failure, optional warning, and target independence verified |
| 5. MUI adapter | Phase 4 | Start with Button and TextField before broad mapping. Add global tokens, palette/modes, official overrides and typed augmentation. Build React and Next.js integrations | Verified direct MUI APIs, state specificity, user override order, light/dark, custom theme typing, SSR/hydration and Web isolation before Phase 5 close |
| 6. Native adapter | Phase 4 and preceding phase prerequisites | Lower the same slice into typed Native recipes, support provider and responsive/state resolution, test OS override and feature capabilities | Valid styles, runtime mode/responsive behavior, deterministic OS rules and clean Native graph |
| 7. Native components | Phase 6 and approved launch coverage | Build Button/TextInput first, run joint slice checkpoint below, then work through approved tiers in order. Record each supported prop, slot, state and limitation | Code, tests, examples and docs for supported coverage, iOS and Android evidence, callbacks/refs/accessibility verified |
| 8. Consumer and visual validation | Verified adapter slices and implemented component scope. The owner authorized device verification to be carried forward when runners are unavailable. | Complete playgrounds, shared semantic scenarios, separate screenshots, performance baseline, documentation and independent consumer suites | Vite, Next.js and Native builds and applicable available environment checks, visual automation and documented limitations, critical-logic coverage measured |
| 9. Distribution | Validated consumers and registry/release decision | Finalize tarball, declarations, externals, package allowlist, SemVer, migrate/rollback guides and release gates | Independent packed installs, correct bundles/peers, reproducibility, package-only design upgrade and rollback, release approval before publication |

### Joint Button and TextInput checkpoint

Sequence the first tasks of Phases 5–7 around the two recipes. The joint slice precedes broad mapping. Completing broad Phase 5 mapping before any Phase 6–7 work would prevent that order. The accepted sequence gates the Web slice, Native adapter slice and Native component slice in that order, then completes broader acceptance for each phase. The local tarball is a verification artifact.

1. **Verified.** Both adapters compile the same reference configuration. Core and adapter tests cover mode overrides through aliases, and compiler tests confirm required unsupported styles block generation.
2. **Verified.** Production Chromium tests exercise direct MUI Button and TextField imports, Next.js hydration, overlapping selector specificity and consumer overrides.
3. **Automated checks verified, device checks pending.** Component tests cover callbacks, refs, style arrays and interaction semantics. Both Expo platform exports pass. The Phase 7 device acceptance checklist remains open.
4. **Verified for the initial slice.** Local tarball installs outside the workspace passed declaration and dependency isolation checks. The compatible token update changed rendered Web styles and both Native bundles without changes to the consumer sources. Reinstalling the original tarball restored the measured Web styles and original Native SDK sources.

### Candidate command surface

Plan for `pnpm validate:config`, `pnpm compile:design-system`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm build`, `pnpm dev:web`, `pnpm dev:native` and `pnpm package:verify`, or equivalent documented Nx targets. Install and verify in CI using the approved matrix. Report device/simulator access and runner gaps separately from mocked results.

## Owner decisions

| Needed before | Question and recommendation |
| --- | --- |
| Coverage expansion | Which listed recipe mappings and Native tiers are mandatory for first release, and may advanced Native components use individually approved dependencies? Recommend shipping only verified coverage agreed with the owner, with core primitives as the default and dependency review per advanced control. Full initial coverage or custom implementations add release time and platform verification. |

The accepted recipe precedence, property dictionary and extension rules are documented in the Universal JSON specifications. Precise unit conversion and platform capability policies require adapter-phase evidence. Proposed distribution details require packed-consumer evidence before commitment.

## Risk register

| Risk | Impact | Mitigation or release gate |
| --- | --- | --- |
| JSON contract drifts or expands without versioning | Future extractors and SDK consumers break | Keep schema, types, tests and docs synchronized. Record supported DTCG subset and explicit migration/rejection. |
| Treating MUI coverage as all-or-nothing | Incorrect support claims and CSS conflicts | Track inventory and recipe coverage separately. Prove slot-specific precedence and explicit diagnostics. |
| Overlapping style rules differ by platform | Focus/error or disabled/hover renders incorrectly | Document per-component order and keep interaction eligibility separate. Test both actual outputs. |
| Theme mismatch on first paint | Hydration warnings or visual flash | Exercise SSR, cache insertion and system mode initialization in production Next.js. |
| Native input and accessibility regressions | Lost ref, keyboard or screen reader behavior | Forward native props and compose callbacks. Test on iOS and Android with real interaction. |
| Expo/Metro, Next.js or declarations resolve differently | Package unusable outside the workspace | Verify isolated tarballs with framework-specific peers and bundle audits. |
| Cross-platform visual mismatch | Inconsistent color, typography or elevation | Preserve logical intent, use explicit fallback policies, check per-platform snapshots and report skipped properties. |
| Unavailable device/CI resources | False compatibility claims or blocked release | Confirm macOS/iOS and Android runners early and require distinct device evidence. |
| Breaking token, recipe or layout update | Downstream regressions even with compiling code | Classify visual and behavioral changes in SemVer review and prove upgrade and rollback from immutable tarballs. |

## Architecture decisions

- [0001 Independent consumers of normalized design data](architecture/decisions/0001-normalized-design-data.md) records the specification-mandated architecture.
- [0002 Independent SDK entry points](architecture/decisions/0002-independent-sdk-entries.md) records the verified local distribution strategy.
- [0003 Token format interoperability](architecture/decisions/0003-token-interoperability.md) records the approved token subset.
- [0004 Named theme modes](architecture/decisions/0004-named-theme-modes.md) records the approved theme model.
- [0005 Explicitly ordered recipe layers](architecture/decisions/0005-recipe-precedence.md) records the accepted precedence implemented in Phase 3.
- [0006 Ordered recipe layers at the adapter interface](architecture/decisions/0006-adapter-recipe-input.md) records the shared compiler input and target context.
- [0007 MUI theme rules and consumer precedence](architecture/decisions/0007-mui-style-precedence.md) records the Web CSS and SSR decisions.
- [0008 Native logical lengths and target capabilities](architecture/decisions/0008-native-logical-units.md) records the Native unit and capability rules.
- [0009 Native Button and TextInput composition](architecture/decisions/0009-native-control-composition.md) records native element ownership, event forwarding and style precedence.
- [0010 Shared visual fixture expectations](architecture/decisions/0010-shared-visual-fixtures.md) records the fixture dependency boundary and platform-specific checks.
- [0011 Optional Native foundation recipes](architecture/decisions/0011-optional-native-foundation-recipes.md) records slot categories and compatibility with older configuration snapshots.
- [0012 Native interactive state and style ownership](architecture/decisions/0012-native-interactive-state.md) records selection, accessibility and native callback behavior.
- [0013 Figma as the source of BBL design values](architecture/decisions/0013-figma-token-source.md) records the converter, the base configuration and the override limit.
- [0014 Reading Figma components to check recipes](architecture/decisions/0014-figma-component-check.md) records the approved scope change, the committed component file and the report-only check.
- [0015 Button variants from Figma and the textDecoration property](architecture/decisions/0015-figma-button-variants.md) records the approved negative, inverse, xsmall, link and inline names and the `textDecoration` keyword.
- [0016 Publishing to GitHub Packages from a manual workflow](architecture/decisions/0016-github-packages-release.md) records the approved package name, registry, license and release workflow.
