# Universal Design System SDK

A workspace for a JSON-driven MUI Web and React Native design system. [PROJECT_SPEC.md](PROJECT_SPEC.md) defines the product and its acceptance criteria. See the [implementation plan](docs/implementation-plan.md) for phase status and outstanding verification.

Start with the [integration and configuration guides](docs/getting-started.md). The [visual validation guide](docs/visual-validation.md) explains the shared fixtures and how to save screenshots.

## Playground preview

![Ember Arcade dark theme in the Web playground and the React Native Android playground](docs/presentation/Screenshot%202026-11-29%20214742.png)

## Update the BBL design from Figma

1. Follow the [Figma token guide](packages/figma-tokens/README.md) to fetch the variables and regenerate `packages/figma-tokens/dtcg/`.
2. Run `pnpm tokens:build` to generate `configs/design-system.bbl.json`. Commit it together with the `dtcg/` changes, and never edit it by hand.
3. Run `pnpm dev:bbl` to check the result.

Component recipes and the mapping from SDK names to Figma tokens are in `configs/design-system.bbl.base.json`. To package the BBL design, run `pnpm package:build --config configs/design-system.bbl.json`.

## Workspace setup

Use Node.js 22.18 or later within the 22.x line and the pnpm version in the root package manifest. Use an official Node.js build, because the Ubuntu `nodejs` package cannot run the TypeScript scripts. Run `pnpm install --frozen-lockfile` from the workspace root to install the locked dependencies.

| Command | Purpose |
| --- | --- |
| `pnpm dev:web` | Start the Vite React and MUI playground |
| `pnpm dev:retro` | Compile the orange arcade example and open its Vite playground |
| `pnpm dev:bbl` | Generate the BBL configuration and open it in the Vite playground |
| `pnpm dev:storybook` | Open the Design Catalog with the BBL theme: Web components, Tokens and Figma variants beside the Figma images |
| `pnpm build:storybook` | Type-check the stories and build those docs as a static site |
| `pnpm test:storybook` | Build the docs and check their pages and a few BBL styles in Chromium |
| `pnpm dev:next` | Start the Next.js App Router playground |
| `pnpm dev:native` | Start Expo Metro for Android and iOS |
| `pnpm lint` | Check source and Nx dependency boundaries |
| `pnpm typecheck` | Type-check each playground |
| `pnpm test` | Run the workspace, schema, Core, compiler and adapter tests |
| `pnpm test:integration` | Verify allowed and forbidden imports through ESLint and Nx |
| `pnpm tokens:build` | Build the Figma tokens and generate `configs/design-system.bbl.json` |
| `pnpm compile:native` | Generate the iOS and Android presets |
| `pnpm compile:web` | Generate the MUI preset and type augmentation |
| `pnpm test:web` | Build and verify Vite and Next.js in Chromium |
| `pnpm test:native:components` | Verify the themed Native controls with React Native Testing Library |
| `pnpm test:native:bundle` | Audit iOS and Android Metro source maps for dependency isolation |
| `pnpm build` | Build both Web apps and export Android and iOS bundles |
| `pnpm package:build` | Compile and pack the SDK as a local npm tarball |
| `pnpm package:verify` | Test installation, design upgrade and rollback in isolated consumer apps |

Native simulator or device runs require their respective platform tooling. The CI Expo export checks bundle creation. The Native playground uses the [generated Native theme and recipes](docs/adapters/native.md). The Web playgrounds consume the generated MUI theme. See the [Web adapter guide](docs/adapters/mui.md) for provider setup and browser test requirements.

Run `pnpm validate:config` to validate the reference configuration and template. Run `pnpm compile:design-system` to generate the universal artifacts and verification manifest. See the [compiler guide](docs/architecture/compiler.md) and the [release guide](docs/releasing.md) for the build outputs and verification procedure. Follow the [dependency boundaries](docs/architecture/dependency-boundaries.md) when adding a project.
