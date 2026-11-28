# Installation

Use Node.js 22.18 or newer in the 22.x line and the pnpm version in the root `package.json`. Run `pnpm install --frozen-lockfile`. The playgrounds already declare the workspace SDK and matching platform peers.

| Consumer | Workspace import | Runtime peers exercised |
| --- | --- | --- |
| Vite / React | `@design-system/web` | React 19.2.3, React DOM 19.2.3, Material UI 9.6.0, Emotion |
| Next.js App Router | `@design-system/web` | Web peers, Next.js 16.4.6, MUI's `v16-appRouter` integration |
| Expo / Native | `@design-system/native` | React 19.2.3 and React Native 0.85.3 through Expo SDK 56 |

Install Chromium for browser checks with `pnpm exec playwright install --with-deps chromium --only-shell`. Expo device or simulator testing requires a matching iOS or Android environment.

To use the local distribution outside this workspace, first run `pnpm package:build` here, then run `npm install /absolute/path/to/company-design-system-1.2.0.tgz` in the consuming project. Use `@company/design-system/web` or `@company/design-system/native` in that app. Install the applicable peers explicitly. The `/tokens` and `/schema` entries can be used in plain Node ESM without framework peers. [Distribution API and peer requirements](../distribution/README.md) · [Release status and gates](releasing.md)
