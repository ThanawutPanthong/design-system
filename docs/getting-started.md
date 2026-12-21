# Getting started

The design system uses one Universal JSON configuration to produce a Material UI theme for Web and generated recipes for React Native. Start with [workspace installation](installation.md) and the [reference configuration](../configs/design-system.json).

1. Run `pnpm validate:config` from the workspace root.
2. Run `pnpm dev:web`, `pnpm dev:next`, or `pnpm dev:native` to explore one of the supported playgrounds.
3. Change a token in the configuration, then run `pnpm compile:web` and `pnpm compile:native` before reloading the relevant apps. Use `pnpm compile:design-system` to generate the framework-independent artifacts.
4. Run the [visual checks](visual-validation.md) to compare actual Web output with the reference expectations.

| Topic | Guide |
| --- | --- |
| Configure the design system | [Configuration reference](configuration-reference.md), [design tokens](specifications/design-tokens.md), [component recipes](specifications/component-recipes.md), [themes](specifications/theme-modes.md), [platform overrides](specifications/platform-overrides.md) |
| Integrate into a consumer | Web component examples, props and Tokens (`pnpm dev:storybook`), [Web](web-integration.md), [Next.js](nextjs-integration.md), [Native](native-integration.md) |
| Extend or debug | [Custom components](custom-components.md), [supported properties](supported-properties.md), [compiler diagnostics](compiler-diagnostics.md), [troubleshooting](troubleshooting.md) |
| Check compatibility and release status | [Component coverage](requirements/component-coverage.md), [migration](migration-guide.md), [releasing](releasing.md) |
