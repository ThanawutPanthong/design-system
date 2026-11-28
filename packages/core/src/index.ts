import { parseDesignSystem, validateDesignSystem } from '@design-system/schema';
import type {
  Alias, DesignSystemConfig, Diagnostic, JsonValue, Platform, SlotStyles, State, Target, TokenType, TokenValues, ValidationResult,
} from '@design-system/schema';
import {
  createTokenEvaluator, indexOverrides, indexTokens, isStyleDeclaration, object, pointer, targetLayers,
} from '@design-system/schema/token-evaluation';

export { validateDesignSystem };

export interface ResolutionContext {
  mode?: string;
  platform?: Target;
  systemAppearance?: 'light' | 'dark';
}

export type ComponentState = Partial<Record<State, boolean>>;

export interface ComponentOptions extends ResolutionContext {
  variants?: Readonly<Record<string, string>>;
  states?: Readonly<ComponentState>;
  width?: number;
}

type Resolved<T> = T extends Alias ? never : T extends object ? { readonly [K in keyof T]: Resolved<T[K]> } : T;

export type ResolvedToken = {
  [Type in TokenType]: {
    readonly type: Type;
    readonly value: Resolved<TokenValues[Type]>;
    readonly sourcePath: string;
    readonly dependencies: readonly string[];
  };
}[TokenType];

export type TokenDictionary = Readonly<Partial<Record<string, ResolvedToken>>>;

export interface ResolvedTheme {
  readonly name: string;
  readonly platform?: Target;
  readonly appearance?: 'light' | 'dark';
  readonly brand?: string;
  readonly density?: string;
  readonly tokens: TokenDictionary;
  readonly breakpoints: Readonly<Partial<Record<string, number>>>;
}

export interface ResolvedStyleDeclaration {
  readonly value: JsonValue;
  readonly required: boolean;
  readonly fallback?: JsonValue;
  readonly sourcePath: string;
}

export interface ResolvedComponent {
  readonly name: string;
  readonly mode: string;
  readonly platform?: Target;
  readonly variants: Readonly<Partial<Record<string, string>>>;
  readonly states: Readonly<ComponentState>;
  readonly slots: Readonly<Partial<Record<string, Readonly<Partial<Record<string, ResolvedStyleDeclaration>>>>>>;
}

export interface RuleCondition {
  readonly variants?: Readonly<Record<string, string>>;
  readonly states?: Readonly<ComponentState>;
  readonly minWidth?: number;
}

export type RuleKind = 'base' | 'variant' | 'compound' | 'state' | 'responsive' | 'override';

export interface PreparedRecipeLayer {
  readonly kind: RuleKind;
  readonly when: RuleCondition;
  readonly sourcePath: string;
  readonly styles: Readonly<Partial<Record<string, Readonly<Partial<Record<string, ResolvedStyleDeclaration | null>>>>>>;
}

export interface PreparedComponent {
  readonly name: string;
  readonly slots: readonly string[];
  readonly defaults: Readonly<Record<string, string>>;
  readonly states: readonly State[];
  readonly layers: readonly PreparedRecipeLayer[];
}


export interface DesignSystemEngine {
  readonly configuration: Readonly<DesignSystemConfig>;
  prepareComponent(name: string, context?: ResolutionContext): PreparedComponent;
  resolveToken(path: string, context?: ResolutionContext): ResolvedToken;
  resolveTokens(context?: ResolutionContext): TokenDictionary;
  resolveTheme(context?: ResolutionContext): ResolvedTheme;
  resolveComponent(name: string, options?: ComponentOptions): ResolvedComponent;
  getDiagnostics(): readonly Diagnostic[];
}

export type EngineResult =
  | { ok: true; engine: DesignSystemEngine; diagnostics: readonly Diagnostic[] }
  | { ok: false; diagnostics: readonly Diagnostic[] };

export class ResolutionError extends Error {
  readonly diagnostic: Diagnostic;

  constructor(diagnostic: Diagnostic) {
    super(diagnostic.message);
    this.name = 'ResolutionError';
    this.diagnostic = Object.freeze(diagnostic);
  }
}

export function getInteractionEligibility(
  states: Readonly<Pick<ComponentState, 'disabled' | 'loading' | 'readOnly'>>,
  policy: Readonly<{ blockActivationWhileLoading?: boolean }> = {},
) {
  return {
    canActivate: !states.disabled && !(states.loading && policy.blockActivationWhileLoading),
    canEdit: !states.disabled && !states.readOnly,
  };
}

function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) freeze(nested);
    Object.freeze(value);
  }
  return value;
}

function sortedValues<T>(entries: Iterable<readonly [string, T]>): Readonly<Partial<Record<string, T>>> {
  const result: Record<string, T> = Object.create(null);
  for (const [key, value] of orderEntries(entries)) result[key] = value;
  return Object.freeze(result);
}

function orderEntries<T>(entries: Iterable<readonly [string, T]>): (readonly [string, T])[] {
  return [...entries].sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0);
}

function copyJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(copyJson);
  if (object(value)) {
    return Object.fromEntries(orderEntries(Object.entries(value)).map(([key, entry]) => [key, copyJson(entry)]));
  }
  return value;
}

function fail(code: string, sourcePath: string, message: string): never {
  throw new ResolutionError({ code, sourcePath, message });
}

type LocatedRule = { value: unknown; path: string };
type RecipeLayer = { kind: RuleKind; when: RuleCondition; styles: SlotStyles; sourcePath: string };

export function createDesignSystemEngine(input: unknown): EngineResult {
  return createEngine(validateDesignSystem(input));
}

export function createDesignSystemEngineFromJson(text: string): EngineResult {
  return createEngine(parseDesignSystem(text));
}

function createEngine(validation: ValidationResult): EngineResult {
  const diagnostics = freeze(validation.diagnostics);
  if (!validation.ok) return { ok: false, diagnostics };
  // The validator accepts plain JSON. Copying its arrays and objects preserves all validated values.
  const config = freeze(copyJson(validation.config) as DesignSystemConfig);
  const tokens = indexTokens(config);
  const platforms: readonly Platform[] = ['web', 'native', 'ios', 'android'];
  const indexedPlatforms = new Map(platforms.map((platform) => [
    platform,
    indexOverrides(tokens, config.platformOverrides?.[platform]?.tokens, pointer(pointer('/platformOverrides', platform), 'tokens'), fail),
  ]));
  const indexedModes = new Map(Object.entries(config.themes.modes).map(([name, mode]) => [
    name,
    indexOverrides(tokens, mode.overrides, pointer(pointer('/themes/modes', name), 'overrides'), fail),
  ]));
  const contexts = new Map<string, ReturnType<typeof buildContext>>();

  function buildContext(name: string, platform?: Target) {
    const layers = platform ? targetLayers[platform] : [];
    const entries = new Map(tokens);
    for (const layer of [indexedModes.get(name), ...layers.map((target) => indexedPlatforms.get(target))]) {
      for (const [path, entry] of layer ?? []) entries.set(path, entry);
    }
    const report = (code: string, path: string, message: string): never => {
      throw new ResolutionError({ code, sourcePath: path, message, mode: name, ...(platform && { platform }) });
    };
    const evaluator = createTokenEvaluator(entries, report);
    const resolved = new Map<string, ResolvedToken>();
    let dictionary: TokenDictionary | undefined;
    let theme: ResolvedTheme | undefined;
    const dimensions = new Map<string, number>();

    function resolveToken(path: string): ResolvedToken {
      const cached = resolved.get(path);
      if (cached) return cached;
      const source = entries.get(path);
      if (!source) return report('TOKEN_REFERENCE_NOT_FOUND', '/tokens', `Unknown token "${path}".`);
      const result = evaluator.resolveToken(path, source.path);
      if (result?.value === undefined) return report('TOKEN_RESOLUTION_FAILED', source.path, `Cannot resolve token "${path}".`);
      // Source and composite field types were checked against the schema before indexing.
      const token = freeze({ type: source.type, value: result.value, sourcePath: source.path, dependencies: result.dependencies } as ResolvedToken);
      resolved.set(path, token);
      return token;
    }

    function resolveTokens(): TokenDictionary {
      dictionary ??= sortedValues([...entries.keys()].map((path) => [path, resolveToken(path)]));
      return dictionary;
    }

    function breakpoint(key: string): number {
      const cached = dimensions.get(key);
      if (cached !== undefined) return cached;
      const path = pointer('/breakpoints', key);
      const value = config.breakpoints && Object.hasOwn(config.breakpoints, key)
        ? evaluator.evaluate('dimension', config.breakpoints[key], path) : undefined;
      if (!object(value) || typeof value.value !== 'number') {
        return report('INVALID_BREAKPOINT', path, `Cannot resolve breakpoint "${key}".`);
      }
      dimensions.set(key, value.value);
      return value.value;
    }

    function resolveTheme(): ResolvedTheme {
      if (theme) return theme;
      const definition = config.themes.modes[name];
      const appearance = definition?.appearance ?? (name === 'light' || name === 'dark' ? name : undefined);
      theme = freeze({
        name,
        ...(platform && { platform }),
        ...(appearance && { appearance }),
        ...(definition?.brand && { brand: definition.brand }),
        ...(definition?.density && { density: definition.density }),
        tokens: resolveTokens(),
        breakpoints: sortedValues(Object.keys(config.breakpoints ?? {}).map((key) => [key, breakpoint(key)])),
      });
      return theme;
    }

    function resolveStyle(property: string, rule: LocatedRule): ResolvedStyleDeclaration {
      const { value, path } = rule;
      const wrapper = isStyleDeclaration(value) ? value : undefined;
      function read(raw: unknown, sourcePath: string): JsonValue {
        const result = evaluator.evaluateStyle(property, raw, sourcePath);
        if (result === undefined) return report('STYLE_RESOLUTION_FAILED', sourcePath, `Cannot resolve "${property}".`);
        // Only validated JSON values are passed to this evaluator. Aliases replace them with validated JSON.
        return result as JsonValue;
      }
      return freeze({
        value: wrapper ? read(wrapper.value, pointer(path, 'value')) : read(value, path),
        required: wrapper?.required === true,
        ...(wrapper && Object.hasOwn(wrapper, 'fallback') && { fallback: read(wrapper.fallback, pointer(path, 'fallback')) }),
        sourcePath: path,
      });
    }
    return { name, platform, layers, resolveToken, resolveTokens, resolveTheme, breakpoint, resolveStyle };
  }

  function context(options: ResolutionContext) {
    const { platform, systemAppearance } = options;
    if (platform !== undefined && !Object.hasOwn(targetLayers, platform)) {
      fail('UNKNOWN_PLATFORM', '/platform', `Unknown target "${platform}".`);
    }
    if (systemAppearance !== undefined && systemAppearance !== 'light' && systemAppearance !== 'dark') {
      fail('INVALID_SYSTEM_APPEARANCE', '/systemAppearance', 'Expected light or dark.');
    }
    let name = options.mode ?? config.themes.default;
    if (name === 'system') name = systemAppearance ? config.themes.system[systemAppearance] : config.themes.default;
    if (!indexedModes.has(name)) fail('UNKNOWN_THEME', '/mode', `Unknown theme "${name}".`);
    const key = JSON.stringify([name, platform]);
    let resolved = contexts.get(key);
    if (!resolved) {
      resolved = buildContext(name, platform);
      contexts.set(key, resolved);
    }
    return resolved;
  }

  function recipeDefinition(name: string) {
    const recipe = Object.hasOwn(config.components, name) ? config.components[name] : undefined;
    const path = pointer('/components', name);
    if (!recipe) return fail('UNKNOWN_COMPONENT', path, `Unknown recipe "${name}".`);
    return { recipe, path };
  }

  function* recipeLayers(name: string, target: ReturnType<typeof buildContext>): Generator<RecipeLayer> {
    const { recipe, path } = recipeDefinition(name);
    function* compounds(withStates: boolean): Generator<RecipeLayer> {
      for (const [index, rule] of (recipe.compoundVariants ?? []).entries()) {
        if (Boolean(rule.when.states) === withStates) {
          yield { kind: 'compound', when: rule.when, styles: rule.styles, sourcePath: pointer(pointer(pointer(path, 'compoundVariants'), index), 'styles') };
        }
      }
    }

    yield { kind: 'base', when: {}, styles: recipe.base, sourcePath: pointer(path, 'base') };
    for (const dimension of recipe.variantOrder ?? []) {
      const optionPath = pointer(pointer(path, 'variants'), dimension);
      for (const [option, styles] of Object.entries(recipe.variants?.[dimension] ?? {})) {
        yield { kind: 'variant', when: { variants: { [dimension]: option } }, styles, sourcePath: pointer(optionPath, option) };
      }
    }
    yield* compounds(false);
    for (const state of recipe.stateOrder ?? []) {
      const styles = recipe.states?.[state];
      if (styles) yield { kind: 'state', when: { states: { [state]: true } }, styles, sourcePath: pointer(pointer(path, 'states'), state) };
    }
    yield* compounds(true);
    for (const [index, rule] of (recipe.responsive ?? []).entries()) {
      yield {
        kind: 'responsive', when: { minWidth: target.breakpoint(rule.at) },
        styles: rule.styles,
        sourcePath: pointer(pointer(pointer(path, 'responsive'), index), 'styles'),
      };
    }
    for (const layer of target.layers) {
      const local = recipe.platformOverrides?.[layer];
      if (local) yield { kind: 'override', when: {}, styles: local, sourcePath: pointer(pointer(path, 'platformOverrides'), layer) };
      const root = config.platformOverrides?.[layer]?.components;
      const styles = root && Object.hasOwn(root, name) ? root[name] : undefined;
      if (styles) yield {
        kind: 'override', when: {}, styles, sourcePath: pointer(pointer(pointer('/platformOverrides', layer), 'components'), name),
      };
    }
  }

  function prepareComponent(name: string, options: ResolutionContext = {}): PreparedComponent {
    const { recipe } = recipeDefinition(name);
    const target = context(options);
    const layers = [...recipeLayers(name, target)].map(({ kind, when, styles, sourcePath }) => ({
      kind,
      when,
      sourcePath,
      styles: sortedValues(Object.entries(styles).map(([slot, properties]) => [
        slot,
        sortedValues(Object.entries(properties).map(([property, value]) => [
          property, value === null ? null : target.resolveStyle(property, { value, path: pointer(pointer(sourcePath, slot), property) }),
        ])),
      ])),
    }));
    return freeze({ name, slots: recipe.slots, defaults: recipe.defaults ?? {}, states: recipe.stateOrder ?? [], layers });
  }

  function resolveComponent(name: string, options: ComponentOptions = {}): ResolvedComponent {
    const { recipe } = recipeDefinition(name);
    const target = context(options);
    const selections = new Map(Object.entries(recipe.defaults ?? {}));
    const flags = new Map<string, boolean>();
    const width = options.width;

    if (width !== undefined && (!Number.isFinite(width) || width < 0)) {
      return fail('INVALID_VIEWPORT', '/width', 'Width must be a finite, non-negative number.');
    }
    if (options.variants !== undefined && !object(options.variants)) {
      return fail('INVALID_VARIANTS', '/variants', 'Expected a map of variant selections.');
    }
    if (options.states !== undefined && !object(options.states)) {
      return fail('INVALID_STATES', '/states', 'Expected a map of boolean state flags.');
    }
    for (const [dimension, option] of Object.entries(options.variants ?? {})) {
      const choices = recipe.variants && Object.hasOwn(recipe.variants, dimension) ? recipe.variants[dimension] : undefined;
      if (!choices || typeof option !== 'string' || !Object.hasOwn(choices, option)) {
        return fail('UNKNOWN_VARIANT', pointer('/variants', dimension), `Unknown variant selection "${dimension}=${option}".`);
      }
      selections.set(dimension, option);
    }
    for (const [state, active] of Object.entries(options.states ?? {})) {
      const sourcePath = pointer('/states', state);
      if (!recipe.states || !Object.hasOwn(recipe.states, state)) return fail('UNKNOWN_STATE', sourcePath, `Unknown state "${state}".`);
      if (typeof active !== 'boolean') return fail('INVALID_STATE', sourcePath, 'State flags must be boolean.');
      flags.set(state, active);
    }

    const slots = new Map(recipe.slots.map((slot) => [slot, new Map<string, LocatedRule>()]));
    function apply(styles: SlotStyles | undefined, layer: string): void {
      for (const [slot, properties] of Object.entries(styles ?? {})) {
        const merged = slots.get(slot);
        if (!merged) continue;
        for (const [property, value] of Object.entries(properties)) {
          if (value === null) merged.delete(property);
          else merged.set(property, { value, path: pointer(pointer(layer, slot), property) });
        }
      }
    }

    for (const { when, styles, sourcePath } of recipeLayers(name, target)) {
      if (when.minWidth !== undefined && (width === undefined || width < when.minWidth)) continue;
      const variantsMatch = Object.entries(when.variants ?? {}).every(([dimension, option]) => selections.get(dimension) === option);
      const statesMatch = Object.entries(when.states ?? {}).every(([state, value]) => (flags.get(state) ?? false) === value);
      if (variantsMatch && statesMatch) apply(styles, sourcePath);
    }
    const resolvedSlots = sortedValues([...slots].map(([slot, styles]) => [
      slot,
      sortedValues([...styles].map(([property, rule]) => [property, target.resolveStyle(property, rule)])),
    ]));
    return freeze({
      name,
      mode: target.name,
      ...(target.platform && { platform: target.platform }),
      variants: sortedValues(selections),
      states: sortedValues(flags),
      slots: resolvedSlots,
    });
  }

  const engine: DesignSystemEngine = Object.freeze({
    configuration: config,
    prepareComponent,
    resolveToken: (path: string, options: ResolutionContext = {}) => context(options).resolveToken(path),
    resolveTokens: (options: ResolutionContext = {}) => context(options).resolveTokens(),
    resolveTheme: (options: ResolutionContext = {}) => context(options).resolveTheme(),
    resolveComponent,
    getDiagnostics: () => diagnostics,
  });
  return { ok: true, engine, diagnostics };
}
