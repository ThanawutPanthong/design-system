# Visual validation

The Vite, Next.js and Expo playgrounds use shared fixture IDs and reference expectations. Web renders direct MUI controls. Expo renders the SDK's Native Button and TextInput. [Fixtures](../packages/visual-fixtures/fixtures.json)

| Scenario | Reference check |
| --- | --- |
| Primary and pressed Button | Compare the surface and rendered fill colors. Check minimum height, radius, label font size and horizontal padding. |
| Disabled Button | Check disabled activation semantics and the configured opacity. |
| Outlined Button | Check the visible border and the transparent fill on Web. Verify Native recipe border color and width for both operating systems. |
| Focused input | Check the focus-colored outline and input height. The minimum is 44 CSS px on Web, 44 dp on iOS, and 48 dp on Android. |
| Focused invalid input | Check the error-colored outline and its 2-unit border. Focus the invalid field in the Web playground. In Expo, enter an invalid address in Receipt email and leave it focused. |

## Web screenshots

Run `DESIGN_SYSTEM_SCREENSHOTS=/tmp/design-system-screenshots pnpm test:web`. Chromium renders both production Web apps in light and dark modes at 390 × 800 and 1024 × 800 CSS pixels. It captures the default, pressed, focused and focused-invalid states, for 32 PNGs. The environment variable is optional. CI always runs the assertions.

The sampled opaque pixels allow a difference of two RGB levels per channel. Computed dimensions and CSS properties use exact expectations. Screenshots disable animation and hide MUI's temporary touch ripple so the pressed recipe fill can be measured consistently. Review the PNGs when changing hierarchy, layout, or type. The automated measurements cover named parts of each scenario, while layout as a whole remains a review step.

The Vite fixtures live in Club contact details. In Expo, enter a player name and a valid Receipt email to enable Issue player pass. The invite action stays disabled until a pass and a valid Teammate email are available.

## Native verification

`pnpm test` checks the generated iOS and Android values for both modes. `pnpm test:native:components` exercises control behavior with Native Jest mocks. `pnpm test:native:bundle` checks both production exports. Device screenshots and checks for keyboard behavior, VoiceOver, TalkBack and text scaling remain pending. Follow the device checklist in the [implementation plan](implementation-plan.md).

## Local performance baseline

On Node 22.23.5, compiling the reference design for MUI, iOS and Android together took 21.58 ms median and 25.29 ms at the 95th percentile across 20 in-memory runs after five warm-up runs. This excludes file I/O and is a local observation.

| Production output | Uncompressed bytes |
| --- | ---: |
| Vite JavaScript entry | 437,950 |
| All Next.js client JavaScript chunks | 826,187 |
| iOS Hermes bundle | 1,609,938 |
| Android Hermes bundle | 1,614,976 |

The sizes include dependencies in the built playgrounds and reflect the generated production output. Native startup, frame timing and memory still need measurements on a device.
