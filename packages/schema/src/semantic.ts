import { pointer } from './pointer.ts';
import { createTokenEvaluator, indexOverrides, indexTokens, isStyleDeclaration, object, targetLayers, type TokenEntry } from './token-evaluation.ts';
import type { DesignSystemConfig, Diagnostic, Platform, Recipe, Target, TokenOverrides, TokenType } from './types.ts';

const targets: readonly Target[] = ['web', 'ios', 'android'];
type Styles = Record<string, Record<string, unknown>>;
type LocatedStyles = { base: string; styles: Styles; platform?: Platform };

function* recipeStyles(recipe: Recipe, path: string): Generator<LocatedStyles> {
  yield { base: pointer(path, 'base'), styles: recipe.base };
  for (const [dimension, options] of Object.entries(recipe.variants ?? {})) {
    for (const [option, styles] of Object.entries(options)) {
      yield { base: pointer(pointer(pointer(path, 'variants'), dimension), option), styles };
    }
  }
  for (const [state, styles] of Object.entries(recipe.states ?? {})) {
    yield { base: pointer(pointer(path, 'states'), state), styles };
  }
  for (const [index, rule] of (recipe.compoundVariants ?? []).entries()) {
    yield { base: pointer(pointer(pointer(path, 'compoundVariants'), index), 'styles'), styles: rule.styles };
  }
  for (const [index, rule] of (recipe.responsive ?? []).entries()) {
    yield { base: pointer(pointer(pointer(path, 'responsive'), index), 'styles'), styles: rule.styles };
  }
  for (const [platform, styles] of Object.entries(recipe.platformOverrides ?? {})) {
    if (isPlatform(platform)) {
      yield { base: pointer(pointer(path, 'platformOverrides'), platform), styles, platform };
    }
  }
}

function isPlatform(value: string): value is Platform {
  return value === 'web' || value === 'native' || value === 'ios' || value === 'android';
}

function* platformStyles(config: DesignSystemConfig): Generator<LocatedStyles & { component: string }> {
  for (const [platform, overrides] of Object.entries(config.platformOverrides ?? {})) {
    if (!isPlatform(platform)) continue;
    for (const [component, styles] of Object.entries(overrides.components ?? {})) {
      yield { base: pointer(pointer(pointer('/platformOverrides', platform), 'components'), component), styles, platform, component };
    }
  }
}

export function checkRelationships(config: DesignSystemConfig): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const add = (code: string, sourcePath: string, message: string) => diagnostics.push({ code, sourcePath, message });

  for (const [address, mode] of Object.entries({ default: config.themes.default, ...config.themes.system })) {
    const path = address === 'default' ? '/themes/default' : pointer('/themes/system', address);
    if (mode === 'system' || !Object.hasOwn(config.themes.modes, mode)) {
      add('UNKNOWN_THEME', path, `Select a declared theme mode. Received "${mode}".`);
    } else {
      const appearance = config.themes.modes[mode]?.appearance ?? (mode === 'light' || mode === 'dark' ? mode : undefined);
      if (address !== 'default' && appearance !== address) {
        add('INVALID_SYSTEM_THEME', path, `The "${address}" system preference needs a mode with matching appearance.`);
      }
    }
  }
  if (Object.hasOwn(config.themes.modes, 'system')) {
    add('RESERVED_THEME', '/themes/modes/system', 'System is reserved for runtime theme selection.');
  }

  function checkSlots(recipe: Recipe, location: LocatedStyles): void {
    for (const slot of Object.keys(location.styles)) {
      if (!recipe.slots.includes(slot)) add('UNKNOWN_SLOT', pointer(location.base, slot), `Slot "${slot}" is absent from the recipe slots.`);
    }
  }

  for (const [name, recipe] of Object.entries(config.components)) {
    const path = pointer('/components', name);
    const dimensions = Object.keys(recipe.variants ?? {});
    const states = Object.keys(recipe.states ?? {});
    for (const [field, order, keys] of [
      ['variantOrder', recipe.variantOrder ?? [], dimensions],
      ['stateOrder', recipe.stateOrder ?? [], states],
    ] as const) {
      if (order.length !== keys.length || !keys.every((key) => order.some((item) => item === key))) {
        add('INVALID_ORDER', pointer(path, field), 'List every declared key exactly once.');
      }
    }

    function checkVariants(selectionPath: string, selection: Record<string, string>): void {
      for (const [dimension, option] of Object.entries(selection)) {
        const options = recipe.variants && Object.hasOwn(recipe.variants, dimension) && recipe.variants[dimension];
        if (!options || !Object.hasOwn(options, option)) {
          add('UNKNOWN_VARIANT', pointer(selectionPath, dimension), `Unknown variant selection "${dimension}=${option}".`);
        }
      }
    }

    checkVariants(pointer(path, 'defaults'), recipe.defaults ?? {});
    for (const dimension of dimensions) {
      if (!recipe.defaults || !Object.hasOwn(recipe.defaults, dimension)) {
        add('MISSING_VARIANT_DEFAULT', pointer(pointer(path, 'defaults'), dimension), `Provide a default option for "${dimension}".`);
      }
    }
    for (const [index, compound] of (recipe.compoundVariants ?? []).entries()) {
      const when = pointer(pointer(pointer(path, 'compoundVariants'), index), 'when');
      checkVariants(pointer(when, 'variants'), compound.when.variants ?? {});
      for (const state of Object.keys(compound.when.states ?? {})) {
        if (!states.includes(state)) {
          add('UNKNOWN_STATE', pointer(pointer(when, 'states'), state), `State "${state}" is absent from the recipe states.`);
        }
      }
    }
    const seen = new Set<string>();
    for (const [index, rule] of (recipe.responsive ?? []).entries()) {
      const at = pointer(pointer(pointer(path, 'responsive'), index), 'at');
      if (!config.breakpoints || !Object.hasOwn(config.breakpoints, rule.at)) {
        add('UNKNOWN_BREAKPOINT', at, `Declare breakpoint "${rule.at}" in breakpoints.`);
      }
      if (seen.has(rule.at)) add('DUPLICATE_BREAKPOINT_RULE', at, `Combine rules for "${rule.at}".`);
      seen.add(rule.at);
    }
    for (const location of recipeStyles(recipe, path)) checkSlots(recipe, location);
  }

  for (const location of platformStyles(config)) {
    const recipe = Object.hasOwn(config.components, location.component) && config.components[location.component];
    if (recipe) checkSlots(recipe, location);
    else add('UNKNOWN_COMPONENT', location.base, `Declare recipe "${location.component}" before overriding its styles.`);
  }
  return diagnostics;
}

type ValueValidator = (type: TokenType, value: unknown) => boolean;

export function checkReferences(config: DesignSystemConfig, validValue: ValueValidator): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const unique = new Set<string>();
  function emit(code: string, path: string, message: string, mode?: string, platform?: Target): void {
    const key = JSON.stringify([code, path, message, mode, platform]);
    if (unique.has(key) || diagnostics.length >= 100) return;
    unique.add(key);
    diagnostics.push({ code, sourcePath: path, message, ...(mode && { mode }), ...(platform && { platform }) });
  }

  const tokens = indexTokens(config);
  if (tokens.size > 4096 || Object.keys(config.themes.modes).length > 32) {
    return [{ code: 'CONFIG_TOO_COMPLEX', sourcePath: '', message: 'Limit the configuration to 4096 tokens and 32 modes.' }];
  }

  function overrides(entries: TokenOverrides | undefined, base: string): Map<string, TokenEntry> {
    return indexOverrides(tokens, entries, base, emit, validValue);
  }

  const perPlatform = new Map<Platform, Map<string, TokenEntry>>();
  for (const [platform, definition] of Object.entries(config.platformOverrides ?? {})) {
    if (isPlatform(platform)) {
      perPlatform.set(platform, overrides(definition.tokens, pointer(pointer('/platformOverrides', platform), 'tokens')));
    }
  }
  const locations = Object.entries(config.components)
    .flatMap(([name, recipe]) => [...recipeStyles(recipe, pointer('/components', name))])
    .concat([...platformStyles(config)]);

  function validateContext(context: ReadonlyMap<string, TokenEntry>, layers: readonly Platform[], mode?: string, platform?: Target): void {
    const report = (code: string, path: string, message: string) => emit(code, path, message, mode, platform);
    const { resolveToken, evaluate, evaluateStyle } = createTokenEvaluator(context, report);
    for (const [name, entry] of context) resolveToken(name, entry.path);
    for (const [name, value] of Object.entries(config.breakpoints ?? {})) {
      const path = pointer('/breakpoints', name);
      const dimension = evaluate('dimension', value, path);
      if (object(dimension) && (dimension.unit !== 'px' || typeof dimension.value !== 'number' || dimension.value < 0)) {
        report('INVALID_BREAKPOINT', path, 'Breakpoints must resolve to non-negative px dimensions.');
      }
    }

    if (!mode) return;
    for (const location of locations) {
      if (location.platform && !layers.includes(location.platform)) continue;
      for (const [slot, styles] of Object.entries(location.styles)) {
        for (const [property, rule] of Object.entries(styles)) {
          const path = pointer(pointer(location.base, slot), property);
          if (rule === null) continue;
          if (isStyleDeclaration(rule)) {
            evaluateStyle(property, rule.value, pointer(path, 'value'));
            if (Object.hasOwn(rule, 'fallback')) evaluateStyle(property, rule.fallback, pointer(path, 'fallback'));
          } else {
            evaluateStyle(property, rule, path);
          }
        }
      }
    }
  }

  validateContext(tokens, []);
  // Validate each authored layer even when a later override shadows it.
  for (const [platform, entries] of perPlatform) {
    validateContext(new Map([...tokens, ...entries]), [platform]);
  }
  for (const [mode, definition] of Object.entries(config.themes.modes)) {
    const entries = overrides(definition.overrides, pointer(pointer('/themes/modes', mode), 'overrides'));
    const theme = new Map([...tokens, ...entries]);
    validateContext(theme, [], mode);
    for (const target of targets) {
      const layers = targetLayers[target];
      const context = new Map(theme);
      for (const layer of layers) {
        for (const [name, entry] of perPlatform.get(layer) ?? []) context.set(name, entry);
      }
      validateContext(context, layers, mode, target);
    }
  }
  return diagnostics;
}

