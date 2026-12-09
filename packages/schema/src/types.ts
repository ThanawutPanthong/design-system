export type Alias = `{${string}}`;
export type Platform = 'web' | 'native' | 'ios' | 'android';
export type Target = Exclude<Platform, 'native'>;
export type State = 'hover' | 'pressed' | 'focused' | 'focusVisible' | 'disabled' | 'loading'
  | 'selected' | 'checked' | 'unchecked' | 'indeterminate' | 'expanded' | 'collapsed'
  | 'open' | 'closed' | 'error' | 'invalid' | 'readOnly' | 'required' | 'dragging' | 'visited';

type Ref<T> = T | Alias;
type Fields<T> = { [Key in keyof T]: Ref<T[Key]> };
type Deprecated = boolean | string;
export type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };
type Extensions = Record<string, JsonValue>;

type Color = { colorSpace: 'srgb' | 'display-p3'; components: [number, number, number]; alpha?: number; hex?: string };
type Dimension = { value: number; unit: 'px' | 'rem' };
type Duration = { value: number; unit: 'ms' | 's' };
type Weight = number | 'thin' | 'hairline' | 'extra-light' | 'ultra-light' | 'light' | 'normal' | 'regular' | 'book'
  | 'medium' | 'semi-bold' | 'demi-bold' | 'bold' | 'extra-bold' | 'ultra-bold' | 'black' | 'heavy'
  | 'extra-black' | 'ultra-black';
type Stroke = 'solid' | 'dashed' | 'dotted' | 'double' | 'groove' | 'ridge' | 'outset' | 'inset';
type Timing = [number, number, number, number];
type ShadowLayer = Fields<{ color: Color; offsetX: Dimension; offsetY: Dimension; blur: Dimension; spread: Dimension }>
  & { inset?: boolean };

export interface TokenValues {
  color: Color;
  dimension: Dimension;
  duration: Duration;
  number: number;
  cubicBezier: Timing;
  fontFamily: string | string[];
  fontWeight: Weight;
  strokeStyle: Stroke;
  typography: Fields<{ fontFamily: string | string[]; fontSize: Dimension; fontWeight: Weight; letterSpacing: Dimension; lineHeight: number }>;
  border: Fields<{ color: Color; width: Dimension; style: Stroke }>;
  transition: Fields<{ duration: Duration; delay: Duration; timingFunction: Timing }>;
  shadow: ShadowLayer | ShadowLayer[];
  gradient: Fields<{ color: Color; position: number }>[];
}

export type TokenType = keyof TokenValues;
export type Token = {
  [Type in TokenType]: {
    $type: Type;
    $value: Ref<TokenValues[Type]>;
    $description?: string;
    $deprecated?: Deprecated;
    $extensions?: Extensions;
  };
}[TokenType];

export interface TokenGroup { [name: string]: Token | TokenGroup }
export type TokenOverrides = Record<string, { $value: Token['$value'] }>;

type StyleDimensions = 'width' | 'height' | 'minWidth' | 'maxWidth' | 'minHeight' | 'maxHeight'
  | 'padding' | 'paddingInline' | 'paddingBlock' | 'paddingInlineStart' | 'paddingInlineEnd'
  | 'margin' | 'marginInline' | 'marginBlock' | 'gap' | 'borderWidth' | 'borderRadius'
  | 'fontSize' | 'letterSpacing' | 'outlineWidth';

export type UniversalProperties = Record<StyleDimensions, Ref<Dimension>>
  & Record<'backgroundColor' | 'borderColor' | 'color' | 'outlineColor', Ref<Color>>
  & Record<'lineHeight' | 'opacity' | 'aspectRatio' | 'zIndex' | 'flexGrow' | 'flexShrink', Ref<number>>
  & {
    fontFamily: Ref<TokenValues['fontFamily']>;
    fontWeight: Ref<Weight>;
    borderStyle: Ref<Stroke>;
    shadow: Ref<TokenValues['shadow']>;
    gradient: Ref<TokenValues['gradient']>;
    transition: Ref<TokenValues['transition']>;
    animationDuration: Ref<Duration>;
    typography: Ref<TokenValues['typography']>;
    display: 'flex' | 'none';
    flexDirection: 'row' | 'column' | 'row-reverse' | 'column-reverse';
    alignItems: 'stretch' | 'center' | 'start' | 'end' | 'baseline';
    justifyContent: 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
    textAlign: 'start' | 'end' | 'center' | 'justify';
    textDecoration: 'none' | 'underline';
    overflow: 'visible' | 'hidden';
  };

type StyleProperties<Properties> = {
  [Property in keyof Properties]?: Properties[Property] | null
    | { value: Properties[Property]; required?: boolean; fallback?: Properties[Property] };
};

export type SlotStyles<Properties = UniversalProperties> = Record<string, StyleProperties<Properties>>;
type PlatformProperties = {
  web: UniversalProperties & { cursor: 'auto' | 'default' | 'pointer' | 'text' | 'not-allowed'; gridTemplateColumns: Ref<Dimension>[] };
  native: UniversalProperties & { elevation: Ref<number> };
  ios: UniversalProperties;
  android: UniversalProperties & { elevation: Ref<number> };
};
type RecipePlatformOverrides = { [Key in Platform]?: SlotStyles<PlatformProperties[Key]> };
type PlatformOverrides = {
  [Key in Platform]?: { tokens?: TokenOverrides; components?: Record<string, SlotStyles<PlatformProperties[Key]>> };
};

export interface Recipe {
  description?: string;
  deprecated?: Deprecated;
  slots: string[];
  base: SlotStyles;
  defaults?: Record<string, string>;
  variantOrder?: string[];
  variants?: Record<string, Record<string, SlotStyles>>;
  stateOrder?: State[];
  states?: Partial<Record<State, SlotStyles>>;
  compoundVariants?: {
    when: { variants?: Record<string, string>; states?: Partial<Record<State, boolean>> };
    styles: SlotStyles;
  }[];
  responsive?: { at: string; styles: SlotStyles }[];
  platformOverrides?: RecipePlatformOverrides;
}

export interface DesignSystemConfig {
  $schema?: './design-system.schema.json';
  schemaVersion: '1.0.0';
  metadata: { name: string; version: string; description?: string };
  tokens: Record<'primitive' | 'semantic' | 'component', TokenGroup>;
  themes: {
    default: string;
    system: { light: string; dark: string };
    modes: Record<string, { overrides: TokenOverrides; brand?: string; density?: string; appearance?: 'light' | 'dark' }>;
  };
  breakpoints?: Record<string, Alias>;
  components: Record<string, Recipe>;
  platformOverrides?: PlatformOverrides;
  extensions?: Extensions;
}

export interface Diagnostic {
  code: string;
  sourcePath: string;
  message: string;
  mode?: string;
  platform?: Target;
}

export type ValidationResult =
  | { ok: true; config: DesignSystemConfig; diagnostics: [] }
  | { ok: false; diagnostics: [Diagnostic, ...Diagnostic[]] };
