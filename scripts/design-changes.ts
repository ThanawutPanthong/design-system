// Lists what changed between two Universal JSON configurations, in a fixed order, and writes it in plain words.
// The Figma pull request body and the Design Catalog's change page both use it, the catalog from its Node build script.

import type { DesignSystemConfig, JsonValue, Recipe, SlotStyles, Token, TokenGroup } from '../packages/schema/src/types.ts';

export type ChangeKind = 'added' | 'removed' | 'changed';
export type RecipeLayer = 'base' | 'variant' | 'state' | 'compound' | 'responsive' | 'platform';

export type DesignChange =
  | { area: 'token'; kind: ChangeKind; token: string; mode?: string; before?: JsonValue; after?: JsonValue }
  | {
    area: 'recipe'; kind: ChangeKind; component: string; layer: RecipeLayer; when: string[]; slot: string; property: string;
    before?: JsonValue; after?: JsonValue;
  }
  | { area: 'other'; kind: ChangeKind; path: string; before?: JsonValue; after?: JsonValue };

export interface DesignChanges {
  firstRelease: boolean;
  changes: DesignChange[];
}

type Values = Map<string, JsonValue>;
type Difference = { kind: ChangeKind; before?: JsonValue; after?: JsonValue };

export function listDesignChanges(previous: DesignSystemConfig | undefined, next: DesignSystemConfig): DesignChanges {
  if (!previous) return { firstRelease: true, changes: [] };
  return { firstRelease: false, changes: [...tokenChanges(previous, next), ...recipeChanges(previous, next), ...otherChanges(previous, next)] };
}

// Object keys are compared in sorted order, so two values that differ only in key order are the same.
function canonical(value: JsonValue | undefined): string {
  if (value === undefined) return '';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  const record = value as { readonly [key: string]: JsonValue };
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`).join(',')}}`;
}

function difference(before: JsonValue | undefined, after: JsonValue | undefined): Difference | undefined {
  if (before === undefined && after === undefined) return undefined;
  if (before === undefined) return { kind: 'added', after };
  if (after === undefined) return { kind: 'removed', before };
  return canonical(before) === canonical(after) ? undefined : { kind: 'changed', before, after };
}

const sameDifference = (a: Difference, b: Difference): boolean =>
  a.kind === b.kind && canonical(a.before) === canonical(b.before) && canonical(a.after) === canonical(b.after);
const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const byKey = ([a]: [string, unknown], [b]: [string, unknown]): number => compareText(a, b);
const union = (a: Iterable<string>, b: Iterable<string>): string[] => [...new Set([...a, ...b])].sort();
const isToken = (node: Token | TokenGroup): node is Token => Object.hasOwn(node, '$value');

function allTokens(config: DesignSystemConfig): Map<string, Token> {
  const tokens = new Map<string, Token>();
  const walk = (group: TokenGroup, path: string): void => {
    for (const [name, node] of Object.entries(group)) {
      if (isToken(node)) tokens.set(`${path}.${name}`, node);
      else walk(node, `${path}.${name}`);
    }
  };
  for (const [layer, group] of Object.entries(config.tokens)) walk(group, layer);
  return tokens;
}

// The Token values a Theme mode sees: the base values with that mode's overrides applied.
function modeValues(config: DesignSystemConfig, tokens: Map<string, Token>, mode: string | undefined): Values {
  const values: Values = new Map([...tokens].map(([path, token]) => [path, token.$value as JsonValue]));
  const overrides = mode === undefined ? {} : config.themes.modes[mode]?.overrides ?? {};
  for (const [path, { $value }] of Object.entries(overrides)) values.set(path, $value as JsonValue);
  return values;
}

const sharedModes = (previous: DesignSystemConfig, next: DesignSystemConfig): string[] =>
  Object.keys(next.themes.modes).filter((mode) => Object.hasOwn(previous.themes.modes, mode)).sort();

// A Token that changed the same way in every Theme mode is listed once, without a mode. Without a shared Theme mode,
// for example after a rename, the base values are compared.
function tokenChanges(previous: DesignSystemConfig, next: DesignSystemConfig): DesignChange[] {
  const beforeTokens = allTokens(previous);
  const afterTokens = allTokens(next);
  const modes = sharedModes(previous, next);
  const views = (modes.length > 0 ? modes : [undefined]).map((mode) => ({
    mode,
    before: modeValues(previous, beforeTokens, mode),
    after: modeValues(next, afterTokens, mode),
  }));
  const changes: DesignChange[] = [];
  for (const token of union(beforeTokens.keys(), afterTokens.keys())) {
    const found = views.flatMap(({ mode, before, after }) => {
      const change = difference(before.get(token), after.get(token));
      return change ? [{ mode, change }] : [];
    });
    const first = found[0];
    if (!first) continue;
    if (found.length === views.length && found.every(({ change }) => sameDifference(change, first.change))) {
      changes.push({ area: 'token', token, ...first.change });
    } else {
      for (const { mode, change } of found) changes.push({ area: 'token', token, ...(mode === undefined ? {} : { mode }), ...change });
    }
  }
  return changes;
}

type Rule = { layer: RecipeLayer; when: string[]; slot: string; property: string; value: JsonValue };
const LAYERS: RecipeLayer[] = ['base', 'variant', 'state', 'compound', 'responsive', 'platform'];

// One rule per styled property, keyed by its layer and conditions. Conditions inside a compound variant are sorted,
// so reordering a `when` is not a change; compound variants with the same conditions are told apart by their order.
function recipeRules(recipe: Recipe): Map<string, Rule> {
  const rules = new Map<string, Rule>();
  const add = (layer: RecipeLayer, when: string[], styles: SlotStyles | undefined, occurrence = 0): void => {
    for (const [slot, properties] of Object.entries(styles ?? {})) {
      for (const [property, value] of Object.entries(properties)) {
        rules.set(JSON.stringify([layer, when, occurrence, slot, property]), { layer, when, slot, property, value: value as JsonValue });
      }
    }
  };
  add('base', [], recipe.base);
  for (const [dimension, options] of Object.entries(recipe.variants ?? {})) {
    for (const [option, styles] of Object.entries(options)) add('variant', [`${dimension}=${option}`], styles);
  }
  for (const [state, styles] of Object.entries(recipe.states ?? {})) add('state', [state], styles);
  const seen = new Map<string, number>();
  for (const { when, styles } of recipe.compoundVariants ?? []) {
    const variants = Object.entries(when.variants ?? {}).sort(byKey).map(([dimension, option]) => `${dimension}=${option}`);
    const states = Object.entries(when.states ?? {}).sort(byKey).map(([state, on]) => (on ? state : `not ${state}`));
    const conditions = [...variants, ...states];
    const occurrence = seen.get(conditions.join('\n')) ?? 0;
    seen.set(conditions.join('\n'), occurrence + 1);
    add('compound', conditions, styles, occurrence);
  }
  for (const { at, styles } of recipe.responsive ?? []) add('responsive', [at], styles);
  for (const [platform, styles] of Object.entries(recipe.platformOverrides ?? {})) add('platform', [platform], styles as SlotStyles);
  return rules;
}

function recipeChanges(previous: DesignSystemConfig, next: DesignSystemConfig): DesignChange[] {
  const changes: DesignChange[] = [];
  for (const component of union(Object.keys(previous.components), Object.keys(next.components))) {
    const beforeRecipe = previous.components[component];
    const afterRecipe = next.components[component];
    const before = beforeRecipe ? recipeRules(beforeRecipe) : new Map<string, Rule>();
    const after = afterRecipe ? recipeRules(afterRecipe) : new Map<string, Rule>();
    const found: { order: string; change: DesignChange }[] = [];
    for (const key of union(before.keys(), after.keys())) {
      const rule = after.get(key) ?? before.get(key);
      const change = difference(before.get(key)?.value, after.get(key)?.value);
      if (!rule || !change) continue;
      const { layer, when, slot, property } = rule;
      const order = [String(LAYERS.indexOf(layer)), when.join('\n'), slot, property, key].join('\u0000');
      found.push({ order, change: { area: 'recipe', component, layer, when, slot, property, ...change } });
    }
    changes.push(...found.sort((a, b) => compareText(a.order, b.order)).map(({ change }) => change));
  }
  return changes;
}

const RECIPE_STYLES = ['base', 'variants', 'states', 'compoundVariants', 'responsive', 'platformOverrides'];
const without = (value: object, keys: string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);

// What the Token and recipe lists do not cover: Token metadata, theme settings, the overrides of a Theme mode that
// only one side has, breakpoints, platform Token overrides, and recipe slots, defaults and orders. A `{ $value }`
// override, an array or an empty object is one value.
function otherValues(config: DesignSystemConfig, shared: { tokens: Set<string>; modes: Set<string> }): Values {
  const tokens = [...allTokens(config)].filter(([path]) => shared.tokens.has(path)).map(([path, token]) => [path, without(token, ['$value'])]);
  const view = {
    ...without(config, ['tokens', 'themes', 'components']),
    tokens: Object.fromEntries(tokens),
    themes: {
      ...config.themes,
      modes: Object.fromEntries(Object.entries(config.themes.modes).map(([name, mode]) => [name, shared.modes.has(name) ? without(mode, ['overrides']) : mode])),
    },
    components: Object.fromEntries(Object.entries(config.components).map(([name, recipe]) => [name, without(recipe, RECIPE_STYLES)])),
  };
  const values: Values = new Map();
  const walk = (value: unknown, path: string): void => {
    if (isRecord(value) && Object.hasOwn(value, '$value')) values.set(path, value.$value as JsonValue);
    else if (isRecord(value) && Object.keys(value).length > 0) {
      for (const [key, field] of Object.entries(value)) walk(field, path ? `${path}.${key}` : key);
    } else values.set(path, value as JsonValue);
  };
  walk(view, '');
  return values;
}

function otherChanges(previous: DesignSystemConfig, next: DesignSystemConfig): DesignChange[] {
  const beforeTokens = allTokens(previous);
  const shared = {
    tokens: new Set([...allTokens(next).keys()].filter((path) => beforeTokens.has(path))),
    modes: new Set(sharedModes(previous, next)),
  };
  const before = otherValues(previous, shared);
  const after = otherValues(next, shared);
  return union(before.keys(), after.keys()).flatMap((path) => {
    const change = difference(before.get(path), after.get(path));
    return change ? [{ area: 'other' as const, path, ...change }] : [];
  });
}

const hex = (channel: number): string => Math.round(Math.min(1, Math.max(0, channel)) * 255).toString(16).padStart(2, '0');

function formatValue(value: JsonValue | undefined): string {
  if (value === undefined) return '';
  if (value === null) return 'unset';
  if (typeof value !== 'object') return String(value);
  if (Array.isArray(value)) return value.map(formatValue).join(', ');
  const record = value as { readonly [key: string]: JsonValue };
  const { colorSpace, components, alpha, unit } = record;
  if (colorSpace === 'srgb' && Array.isArray(components)) {
    const channels = [...components, ...(typeof alpha === 'number' && alpha < 1 ? [alpha] : [])];
    return `#${channels.map((channel) => hex(Number(channel))).join('')}`;
  }
  if (typeof colorSpace === 'string' && Array.isArray(components)) {
    return `color(${colorSpace} ${components.join(' ')}${typeof alpha === 'number' ? ` / ${alpha}` : ''})`;
  }
  if (typeof unit === 'string' && typeof record.value === 'number') return `${record.value}${unit}`;
  // A styled property with a fallback or a required flag.
  if (record.value !== undefined) {
    const fallback = record.fallback === undefined ? '' : ` (fallback ${formatValue(record.fallback)})`;
    const required = record.required === undefined ? '' : record.required ? ' (required)' : ' (optional)';
    return `${formatValue(record.value)}${fallback}${required}`;
  }
  return `{${Object.entries(record).map(([key, field]) => `${key}: ${formatValue(field)}`).join('; ')}}`;
}

// Values come from Figma, so they stay in code spans: Markdown, HTML and @mentions in them do not render.
export const code = (text: string): string => (text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``);

// A line of text in parts. A code part is a name or value from Figma: Markdown puts it in a code span (see code)
// and the Design Catalog puts it in a <code> element.
type TextPart = string | { code: string };
interface ChangeSection { title: string; lines: TextPart[][] }
// The Figma pull request body and the Design Catalog both write this report, so they say the same thing.
export type DesignChangeReport = { message: string } | { sections: ChangeSection[] };

// Neighbouring plain parts are joined, so a line is plain text and code parts taking turns.
function textLine(...parts: (TextPart | TextPart[])[]): TextPart[] {
  const line: TextPart[] = [];
  for (const part of parts.flat()) {
    const last = line.at(-1);
    if (typeof part === 'string' && typeof last === 'string') line[line.length - 1] = last + part;
    else if (part !== '') line.push(part);
  }
  return line;
}

function describeChange(name: TextPart[], { kind, before, after }: Difference): TextPart[] {
  if (kind === 'added') return textLine(name, ' added: ', { code: formatValue(after) });
  if (kind === 'removed') return textLine(name, ' removed (was ', { code: formatValue(before) }, ')');
  // Rounding, such as a color to 8-bit hex, can hide a real difference.
  const [from, to] = formatValue(before) === formatValue(after) ? [canonical(before), canonical(after)] : [formatValue(before), formatValue(after)];
  return textLine(name, ': ', { code: from }, ' → ', { code: to });
}

function changeName(change: DesignChange): TextPart[] {
  if (change.area === 'token') return textLine({ code: change.token }, change.mode ? ` (${change.mode})` : '');
  if (change.area === 'other') return textLine({ code: change.path });
  const conditions: Record<RecipeLayer, string> = {
    base: '',
    variant: change.when.join(''),
    state: change.when.join(''),
    compound: `when ${change.when.join(' + ')}`,
    responsive: `from ${change.when.join('')}`,
    platform: `on ${change.when.join('')}`,
  };
  return textLine({ code: change.component }, ` ${[conditions[change.layer], change.slot, change.property].filter(Boolean).join(' · ')}`);
}

export function describeDesignChanges({ firstRelease, changes }: DesignChanges): DesignChangeReport {
  if (firstRelease) return { message: 'First Release: there is no earlier configuration to compare.' };
  if (changes.length === 0) return { message: 'No Token or Component recipe changes.' };
  const sections: Record<DesignChange['area'], ChangeSection> = {
    token: { title: 'Tokens', lines: [] },
    recipe: { title: 'Component recipes', lines: [] },
    other: { title: 'Other', lines: [] },
  };
  for (const change of changes) sections[change.area].lines.push(describeChange(changeName(change), change));
  return { sections: Object.values(sections).filter(({ lines }) => lines.length > 0) };
}

const markdown = (line: TextPart[]): string => line.map((part) => (typeof part === 'string' ? part : code(part.code))).join('');

export function formatDesignChanges(changes: DesignChanges): string {
  const report = describeDesignChanges(changes);
  if ('message' in report) return `${report.message}\n`;
  return report.sections.map(({ title, lines }) => `### ${title}\n\n${lines.map((line) => `- ${markdown(line)}`).join('\n')}\n`).join('\n');
}
