# React and Material UI

Import Material UI components directly. The provider supplies the generated MUI theme, and the original props and `sx` remain available.

```tsx
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import { StyledEngineProvider } from '@mui/material/styles';
import { DesignSystemProvider } from '@design-system/web';

export function App() {
  return (
    <StyledEngineProvider enableCssLayer>
      <DesignSystemProvider defaultMode="system">
        <CssBaseline />
        <Button variant="outlined" sx={{ borderRadius: '20px' }}>Save</Button>
      </DesignSystemProvider>
    </StyledEngineProvider>
  );
}
```

Without `enableCssLayer`, the theme can override your `sx`. In the Next.js App Router, follow [Next.js integration](nextjs-integration.md) instead.

| API | Signature and behavior |
| --- | --- |
| `DesignSystemProvider` | Accepts `children`, optional controlled `mode`, uncontrolled `defaultMode`, `onModeChange(mode)`, and `customizeTheme(theme): Theme`. Renders a provider for the MUI theme and SDK hooks. |
| `useDesignSystem()` | Returns the selected `mode`, current `resolvedMode`, available named `modes`, and `setMode(mode)`. Use inside the provider. |
| `useDesignTokens()` | Returns the typed token dictionary for the resolved mode. Use inside the provider. |
| `getDesignSystemTheme(mode?)` | Returns the generated MUI `Theme` for a named mode or for `system`. Defaults to the configured mode. |

These APIs target React Web with the peers listed in [installation](installation.md). The MUI module augmentation supports the generated typography variants and named breakpoints. See the [adapter guide](adapters/mui.md) for slot coverage, style order, and system-mode limitations.
