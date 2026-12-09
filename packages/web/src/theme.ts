import { createTheme, type CSSObject, type Theme, type ThemeOptions } from '@mui/material/styles';
import type { ButtonProps } from '@mui/material/Button';
import type { IconButtonProps } from '@mui/material/IconButton';
import type { TextFieldProps } from '@mui/material/TextField';
import { webPreset } from '../generated/web/preset';
import '../generated/web/augmentation';

export type NamedMode = keyof typeof webPreset.modes;
export type DesignSystemMode = NamedMode | 'system';
export type WebDesignTokens = typeof webPreset.modes[NamedMode]['tokenValues'];

type SlotRules = {
  readonly defaultProps: Readonly<Record<string, string | boolean>>;
  readonly rules: readonly CSSObject[];
};

interface ModeData {
  readonly palette: NonNullable<ThemeOptions['palette']>;
  readonly typography: NonNullable<ThemeOptions['typography']>;
  readonly spacing: { unit?: { value: number; unit: 'px' | 'rem' }; scale: Readonly<Record<string, string>> };
  readonly shape?: ThemeOptions['shape'];
  readonly shadows: Readonly<Record<string, string>>;
  readonly breakpoints: NonNullable<ThemeOptions['breakpoints']>;
  readonly transitions: NonNullable<ThemeOptions['transitions']>;
  readonly zIndex: NonNullable<ThemeOptions['zIndex']>;
  readonly components: { readonly MuiButton?: SlotRules; readonly MuiIconButton?: SlotRules; readonly MuiTextField?: SlotRules };
  readonly tokenValues: WebDesignTokens;
}

declare module '@mui/material/styles' {
  interface Theme {
    designSystem?: { readonly tokenValues: WebDesignTokens };
  }
  interface ThemeOptions {
    designSystem?: { readonly tokenValues: WebDesignTokens };
  }
}

const modes: Readonly<Record<NamedMode, ModeData>> = webPreset.modes;
export const defaultMode = webPreset.defaultMode;
export const systemModes = webPreset.systemModes;
export const availableModes: readonly NamedMode[] = Object.freeze(
  // Object.keys returns the own mode names from the generated artifact.
  Object.keys(modes) as NamedMode[],
);

function spacing({ unit, scale }: ModeData['spacing']): ThemeOptions['spacing'] {
  if (!unit && !Object.keys(scale).length) return undefined;
  return (factor: number | string) => {
    if (typeof factor === 'string') return factor;
    const exact = scale[String(Math.abs(factor))];
    if (exact !== undefined) return factor < 0 ? `calc(-1 * ${exact})` : exact;
    if (factor === 0) return '0px';
    return `${factor * (unit?.value ?? 8)}${unit?.unit ?? 'px'}`;
  };
}

function ruleStyles(light: SlotRules | undefined, dark?: SlotRules, system = false): CSSObject[] {
  if (!system) return [...(light?.rules ?? [])];
  return [
    ...(light?.rules ?? []).map((rule) => ({ '@media (prefers-color-scheme: light)': rule })),
    ...(dark?.rules ?? []).map((rule) => ({ '@media (prefers-color-scheme: dark)': rule })),
  ];
}

const fallbackShadows = createTheme().shadows;
function options(data: ModeData, dark?: ModeData): ThemeOptions {
  const shadows: Theme['shadows'] = [...fallbackShadows];
  for (const [index, value] of Object.entries(data.shadows)) {
    const level = Number(index);
    if (Number.isInteger(level) && level >= 1 && level < shadows.length) shadows[level] = value;
  }
  const system = dark !== undefined;
  const { MuiButton: button, MuiIconButton: iconButton, MuiTextField: textField } = data.components;
  const components: NonNullable<ThemeOptions['components']> = {};
  if (button || dark?.components.MuiButton) {
    const rules = ruleStyles(button, dark?.components.MuiButton, system);
    components.MuiButton = {
      // The adapter only emits valid values from its MUI prop mapping.
      defaultProps: button?.defaultProps as Pick<ButtonProps, 'variant' | 'size' | 'color' | 'disableElevation'> | undefined,
      styleOverrides: { root: () => rules },
    };
  }
  if (iconButton || dark?.components.MuiIconButton) {
    const rules = ruleStyles(iconButton, dark?.components.MuiIconButton, system);
    components.MuiIconButton = {
      defaultProps: iconButton?.defaultProps as Pick<IconButtonProps, 'size' | 'color'> | undefined,
      styleOverrides: { root: () => rules },
    };
  }
  if (textField || dark?.components.MuiTextField) {
    const rules = ruleStyles(textField, dark?.components.MuiTextField, system);
    components.MuiTextField = {
      defaultProps: textField?.defaultProps as Pick<TextFieldProps, 'variant'> | undefined,
      styleOverrides: { root: () => rules },
    };
  }

  const colorData = [data.palette, dark?.palette];
  const nativeColor = /color\(display-p3/.test(JSON.stringify(colorData));
  return {
    ...(dark
      ? {
          cssVariables: { colorSchemeSelector: 'media', nativeColor },
          colorSchemes: { light: { palette: data.palette }, dark: { palette: dark.palette } },
        }
      : {
          palette: data.palette,
          ...(nativeColor && { cssVariables: { nativeColor: true } }),
        }),
    typography: data.typography,
    spacing: spacing(data.spacing),
    shape: data.shape,
    shadows,
    breakpoints: data.breakpoints,
    transitions: data.transitions,
    zIndex: data.zIndex,
    modularCssLayers: true,
    designSystem: { tokenValues: data.tokenValues },
    components,
  };
}

const themes = new Map<DesignSystemMode, Theme>();

export function getDesignSystemTheme(mode: DesignSystemMode = defaultMode): Theme {
  const cached = themes.get(mode);
  if (cached) return cached;
  const theme = createTheme(mode === 'system'
    ? options(modes[systemModes.light], modes[systemModes.dark])
    : options(modes[mode]));
  themes.set(mode, theme);
  return theme;
}

export function tokensFor(mode: NamedMode): WebDesignTokens {
  return modes[mode].tokenValues;
}
