import type { ResolvedTheme, ResolvedToken } from '@design-system/core';
import { color, dimension, duration, easing, fontFamily, fontWeight, shadow, typography } from './css.ts';

type TokenValueMap = { [T in ResolvedToken['type']]: Extract<ResolvedToken, { type: T }>['value'] };
type TokenValue<T extends ResolvedToken['type']> = TokenValueMap[T];

export function projectTheme(theme: ResolvedTheme) {
  function read<T extends ResolvedToken['type']>(type: T, ...paths: string[]): TokenValue<T> | undefined {
    for (const path of paths) {
      const found = theme.tokens[path];
      if (found?.type === type) return found.value as TokenValue<T>;
    }
    return undefined;
  }

  function paletteColor(...paths: string[]): string | undefined {
    const value = read('color', ...paths);
    return value && color(value);
  }

  function role(name: string, ...fallbacks: string[]) {
    const path = `semantic.color.action.${name}`;
    const main = paletteColor(`${path}.default`, path, `semantic.color.feedback.${name}`, ...fallbacks);
    return main === undefined ? undefined : {
      main,
      light: paletteColor(`${path}.light`),
      dark: paletteColor(`${path}.dark`),
      contrastText: paletteColor(`${path}.contrast`, ...(name === 'primary' ? ['semantic.color.inverse'] : [])),
    };
  }

  const palette = {
    mode: theme.appearance ?? 'light',
    primary: role('primary', 'semantic.color.action'),
    secondary: role('secondary', 'semantic.color.secondary'),
    error: role('error', 'semantic.color.error'),
    warning: role('warning', 'semantic.color.warning'),
    info: role('info', 'semantic.color.info'),
    success: role('success', 'semantic.color.success'),
    background: {
      default: paletteColor('semantic.color.background.default', 'semantic.color.surface'),
      paper: paletteColor('semantic.color.background.surface', 'semantic.color.surface'),
    },
    text: {
      primary: paletteColor('semantic.color.text.primary', 'semantic.color.text'),
      secondary: paletteColor('semantic.color.text.secondary'),
      disabled: paletteColor('semantic.color.text.disabled'),
    },
    divider: paletteColor('semantic.color.divider', 'semantic.color.border.default', 'semantic.color.border'),
    action: {
      active: paletteColor('semantic.color.action.active'),
      hover: paletteColor('semantic.color.action.hover'),
      selected: paletteColor('semantic.color.action.selected'),
      disabled: paletteColor('semantic.color.action.disabled'),
      disabledBackground: paletteColor('semantic.color.action.disabledBackground'),
      focus: paletteColor('semantic.color.action.focus', 'semantic.color.focus'),
    },
  };

  const namedTypography: Record<string, ReturnType<typeof typography>> = Object.create(null);
  for (const [path, token] of Object.entries(theme.tokens)) {
    const name = path.match(/^semantic\.typography\.([A-Za-z][A-Za-z0-9_-]*)$/)?.[1];
    if (name && name !== 'body' && token?.type === 'typography') namedTypography[name] = typography(token.value);
  }
  const body = read('typography', 'semantic.typography.body');
  if (body) namedTypography.body1 ??= typography(body);
  const family = read('fontFamily', 'primitive.font.family') ?? body?.fontFamily;
  const weight = (role: string) => {
    const value = read('fontWeight', `primitive.font.weight.${role}`);
    return value === undefined ? undefined : fontWeight(value);
  };

  const unit = read('dimension', 'primitive.spacing.unit', 'primitive.spacing.small');
  const scale: Record<string, string> = Object.create(null);
  for (const [index, label] of ['zero', 'small', 'medium', 'large'].entries()) {
    const value = read('dimension', `primitive.spacing.${index}`, `primitive.spacing.${label}`);
    if (value) scale[index] = dimension(value);
  }
  for (const [path, token] of Object.entries(theme.tokens)) {
    const index = path.match(/^primitive\.spacing\.(0|[1-9][0-9]*)$/)?.[1];
    if (index && token?.type === 'dimension') scale[index] = dimension(token.value);
  }
  const radius = read('dimension', 'semantic.radius.default', 'primitive.radius');
  const shadows: Record<string, string> = Object.create(null);
  for (let index = 1; index <= 24; index++) {
    const value = read('shadow', `semantic.elevation.${index}`, ...(index === 1 ? ['semantic.shadow'] : []));
    if (value) shadows[index] = shadow(value);
  }
  const motionDurations: Record<string, number> = Object.create(null);
  for (const name of ['shortest', 'shorter', 'short', 'standard', 'complex', 'enteringScreen', 'leavingScreen']) {
    const value = read('duration', `primitive.motion.duration.${name}`, ...(name === 'standard' ? ['primitive.motion.duration'] : []));
    if (value) motionDurations[name] = duration(value);
  }
  const motionEasings: Record<string, string> = Object.create(null);
  for (const name of ['easeInOut', 'easeIn', 'easeOut', 'sharp']) {
    const value = read('cubicBezier', `primitive.motion.easing.${name}`, ...(name === 'easeInOut' ? ['primitive.motion.ease'] : []));
    if (value) motionEasings[name] = easing(value);
  }
  const zIndex: Record<string, number> = Object.create(null);
  for (const name of ['mobileStepper', 'fab', 'speedDial', 'appBar', 'drawer', 'modal', 'snackbar', 'tooltip']) {
    const value = read('number', `semantic.layer.${name}`);
    if (value !== undefined) zIndex[name] = value;
  }
  return {
    palette,
    typography: {
      ...namedTypography,
      fontFamily: family && fontFamily(family),
      fontWeightLight: weight('light'),
      fontWeightRegular: weight('regular'),
      fontWeightMedium: weight('medium'),
      fontWeightBold: weight('bold'),
    },
    spacing: { unit, scale },
    shape: radius && { borderRadius: radius.unit === 'px' ? radius.value : dimension(radius) },
    shadows,
    breakpoints: { values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536, ...theme.breakpoints } },
    transitions: { duration: motionDurations, easing: motionEasings },
    zIndex,
    tokenValues: Object.fromEntries(Object.entries(theme.tokens).map(([name, token]) => [name, token?.value])),
  };
}
