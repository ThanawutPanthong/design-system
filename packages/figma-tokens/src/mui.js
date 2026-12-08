// MUI v9 adapter: design tokens -> MUI theme with light and dark color schemes.
// The palette mapping below is a first guess and still needs the designer's sign-off.
import { createTheme } from "@mui/material/styles";
import { light, dark } from "../dist/js/index.js";

function palette(t) {
  const c = t.semanticColor;
  return {
    primary: { main: c.surface.action.actionPrimary, contrastText: c.content.action.onActionPrimary },
    secondary: { main: c.surface.action.actionSecondary, contrastText: c.content.action.onActionSecondary },
    error: { main: c.surface.negative.negativePrimary, contrastText: c.content.negative.onNegativePrimary },
    background: { default: c.surface.general.generalDefault, paper: c.surface.general.generalRised },
    // generalPrimary is the brand blue in Figma, so body text uses generalSecondary.
    text: { primary: c.content.general.generalSecondary, secondary: c.content.action.actionTertiary },
    divider: c.border.general.generalPrimary,
  };
}

const type = light.typography;

const dsThemeOptions = {
  // CSS variables follow the same data-theme attribute as @ds/tokens/css/*.css,
  // so MUI's useColorScheme().setMode() switches both together.
  cssVariables: { colorSchemeSelector: '[data-theme="%s"]' },
  colorSchemes: {
    light: { palette: palette(light) },
    dark: { palette: palette(dark) },
  },
  spacing: parseFloat(light.spacing.general.space1),
  shape: { borderRadius: parseFloat(light.radius.radius2) },
  typography: {
    fontFamily: type.bodyMedium.fontFamily,
    body1: type.bodyMedium,
    body2: type.bodySmall,
    h6: type.titleMedium,
    caption: type.captionMedium,
    button: { ...type.labelMedium, textTransform: "none" },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: light.actionSpace.height.medium } },
    },
  },
};

/** Create the design-system MUI theme. Extra options are merged on top, same as MUI's createTheme. */
export function createDsTheme(...overrides) {
  return createTheme(dsThemeOptions, ...overrides);
}
