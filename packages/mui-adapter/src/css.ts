import type { ResolvedStyleDeclaration, ResolvedToken } from '@design-system/core';

export type StyleValue = ResolvedStyleDeclaration['value'];
export type Css = { [property: string]: string | number | Css };
type TokenValue<T extends ResolvedToken['type']> = Extract<ResolvedToken, { type: T }>['value'];

function structured(value: StyleValue) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
}

export function dimension(value: TokenValue<'dimension'>): string {
  return `${value.value}${value.unit}`;
}

export function color(value: TokenValue<'color'>): string {
  const alpha = value.alpha ?? 1;
  if (value.colorSpace === 'display-p3') {
    return `color(display-p3 ${value.components.join(' ')} / ${alpha})`;
  }
  const channels = value.components.map((part) => Math.round(part * 255)).join(', ');
  return alpha === 1 ? `rgb(${channels})` : `rgba(${channels}, ${alpha})`;
}

export function fontFamily(value: TokenValue<'fontFamily'>): string {
  return (typeof value === 'string' ? [value] : value)
    .map((name) => /\s/.test(name) ? JSON.stringify(name) : name).join(', ');
}

const weights: Readonly<Record<string, number>> = {
  thin: 100, hairline: 100, 'extra-light': 200, 'ultra-light': 200, light: 300, normal: 400,
  regular: 400, book: 400, medium: 500, 'semi-bold': 600, 'demi-bold': 600, bold: 700,
  'extra-bold': 800, 'ultra-bold': 800, black: 900, heavy: 900, 'extra-black': 950, 'ultra-black': 950,
};

export function fontWeight(value: TokenValue<'fontWeight'>): number {
  return typeof value === 'number' ? value : weights[value] ?? 400;
}

// A typography token has no letter case, so the text shows as written instead of MUI's uppercase Button and overline.
export function typography(value: TokenValue<'typography'>): Css {
  return {
    fontFamily: fontFamily(value.fontFamily),
    fontSize: dimension(value.fontSize),
    fontWeight: fontWeight(value.fontWeight),
    letterSpacing: dimension(value.letterSpacing),
    lineHeight: value.lineHeight,
    textTransform: 'none',
  };
}

export function duration(value: TokenValue<'duration'>): number {
  return value.unit === 's' ? 1000 * value.value : value.value;
}

export function easing(value: TokenValue<'cubicBezier'>): string {
  return `cubic-bezier(${value.join(', ')})`;
}

export function shadow(value: TokenValue<'shadow'>): string {
  const layers = 'offsetX' in value ? [value] : value;
  return layers.map((layer) => [
    layer.inset ? 'inset' : '',
    dimension(layer.offsetX), dimension(layer.offsetY), dimension(layer.blur), dimension(layer.spread), color(layer.color),
  ].filter(Boolean).join(' ')).join(', ');
}

export function propertyCss(property: string, rule: ResolvedStyleDeclaration | null): Css {
  const value = rule?.value;
  if (value === undefined) {
    const fields = property === 'typography' ? ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']
      : property === 'outlineWidth' ? ['outlineWidth', 'outlineStyle']
        : [property === 'shadow' ? 'boxShadow' : property];
    return Object.fromEntries(fields.map((key) => [key, 'revert-layer']));
  }

  // Each conversion runs after schema validation and capability checking for this property.
  switch (property) {
    case 'backgroundColor':
    case 'borderColor':
    case 'outlineColor':
    case 'color': return { [property]: color(value as TokenValue<'color'>) };
    case 'fontFamily': return { fontFamily: fontFamily(value as TokenValue<'fontFamily'>) };
    case 'fontWeight': return { fontWeight: fontWeight(value as TokenValue<'fontWeight'>) };
    case 'typography': return typography(value as TokenValue<'typography'>);
    case 'outlineWidth': return { outlineWidth: dimension(value as TokenValue<'dimension'>), outlineStyle: 'solid' };
    case 'shadow': return { boxShadow: shadow(value as TokenValue<'shadow'>) };
    case 'gridTemplateColumns':
      return { gridTemplateColumns: (value as readonly TokenValue<'dimension'>[]).map(dimension).join(' ') };
    case 'animationDuration': return { animationDuration: `${duration(value as TokenValue<'duration'>)}ms` };
    case 'transition': {
      const motion = value as TokenValue<'transition'>;
      return { transition: `all ${duration(motion.duration)}ms ${easing(motion.timingFunction)} ${duration(motion.delay)}ms` };
    }
    default: {
      if (typeof value === 'string' || typeof value === 'number') return { [property]: value };
      const data = structured(value);
      if (data && 'unit' in data) return { [property]: dimension(value as TokenValue<'dimension'>) };
      throw new Error(`No CSS conversion for "${property}".`);
    }
  }
}
