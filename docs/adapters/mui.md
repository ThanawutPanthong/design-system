# MUI Web adapter

The verified Web slice uses Material UI 9.6.0 with Emotion. The build lowers Universal JSON into a Web-only preset and TypeScript augmentation. The Web entry consumes that preset and supplies a real MUI theme. It imports no compiler, schema validation or Native modules.

## Consumer integration

Use the Web provider with original Material UI components.

```tsx
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { StyledEngineProvider } from '@mui/material/styles';
import { DesignSystemProvider } from '@design-system/web';

export function App() {
  return (
    <StyledEngineProvider enableCssLayer>
      <DesignSystemProvider defaultMode="system">
        <TextField label="Email" slotProps={{ htmlInput: { type: 'email' } }} />
        <Button variant="contained" sx={{ borderRadius: '20px' }}>Save</Button>
      </DesignSystemProvider>
    </StyledEngineProvider>
  );
}
```

In Next.js App Router, use `AppRouterCacheProvider` from `@mui/material-nextjs/v16-appRouter` with `options={{ enableCssLayer: true }}` around the design system provider. The Emotion cache streams server-generated styles to the document head. Applications can include MUI's `CssBaseline` for the theme's page background and typography. The examples use the workspace package name before npm distribution. [MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/) · [MUI cascade layers](https://mui.com/material-ui/customization/css-layers/)

`mode` and `onModeChange` support controlled selection. `defaultMode` initializes local selection. `useDesignSystem` exposes the requested mode, resolved named mode, supported names and a setter. `useDesignTokens` returns the generated token values for the active named mode. The `customizeTheme` callback receives the current MUI theme and should return a new theme. Apps may also use `getDesignSystemTheme` with the stock `ThemeProvider`. Original component props, `styled`, `useTheme`, `slotProps` and `sx` remain available.

System preference applies palette and recipe styles through CSS media queries, including before React hydration. The JavaScript token hook resolves the browser preference after hydration and listens for changes. Named selections use their full theme snapshots. When the two system snapshots differ in non-palette global MUI options, the compiler emits `MUI_SYSTEM_GLOBAL_VALUES`. In system mode those globals use the light mapping; explicit named modes use their own values. Initial mode is local to the provider and is not persisted. [MUI CSS theme variable configuration](https://mui.com/material-ui/customization/css-theme-variables/configuration/)

## Token mapping

| Theme area | Organizational paths and Web behavior |
| --- | --- |
| Palette | `semantic.color.action.<role>` or `<role>.default`, feedback roles, background, text, divider and action states. The reference's flat action, surface, text, border and inverse tokens are supported. Unspecified roles use MUI defaults. Other tokens remain available through typed token access. |
| Typography | `primitive.font.family`, weight roles and `semantic.typography.<variant>`. `body` maps to `body1`. Named variants generate MUI augmentation. Each token-based style sets `textTransform: none`, because a typography token has no letter case, so Button and overline text show as written. |
| Spacing | Use `primitive.spacing.unit` or `small` as the step. Numeric keys represent exact slots. `small`, `medium` and `large` act as fallback keys for slots 1, 2 and 3. Fully resolved recipe dimensions emit CSS lengths directly. |
| Shape | `semantic.radius.default` or `primitive.radius` supplies the global radius. |
| Elevation | `semantic.elevation.1` through `.24` replace entries in MUI's 25-entry shadows array. `semantic.shadow` is a fallback for level 1. |
| Breakpoints | The configured threshold values extend or replace entries in MUI's standard set. Custom names receive TypeScript augmentation. |
| Motion | `primitive.motion.duration.<role>` and `primitive.motion.easing.<role>` set MUI transition defaults, with the reference's flat duration and ease fallbacks. Recipe motion emits reduced-motion rules. |
| Layering | `semantic.layer.<MuiZIndexKey>` supplies optional z-index overrides. |

## Recipe coverage

| Recipe | MUI mapping | Verified scope and limitations |
| --- | --- | --- |
| Button | `MuiButton` and public root, start/end icon and loading indicator classes | Solid maps to contained, outline to outlined, ghost to text, and link to the custom variant `link`, which the generated augmentation adds only when the recipe styles it. Sizes use stock size props, plus `size="xsmall"`, which the generated augmentation adds to the size prop only when the recipe styles it. Primary, neutral and negative map to primary, inherit and error. PrimaryInverse and neutralInverse map to the custom colors `primaryInverse` and `neutralInverse`, which the generated augmentation adds to the color prop only when the recipe styles them. They have no MUI palette entry, so only the recipe colors them. Other MUI color props, and error when the recipe has no negative intent, retain MUI palette behavior. The logical label uses root typography, text color and text decoration. States use hover, active, focus-visible, disabled and loading conditions. The theme sets `disableElevation` by default because the recipe owns the shadow. Apps can pass `disableElevation={false}`. The loading indicator rule targets the indicator inside MUI's loading wrapper. While the spinner is centered, the last rule makes the label transparent, as MUI does. |
| IconButton | `MuiIconButton` root. The icon inherits the root color. | MUI IconButton has no variant prop, so `data-appearance="solid"` or `"outline"` selects those styles and no attribute means ghost. Sizes use stock size props, plus `size="xsmall"` as for Button. Intents map to colors as for Button. States use hover, active, focus-visible, disabled and loading conditions. An outline recipe must set `borderStyle`, because MUI's ButtonBase removes the border. While loading, the icon is transparent and the spinner takes the icon color. |
| TextInput | `MuiTextField` with the InputBase root and input, InputLabel, OutlinedInput notched outline, and FormHelperText classes | Outline maps to outlined and plain to standard. The filled variant remains available with common slot styles. Focus, error, disabled, read-only and required conditions use the input's public state classes and native required state. Leading and trailing icon slots emit diagnostics. Original adornment props remain available. The standard label is raised above the container background. |

Ordered `styleOverrides` use zero-specificity conditions with public classes. MUI cascade layers let the generated theme override base styles while preserving consumer `sx` precedence. Reset declarations use `revert-layer` to remove the themed contribution and reveal MUI defaults. Unmapped component recipes and unsupported properties produce compatibility diagnostics. Broad recipe mappings follow the cross-platform slice. [MUI Button API](https://mui.com/material-ui/api/button/) · [MUI TextField API](https://mui.com/material-ui/api/text-field/) · [MUI OutlinedInput API](https://mui.com/material-ui/api/outlined-input/)

## Build and verify

- `pnpm compile:web` generates the Web preset and declaration augmentation ahead of use. Nx generates the preset automatically for the development, build and typecheck tasks that need it.
- `pnpm test:web` builds Vite and Next.js and runs Chromium tests for computed styles, focus visibility, slot props, user overrides, mode switching, server rendering and hydration. Install Chromium offline support libraries and the Playwright browser with `pnpm exec playwright install --with-deps chromium --only-shell` on supported Linux CI runners.
- Read the [MUI component inventory](../requirements/mui-inventory.md) for export availability and the [implementation plan](../implementation-plan.md) for phase status.
