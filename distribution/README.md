# Design System SDK

This local verification build packages a single Universal JSON snapshot and its generated Material UI and React Native outputs. Install the tarball with `npm install /path/to/company-design-system-1.2.0.tgz`.

| Import | API and platform peers |
| --- | --- |
| `@company/design-system/web` | `DesignSystemProvider`, theme and token hooks for direct Material UI components. Install React 19.2, React DOM 19.2, MUI 9.6 and Emotion 11.14. Next.js App Router consumers also use MUI's matching cache provider. |
| `@company/design-system/native` | `DesignSystemProvider`, `Button`, `TextInput`, Native theme hooks, and ten Native foundation exports including `View`, `Text`, `Pressable`, `Image`, `ScrollView` and stack and spacing helpers. Install React 19.2 and React Native 0.85.3 through the supported Expo SDK 56 integration. |
| `@company/design-system/tokens` | `getDesignTokens(mode?)`, `defaultMode` and `availableModes`. Returns immutable universal token values without framework dependencies. |
| `@company/design-system/schema` | `parseDesignSystem(text)`, `validateDesignSystem(value)`, `maxConfigBytes` and the Universal JSON types. Both validators return a discriminated result with either a validated config or diagnostics. |

Configure the provider at the app root. Import Web controls from Material UI and Native controls from the Native entry.

```tsx
import Button from '@mui/material/Button';
import { DesignSystemProvider } from '@company/design-system/web';

export function App() {
  return <DesignSystemProvider defaultMode="system"><Button>Save</Button></DesignSystemProvider>;
}
```

The archive includes `dist/config/` and `dist/generated/` for review. Apps consume bundled design snapshots through the SDK entries. Install and rebuild using the desired immutable version to upgrade or roll back. Native applications adopt the rebuild through a new app release or an approved OTA update.
