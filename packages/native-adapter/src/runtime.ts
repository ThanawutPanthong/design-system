import type { ColorValue, ImageStyle, StyleProp, TextStyle, ViewStyle } from 'react-native';

export type NativePlatform = 'ios' | 'android';
export type SlotKind = 'view' | 'text' | 'image';
export type NativeStyle = { view: ViewStyle; text: TextStyle; image: ImageStyle };

export interface NativeTiming {
  readonly duration: number;
  readonly delay: number;
  readonly easing?: readonly [number, number, number, number];
}

interface NativeTokenValues {
  color: string;
  dimension: number;
  number: number;
  fontFamily: string;
  fontWeight: NonNullable<TextStyle['fontWeight']>;
  typography: TextStyle;
  shadow: NonNullable<ViewStyle['boxShadow']>;
  border: Pick<ViewStyle, 'borderColor' | 'borderWidth' | 'borderStyle'>;
  strokeStyle: NonNullable<ViewStyle['borderStyle']>;
  duration: number;
  cubicBezier: NonNullable<NativeTiming['easing']>;
  transition: NativeTiming;
}

export type NativeToken = {
  [Type in keyof NativeTokenValues]: {
    readonly type: Type;
    readonly value: NativeTokenValues[Type];
    readonly sourcePath: string;
  };
}[keyof NativeTokenValues];

export interface NativeCondition {
  readonly variants?: Readonly<Record<string, string>>;
  readonly states?: Readonly<Partial<Record<string, boolean>>>;
  readonly minWidth?: number;
}

export interface NativeDeclaration<Kind extends SlotKind> {
  readonly style?: Readonly<NativeStyle[Kind]>;
  readonly foregroundColor?: ColorValue;
  readonly lineHeightRatio?: number;
  readonly logicalTextAlign?: 'start' | 'end';
  readonly motion?: NativeTiming;
}

export type NativeSlotRecipe = {
  [Kind in SlotKind]: {
    readonly kind: Kind;
    readonly layers: readonly {
      readonly when: NativeCondition;
      readonly declarations: Readonly<Partial<Record<string, NativeDeclaration<Kind> | null>>>;
    }[];
  };
}[SlotKind];

export interface NativeRecipe {
  readonly name: string;
  readonly defaults: Readonly<Record<string, string>>;
  readonly states: readonly string[];
  readonly slots: Readonly<Partial<Record<string, NativeSlotRecipe>>>;
}

export interface NativeTheme {
  readonly platform: NativePlatform;
  readonly name: string;
  readonly appearance?: 'light' | 'dark';
  readonly brand?: string;
  readonly density?: string;
  readonly tokens: Readonly<Partial<Record<string, NativeToken>>>;
  readonly breakpoints: Readonly<Partial<Record<string, number>>>;
  readonly recipes: Readonly<Partial<Record<string, NativeRecipe>>>;
}

export interface NativePreset {
  readonly defaultMode: string;
  readonly systemModes: Readonly<{ light: string; dark: string }>;
  readonly modes: Readonly<Partial<Record<string, NativeTheme>>>;
}

export interface NativeRecipeOptions {
  readonly variants?: Readonly<Record<string, string>>;
  readonly states?: Readonly<Partial<Record<string, boolean>>>;
  readonly width?: number;
  readonly rtl?: boolean;
  readonly reduceMotion?: boolean;
}

type SlotResult<Kind extends SlotKind> = {
  readonly kind: Kind;
  readonly style: NativeStyle[Kind];
  readonly foregroundColor?: ColorValue;
  readonly motion?: NativeTiming;
};

export type ResolvedNativeSlot = { [Kind in SlotKind]: SlotResult<Kind> }[SlotKind];
export type ResolvedNativeRecipe = Readonly<{
  slots: Partial<Record<string, ResolvedNativeSlot>>;
}>;

export function selectNativeTheme(
  preset: NativePreset,
  mode: string = preset.defaultMode,
  appearance?: 'light' | 'dark' | null,
): NativeTheme {
  const name = mode === 'system' ? appearance ? preset.systemModes[appearance] : preset.defaultMode : mode;
  const theme = Object.hasOwn(preset.modes, name) ? preset.modes[name] : undefined;
  if (!theme) throw new Error(`Unknown Native theme "${name}".`);
  return theme;
}

export function resolveNativeRecipe(recipe: NativeRecipe, options: NativeRecipeOptions = {}): ResolvedNativeRecipe {
  const { states, width, rtl, reduceMotion } = options;
  if (width !== undefined && (!Number.isFinite(width) || width < 0)) throw new Error('Recipe width must be finite and non-negative.');
  const variants = { ...recipe.defaults, ...options.variants };

  function matches(condition: NativeCondition): boolean {
    if (condition.minWidth !== undefined && (width === undefined || width < condition.minWidth)) return false;
    if (condition.variants) {
      for (const name in condition.variants) {
        if (Object.hasOwn(condition.variants, name)
          && (!Object.hasOwn(variants, name) || variants[name] !== condition.variants[name])) return false;
      }
    }
    if (condition.states) {
      for (const name in condition.states) {
        if (!Object.hasOwn(condition.states, name)) continue;
        const active = states !== undefined && Object.hasOwn(states, name) && states[name] === true;
        if (active !== condition.states[name]) return false;
      }
    }
    return true;
  }

  const result: Partial<Record<string, ResolvedNativeSlot>> = Object.create(null);
  for (const [name, slot] of Object.entries(recipe.slots)) {
    if (!slot) continue;
    const winners = new Map<string, NativeDeclaration<SlotKind>>();
    for (const layer of slot.layers) {
      if (!matches(layer.when)) continue;
      const { declarations } = layer;
      // Apply the typography shorthand before any individual properties in the same layer.
      const typography = declarations.typography;
      if (typography !== undefined) {
        winners.delete('typography');
        if (typography !== null) winners.set('typography', typography);
      }
      for (const property in declarations) {
        if (property === 'typography' || !Object.hasOwn(declarations, property)) continue;
        const declaration = declarations[property];
        if (declaration === undefined) continue;
        winners.delete(property);
        if (declaration !== null) winners.set(property, declaration);
      }
    }

    const style: TextStyle = {};
    let foregroundColor: ColorValue | undefined;
    let ratio: number | undefined;
    let motion: NativeTiming | undefined;
    for (const patch of winners.values()) {
      Object.assign(style, patch.style);
      foregroundColor = patch.foregroundColor ?? foregroundColor;
      ratio = patch.lineHeightRatio ?? ratio;
      motion = patch.motion ?? motion;
      if (patch.logicalTextAlign) {
        style.textAlign = (patch.logicalTextAlign === 'start') !== Boolean(rtl) ? 'left' : 'right';
      }
    }
    if (slot.kind === 'text' && ratio !== undefined && typeof style.fontSize === 'number') {
      const height = ratio * style.fontSize;
      if (!Number.isFinite(Math.fround(height))) throw new Error('Resolved Native line height exceeds the supported range.');
      style.lineHeight = height;
    }
    // All generated patches were checked against the style category of this slot.
    result[name] = Object.freeze({
      kind: slot.kind,
      style: Object.freeze(style),
      ...(foregroundColor !== undefined && { foregroundColor }),
      ...(motion && { motion: reduceMotion ? { ...motion, duration: 0, delay: 0 } : motion }),
    }) as ResolvedNativeSlot;
  }
  return Object.freeze({ slots: Object.freeze(result) });
}

export function getNativeSlot<Kind extends SlotKind>(
  recipe: ResolvedNativeRecipe, name: string, kind: Kind,
): SlotResult<Kind> | undefined {
  const slot = Object.hasOwn(recipe.slots, name) ? recipe.slots[name] : undefined;
  // The discriminant and the style type are correlated on every generated slot.
  return slot?.kind === kind ? slot as SlotResult<Kind> : undefined;
}

export function getNativeStyle<Kind extends SlotKind>(
  recipe: ResolvedNativeRecipe, name: string, kind: Kind,
): StyleProp<NativeStyle[Kind]> {
  return getNativeSlot(recipe, name, kind)?.style;
}
