# Design System SDK

This package holds the BBL design as a single Universal JSON snapshot with its generated Material UI and React Native outputs.

The package is on GitHub Packages. Its license is proprietary and for internal use only. Add this `.npmrc` to the app, and commit it:

```ini
@thanawutpanthong:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

GitHub Packages asks for a token even for a public package: set `NODE_AUTH_TOKEN` to a GitHub personal access token (classic) with `read:packages`. Keep the token in your shell or CI secrets, never in a file you commit. Then install a release, for example `npm install @thanawutpanthong/design-system@1.5.0`. Release candidates use the `next` tag: `npm install @thanawutpanthong/design-system@next`. Until the first stable version is released, an install without a tag or version fails with `ETARGET`.

| Import | API and platform peers |
| --- | --- |
| `@thanawutpanthong/design-system/web` | `DesignSystemProvider`, theme and token hooks for direct Material UI components. Install React 19.2, React DOM 19.2, MUI 9.6 and Emotion 11.14. Next.js App Router consumers also use MUI's matching cache provider. |
| `@thanawutpanthong/design-system/native` | Provider and theme hooks, ten Native foundation components, and `Button`, `TextInput`, `IconButton`, `Switch`, `Checkbox`, `Radio` and `SearchInput`. Install React 19.2 and React Native 0.85.3 through the supported Expo SDK 56 integration. |
| `@thanawutpanthong/design-system/tokens` | `getDesignTokens(mode?)`, `defaultMode` and `availableModes`. Returns immutable universal token values without framework dependencies. |
| `@thanawutpanthong/design-system/schema` | `parseDesignSystem(text)`, `validateDesignSystem(value)`, `maxConfigBytes` and the Universal JSON types. Both validators return a discriminated result with either a validated config or diagnostics. |

Configure the provider at the app root. Import Web controls from Material UI and Native controls from the Native entry.

```tsx
import Button from '@mui/material/Button';
import { DesignSystemProvider } from '@thanawutpanthong/design-system/web';

export function App() {
  return <DesignSystemProvider defaultMode="system"><Button>Save</Button></DesignSystemProvider>;
}
```

The archive includes `dist/config/` and `dist/generated/` for review. Apps consume bundled design snapshots through the SDK entries. Install and rebuild using the desired immutable version to upgrade or roll back. Native applications adopt the rebuild through a new app release or an approved OTA update.
