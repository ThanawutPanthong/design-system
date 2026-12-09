import type { ResolvedToken } from '@design-system/core';
import type { TextStyle, ViewStyle } from 'react-native';
import type { NativeTiming } from './runtime.ts';

type ValueMap = { [T in ResolvedToken['type']]: Extract<ResolvedToken, { type: T }>['value'] };
export type TokenValue<T extends ResolvedToken['type']> = ValueMap[T];

export function length(value: TokenValue<'dimension'>): number | undefined {
  return value.unit === 'px' && Number.isFinite(Math.fround(value.value)) ? value.value : undefined;
}

export function color(value: TokenValue<'color'>): string | undefined {
  if (value.colorSpace !== 'srgb') return undefined;
  const rgb = value.components.map((part) => Math.round(part * 255)).join(', ');
  return value.alpha === undefined || value.alpha === 1 ? `rgb(${rgb})` : `rgba(${rgb}, ${value.alpha})`;
}

const weights = {
  thin: 100, hairline: 100, 'extra-light': 200, 'ultra-light': 200, light: 300, normal: 400,
  regular: 400, book: 400, medium: 500, 'semi-bold': 600, 'demi-bold': 600, bold: 700,
  'extra-bold': 800, 'ultra-bold': 800, black: 900, heavy: 900, 'extra-black': 950, 'ultra-black': 950,
} satisfies Record<Exclude<TokenValue<'fontWeight'>, number>, number>;

export function weight(value: TokenValue<'fontWeight'>) {
  const requested = typeof value === 'number' ? value : weights[value];
  const available = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
  const closest = available.reduce((prior, next) => Math.abs(next - requested) < Math.abs(prior - requested) ? next : prior);
  return { value: closest, approximate: closest !== requested };
}

export function family(value: TokenValue<'fontFamily'>, platform: 'ios' | 'android') {
  const names = typeof value === 'string' ? [value] : value;
  const first = names[0];
  if (!first) return undefined;
  return { value: first === 'sans-serif' && platform === 'ios' ? 'System' : first, approximate: names.length > 1 };
}

export function text(value: TokenValue<'typography'>, platform: 'ios' | 'android') {
  const fontSize = length(value.fontSize);
  const letterSpacing = length(value.letterSpacing);
  const fontFamily = family(value.fontFamily, platform);
  const fontWeight = weight(value.fontWeight);
  if (!fontFamily || fontSize === undefined || fontSize <= 0 || letterSpacing === undefined || value.lineHeight <= 0
    || !Number.isFinite(Math.fround(fontSize * value.lineHeight))) return undefined;
  return {
    value: { fontFamily: fontFamily.value, fontSize, fontWeight: fontWeight.value, letterSpacing } satisfies TextStyle,
    ratio: value.lineHeight,
    approximate: fontFamily.approximate || fontWeight.approximate,
  };
}

export function boxShadow(value: TokenValue<'shadow'>): Exclude<ViewStyle['boxShadow'], string | undefined> | undefined {
  const layers = 'offsetX' in value ? [value] : value;
  const output: NonNullable<Exclude<ViewStyle['boxShadow'], string>>[number][] = [];
  for (const layer of layers) {
    const offsetX = length(layer.offsetX);
    const offsetY = length(layer.offsetY);
    const blurRadius = length(layer.blur);
    const spreadDistance = length(layer.spread);
    const tint = color(layer.color);
    if (offsetX === undefined || offsetY === undefined || blurRadius === undefined || blurRadius < 0
      || spreadDistance === undefined || !tint) return undefined;
    output.push({ offsetX, offsetY, blurRadius, spreadDistance, color: tint, ...(layer.inset && { inset: true }) });
  }
  return output;
}

export function stroke(value: TokenValue<'strokeStyle'>): ViewStyle['borderStyle'] {
  return value === 'solid' || value === 'dotted' || value === 'dashed' ? value : undefined;
}

export function milliseconds(value: TokenValue<'duration'>): number | undefined {
  const result = value.unit === 's' ? value.value * 1000 : value.value;
  return Number.isFinite(result) ? result : undefined;
}

export function timing(value: TokenValue<'transition'>): NativeTiming | undefined {
  const duration = milliseconds(value.duration);
  const delay = milliseconds(value.delay);
  return duration === undefined || delay === undefined ? undefined : { duration, delay, easing: value.timingFunction };
}
