# Installation

Use Node.js 22.18 or newer in the 22.x line and the pnpm version in the root `package.json`. Run `pnpm install --frozen-lockfile`. The playgrounds already declare the workspace SDK and matching platform peers.

| Consumer | Workspace import | Runtime peers exercised |
| --- | --- | --- |
| Vite / React | `@design-system/web` | React 19.2.3, React DOM 19.2.3, Material UI 9.6.0, Emotion |
| Next.js App Router | `@design-system/web` | Web peers, Next.js 16.4.6, MUI's `v16-appRouter` integration |
| Expo / Native | `@design-system/native` | React 19.2.3 and React Native 0.85.3 through Expo SDK 56 |

Install Chromium for browser checks with `pnpm exec playwright install --with-deps chromium --only-shell`. Expo device or simulator testing requires a matching iOS or Android environment.

## Installing the published package

The package is on GitHub Packages. Its license is proprietary and for internal use only. Add this `.npmrc` to the app, and commit it:

```ini
@thanawutpanthong:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

GitHub Packages asks for a token even for a public package: set `NODE_AUTH_TOKEN` to a GitHub personal access token (classic) with `read:packages`. Keep the token in your shell or CI secrets, never in a file you commit. Then install a release, for example `npm install @thanawutpanthong/design-system@1.5.0`. Release candidates use the `next` tag: `npm install @thanawutpanthong/design-system@next`.

To try an unpublished build instead, run `pnpm package:build --config configs/design-system.bbl.json` here and `npm install /absolute/path/to/artifacts/thanawutpanthong-design-system-<version>.tgz` in the app.

Use `@thanawutpanthong/design-system/web` or `@thanawutpanthong/design-system/native` in that app. Install the applicable peers explicitly. The `/tokens` and `/schema` entries can be used in plain Node ESM without framework peers. [Distribution API and peer requirements](../distribution/README.md) · [Release status and gates](releasing.md)
