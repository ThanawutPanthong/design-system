// Compare the Figma component snapshot with the recipes the Universal Core resolves (ADR 0014).
// Figma shows states by stacking see-through fills, so fills are blended before they are compared.

import type { DesignSystemEngine, ResolvedStyleDeclaration, TokenDictionary } from '../packages/core/src/index.ts';

export interface FigmaPaint { readonly token?: string; readonly color?: string; readonly type?: string }
export interface FigmaEffect {
  readonly type: string; readonly color: string; readonly x: number; readonly y: number; readonly blur: number; readonly spread: number;
}
export interface FigmaLabel {
  readonly fontSize: number; readonly fontWeight: number; readonly lineHeight: number; readonly letterSpacing: number;
  readonly textDecoration: string; readonly fills: readonly FigmaPaint[];
}
export interface FigmaVariant {
  readonly props: Readonly<Record<string, string>>;
  readonly height: number;
  readonly minHeight?: number;
  readonly radius: number | readonly number[];
  readonly padding: readonly [number, number, number, number];
  readonly gap: number;
  readonly opacity: number;
  readonly fills: readonly FigmaPaint[];
  readonly strokes: readonly FigmaPaint[];
  readonly strokeWeight?: number;
  readonly strokeAlign?: string;
  readonly effects: readonly FigmaEffect[];
  readonly label?: FigmaLabel;
  readonly icon?: { readonly fills: readonly FigmaPaint[] };
}
export type Snapshot = Readonly<Record<string, { readonly id: string; readonly variants: readonly FigmaVariant[] }>>;

type Selection = { readonly variants?: Readonly<Record<string, string>>; readonly states?: Readonly<Record<string, boolean>> };
const platforms = ['web', 'ios', 'android'] as const;
type Platform = typeof platforms[number];
export type ComponentMapping = Readonly<Record<string, {
  readonly id: string;
  // Several recipes are layered in order, like the Native IconButton applies its recipe over the Button recipe.
  readonly recipe?: string | readonly string[];
  // The platforms where the SDK styles this component. All three when omitted.
  readonly platforms?: readonly Platform[];
  readonly props?: Readonly<Record<string, Readonly<Record<string, Selection>>>>;
}>>;

export interface Finding {
  readonly component: string; readonly property: string; readonly figma: string; readonly sdk: string;
  readonly variants: readonly string[]; readonly where: readonly string[];
}
export interface Report {
  readonly checked: number;
  readonly findings: readonly Finding[];
  readonly missing: readonly { component: string; prop: string; value: string; count: number }[];
  readonly noRecipe: readonly string[];
  readonly notMapped: readonly string[];
}

type Rgba = readonly [number, number, number, number];
type Slot = Readonly<Partial<Record<string, ResolvedStyleDeclaration>>>;
const transparent: Rgba = [0, 0, 0, 0];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const px = (value: unknown): number | undefined => (isRecord(value) && typeof value.value === 'number' ? value.value : undefined);
const dimension = (declaration: ResolvedStyleDeclaration | undefined): number | undefined => px(declaration?.value);

function sdkColor(value: unknown): Rgba | undefined {
  if (!isRecord(value) || !Array.isArray(value.components)) return undefined;
  const [r, g, b] = value.components.map((part) => (typeof part === 'number' ? part : 0));
  return [r ?? 0, g ?? 0, b ?? 0, typeof value.alpha === 'number' ? value.alpha : 1];
}

function hexColor(text: string): Rgba {
  const parts = text.slice(1).match(/../g)?.map((part) => parseInt(part, 16) / 255) ?? [];
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
}

function formatColor([r, g, b, a]: Rgba): string {
  if (a < 0.002) return 'none';
  const hex = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}${a < 0.998 ? hex(a) : ''}`;
}

// Source-over compositing, bottom paint first.
function blend(colors: readonly Rgba[]): Rgba {
  return colors.reduce<Rgba>(([dr, dg, db, da], [sr, sg, sb, sa]) => {
    const a = sa + da * (1 - sa);
    if (a === 0) return transparent;
    const mix = (s: number, d: number) => (s * sa + d * da * (1 - sa)) / a;
    return [mix(sr, dr), mix(sg, dg), mix(sb, db), a];
  }, transparent);
}

const fade = ([r, g, b, a]: Rgba, opacity: number): Rgba => [r, g, b, a * opacity];

function paints(list: readonly FigmaPaint[], tokens: TokenDictionary): string | Rgba {
  const colors: Rgba[] = [];
  for (const paint of list) {
    if (paint.type) return `${paint.type} (not compared)`;
    const token = paint.token ? tokens[paint.token] : undefined;
    colors.push(token?.type === 'color' ? sdkColor(token.value) ?? transparent : hexColor(paint.color ?? '#00000000'));
  }
  return blend(colors);
}

function shadow(declaration: ResolvedStyleDeclaration | undefined): string {
  const layers = Array.isArray(declaration?.value) ? declaration.value : [];
  if (layers.length === 0) return 'none';
  return layers.map((layer) => {
    if (!isRecord(layer)) return '?';
    const sizes = ['offsetX', 'offsetY', 'blur', 'spread'].map((field) => px(layer[field]) ?? 0).join(' ');
    return `${sizes} ${formatColor(sdkColor(layer.color) ?? transparent)}`;
  }).join(', ');
}

const figmaShadow = (effects: readonly FigmaEffect[]) => effects.length === 0 ? 'none'
  : effects.map((e) => `${e.type === 'INNER_SHADOW' ? 'inset ' : ''}${e.x} ${e.y} ${e.blur} ${e.spread} ${e.color}`).join(', ');

const same = (left: string | Rgba, right: string | Rgba) => typeof left === 'string' || typeof right === 'string'
  ? String(left) === String(right)
  : left.every((part, index) => Math.abs(part - (right[index] ?? 0)) <= (index === 3 ? 0.01 : 1.5 / 255));

const show = (value: string | number | Rgba) => typeof value === 'object' ? formatColor(value) : String(value);

// Each comparison returns [property, Figma value, SDK value].
function compare(variant: FigmaVariant, slots: Readonly<Record<string, Slot>>, tokens: TokenDictionary): [string, string | number | Rgba, string | number | Rgba][] {
  const root = slots.root ?? {};
  const label = slots.label ?? {};
  const [top, right, bottom, left] = variant.padding;
  const figmaBorder = variant.strokes.length > 0 ? variant.strokeWeight ?? 0 : 0;
  const strokeOutside = variant.strokeAlign === 'OUTSIDE' ? figmaBorder : variant.strokeAlign === 'CENTER' ? figmaBorder / 2 : 0;
  const sdkBorder = dimension(root.borderWidth) ?? 0;
  const sdkOpacity = typeof root.opacity?.value === 'number' ? root.opacity.value : 1;
  const radii = typeof variant.radius === 'number' ? [variant.radius] : variant.radius;
  const outlineWidth = dimension(root.outlineWidth) ?? 0;
  // A radius on a variant with no fill, stroke or effect changes nothing on screen.
  const drawn = variant.fills.length + variant.strokes.length + variant.effects.length > 0;
  const rows: [string, string | number | Rgba, string | number | Rgba][] = [
    ['minHeight', variant.minHeight ?? variant.height, dimension(root.minHeight) ?? 'none'],
    ['radius', radii.every((radius) => radius === radii[0]) ? radii[0] ?? 0 : radii.join('/'), dimension(root.borderRadius) ?? 0],
    // Padding plus border, because Figma draws an inside stroke within the padding.
    ['paddingInline', left === right ? left + strokeOutside : `${left}/${right}`,
      (dimension(root.paddingInline) ?? dimension(root.padding) ?? 0) + sdkBorder],
    ['paddingBlock', top === bottom ? top + strokeOutside : `${top}/${bottom}`,
      (dimension(root.paddingBlock) ?? dimension(root.padding) ?? 0) + sdkBorder],
    ['gap', variant.gap, dimension(root.gap) ?? 0],
    ['borderWidth', figmaBorder, sdkBorder],
    ['background', fadeIfColor(paints(variant.fills, tokens), variant.opacity), fade(sdkColor(root.backgroundColor?.value) ?? transparent, sdkOpacity)],
    ['shadow', figmaShadow(variant.effects), shadow(root.shadow)],
    ['focusRing', 'none', outlineWidth > 0 ? `${outlineWidth} ${formatColor(sdkColor(root.outlineColor?.value) ?? transparent)}` : 'none'],
  ];
  if (figmaBorder > 0 && sdkBorder > 0) {
    rows.push(['borderColor', fadeIfColor(paints(variant.strokes, tokens), variant.opacity), fade(sdkColor(root.borderColor?.value) ?? transparent, sdkOpacity)]);
  }
  if (variant.label) {
    const type = isRecord(label.typography?.value) ? label.typography.value : {};
    const fontSize = px(type.fontSize);
    const ratio = typeof type.lineHeight === 'number' ? type.lineHeight : undefined;
    rows.push(
      ['label.fontSize', variant.label.fontSize, fontSize ?? 'none'],
      ['label.fontWeight', variant.label.fontWeight, typeof type.fontWeight === 'number' ? type.fontWeight : 'none'],
      ['label.lineHeight', variant.label.lineHeight, fontSize && ratio ? Math.round(fontSize * ratio * 100) / 100 : 'none'],
      ['label.letterSpacing', variant.label.letterSpacing, px(type.letterSpacing) ?? 0],
      ['label.textDecoration', variant.label.textDecoration, typeof label.textDecoration?.value === 'string' ? label.textDecoration.value.toUpperCase() : 'NONE'],
      ['label.color', fadeIfColor(paints(variant.label.fills, tokens), variant.opacity), fade(sdkColor(label.color?.value) ?? transparent, sdkOpacity)],
    );
  }
  // Only a recipe with an icon slot styles the icon. Button icons keep the color the app gives them.
  if (variant.icon && slots.icon) {
    rows.push(['icon.color', fadeIfColor(paints(variant.icon.fills, tokens), variant.opacity), fade(sdkColor(slots.icon.color?.value) ?? transparent, sdkOpacity)]);
  }
  return drawn ? rows : rows.filter(([property]) => property !== 'radius');
}

// A mapping value such as "{intent}Inverse" builds on the option an earlier prop chose, e.g. primary → primaryInverse.
export function expand(values: Readonly<Record<string, string>> = {}, chosen: Readonly<Record<string, string>>, component: string): Record<string, string> {
  return Object.fromEntries(Object.entries(values).map(([dimension, value]) => [dimension, value.replace(/\{(\w+)\}/g, (match, name: string) => {
    if (!Object.hasOwn(chosen, name)) throw new Error(`${component} maps ${dimension} to ${value}, but no earlier prop chose ${match}`);
    return chosen[name] ?? '';
  })]));
}

const pick = <T>(values: Readonly<Record<string, T>>, keys: readonly string[]) =>
  Object.fromEntries(Object.entries(values).filter(([key]) => keys.includes(key)));

// Resolve each recipe with the variants and states it declares, then let later recipes replace earlier properties.
function resolveLayers(engine: DesignSystemEngine, recipes: readonly string[], options: {
  platform: Platform; mode: string; variants: Record<string, string>; states: Record<string, boolean>;
}): Record<string, Slot> {
  const merged: Record<string, Slot> = {};
  for (const recipe of recipes) {
    const definition = engine.configuration.components[recipe];
    const { slots } = engine.resolveComponent(recipe, {
      platform: options.platform, mode: options.mode,
      variants: pick(options.variants, Object.keys(definition?.variants ?? {})),
      states: pick(options.states, engine.prepareComponent(recipe).states),
    });
    for (const [slot, properties] of Object.entries(slots)) merged[slot] = { ...merged[slot], ...properties };
  }
  return merged;
}

function fadeIfColor(value: string | Rgba, opacity: number): string | Rgba {
  return typeof value === 'string' ? value : fade(value, opacity);
}

export function checkComponents(snapshot: Snapshot, mapping: ComponentMapping, engine: DesignSystemEngine): Report {
  const modes = Object.keys(engine.configuration.themes.modes);
  const themes = new Map<string, TokenDictionary>();
  const findings = new Map<string, {
    component: string; property: string; figma: string; sdk: string; variants: Set<string>; where: Set<string>; targets: number;
  }>();
  const missing = new Map<string, { component: string; prop: string; value: string; count: number }>();
  const noRecipe: string[] = [];
  const notMapped: string[] = [];
  let checked = 0;

  for (const [component, { recipe, props, platforms: only }] of Object.entries(mapping)) {
    if (!recipe) { noRecipe.push(component); continue; }
    const recipes = typeof recipe === 'string' ? [recipe] : recipe;
    for (const name of recipes) {
      if (!Object.hasOwn(engine.configuration.components, name)) throw new Error(`${component} maps to recipe ${name}, which the config lacks`);
    }
    const compared = only ?? platforms;
    if (!props) { notMapped.push(component); continue; }
    const set = snapshot[component];
    if (!set) throw new Error(`${component} is missing from the snapshot. Run pnpm fetch:figma and pnpm tokens.`);

    for (const variant of set.variants) {
      const variants: Record<string, string> = {};
      const states: Record<string, boolean> = {};
      let skipped = false;
      for (const [prop, value] of Object.entries(variant.props)) {
        const options = props[prop];
        if (!options) throw new Error(`${component} has the Figma prop ${prop}, which figma-components.json does not map`);
        const selection = Object.hasOwn(options, value) ? options[value] : undefined;
        if (!selection) {
          const key = `${component}|${prop}|${value}`;
          missing.set(key, { component, prop, value, count: (missing.get(key)?.count ?? 0) + 1 });
          skipped = true;
          continue;
        }
        Object.assign(variants, expand(selection.variants, variants, component));
        Object.assign(states, selection.states);
      }
      if (skipped) continue;
      checked++;
      // A true boolean prop shows its name and a false one is left out, as in the showcase.
      const name = Object.entries(variant.props).filter(([prop]) => Object.keys(props[prop] ?? {}).length > 1)
        .map(([prop, value]) => (value === 'true' ? prop : value === 'false' ? '' : value)).filter(Boolean).join(' ');

      for (const platform of compared) {
        for (const mode of modes) {
          const themeKey = `${platform}/${mode}`;
          const tokens = themes.get(themeKey) ?? engine.resolveTheme({ platform, mode }).tokens;
          themes.set(themeKey, tokens);
          const slots = resolveLayers(engine, recipes, { platform, mode, variants, states });
          for (const [property, figma, sdk] of compare(variant, slots, tokens)) {
            if (same(typeof figma === 'number' ? String(figma) : figma, typeof sdk === 'number' ? String(sdk) : sdk)) continue;
            const key = [component, property, show(figma), show(sdk)].join('|');
            const entry = findings.get(key) ?? {
              component, property, figma: show(figma), sdk: show(sdk), variants: new Set(), where: new Set(), targets: compared.length * modes.length,
            };
            entry.variants.add(name);
            entry.where.add(themeKey);
            findings.set(key, entry);
          }
        }
      }
    }
  }

  return {
    checked,
    // Sorted so an unchanged design gives the same report.
    findings: [...findings.entries()].sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)).map(([, { targets, ...entry }]) => ({
      ...entry,
      variants: [...entry.variants],
      where: entry.where.size === targets ? ['all'] : [...entry.where],
    })),
    missing: [...missing.values()],
    noRecipe,
    notMapped,
  };
}

const list = (items: readonly string[], limit = 3) =>
  items.length > limit ? `${items.slice(0, limit).join(', ')} and ${items.length - limit} more` : items.join(', ');

export function formatReport(report: Report): string {
  const lines = [
    '# Figma component check',
    '',
    `Compared ${report.checked} Figma variants with the BBL recipes in each theme mode, on web, iOS and Android unless a component lists fewer.`,
    'Adapter behavior is not visible here, for example the uppercase label and default shadows of MUI Button.',
    '',
    `## Differences (${report.findings.length})`,
    '',
  ];
  let component = '';
  for (const finding of report.findings) {
    if (finding.component !== component) {
      component = finding.component;
      lines.push(`### ${component}`, '', '| Property | Figma | SDK | Variants | Where |', '| --- | --- | --- | --- | --- |');
    }
    lines.push(`| ${finding.property} | ${finding.figma} | ${finding.sdk} | ${finding.variants.length}: ${list(finding.variants)} | ${list(finding.where, 6)} |`);
  }
  lines.push('', '## Figma variants the SDK lacks', '');
  for (const { component: name, prop, value, count } of report.missing) {
    lines.push(`- ${name}: ${prop}=${value} (${count} variant${count === 1 ? '' : 's'})`);
  }
  lines.push('', '## Figma components without an SDK recipe', '', ...report.noRecipe.map((name) => `- ${name}`));
  lines.push('', '## Recipes not mapped yet', '', ...report.notMapped.map((name) => `- ${name}`), '');
  return lines.join('\n');
}

// The snapshot and mapping are repository files, but they are generated or hand-edited, so their shape is checked
// before use. Each error names the JSON path.
function fail(path: string, expected: string): never {
  throw new Error(`${path} must be ${expected}`);
}
function record(value: unknown, path: string): Record<string, unknown> {
  return isRecord(value) ? value : fail(path, 'an object');
}
function num(value: unknown, path: string): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fail(path, 'a number');
}
function str(value: unknown, path: string): string {
  return typeof value === 'string' ? value : fail(path, 'a string');
}
function array(value: unknown, path: string): unknown[] {
  return Array.isArray(value) ? value : fail(path, 'an array');
}
const optional = <T>(value: unknown, read: (value: unknown) => T): T | undefined => (value === undefined ? undefined : read(value));
const strings = (value: unknown, path: string) => Object.fromEntries(Object.entries(record(value, path)).map(([key, item]) => [key, str(item, `${path}.${key}`)]));

function readPaints(value: unknown, path: string): FigmaPaint[] {
  return array(value, path).map((item, index) => {
    const at = `${path}.${index}`;
    const paint = record(item, at);
    for (const field of ['token', 'color', 'type']) if (paint[field] !== undefined && typeof paint[field] !== 'string') fail(at, 'a paint with string fields');
    return { token: optional(paint.token, String), color: optional(paint.color, String), type: optional(paint.type, String) };
  });
}

function readVariant(value: unknown, path: string): FigmaVariant {
  const v = record(value, path);
  const padding = array(v.padding, `${path}.padding`).map((item, index) => num(item, `${path}.padding.${index}`));
  const [top, right, bottom, left] = padding.length === 4 ? padding : fail(`${path}.padding`, 'four numbers');
  const label = v.label === undefined ? undefined : record(v.label, `${path}.label`);
  return {
    props: strings(v.props, `${path}.props`),
    height: num(v.height, `${path}.height`),
    minHeight: optional(v.minHeight, (item) => num(item, `${path}.minHeight`)),
    radius: Array.isArray(v.radius) ? v.radius.map((item, index) => num(item, `${path}.radius.${index}`)) : num(v.radius, `${path}.radius`),
    padding: [top ?? 0, right ?? 0, bottom ?? 0, left ?? 0],
    gap: num(v.gap, `${path}.gap`),
    opacity: num(v.opacity, `${path}.opacity`),
    fills: readPaints(v.fills, `${path}.fills`),
    strokes: readPaints(v.strokes, `${path}.strokes`),
    strokeWeight: optional(v.strokeWeight, (item) => num(item, `${path}.strokeWeight`)),
    strokeAlign: optional(v.strokeAlign, (item) => str(item, `${path}.strokeAlign`)),
    effects: array(v.effects, `${path}.effects`).map((item, index) => {
      const at = `${path}.effects.${index}`;
      const e = record(item, at);
      return { type: str(e.type, `${at}.type`), color: str(e.color, `${at}.color`), x: num(e.x, `${at}.x`), y: num(e.y, `${at}.y`),
        blur: num(e.blur, `${at}.blur`), spread: num(e.spread, `${at}.spread`) };
    }),
    icon: v.icon === undefined ? undefined : { fills: readPaints(record(v.icon, `${path}.icon`).fills, `${path}.icon.fills`) },
    label: label && {
      fontSize: num(label.fontSize, `${path}.label.fontSize`),
      fontWeight: num(label.fontWeight, `${path}.label.fontWeight`),
      lineHeight: num(label.lineHeight, `${path}.label.lineHeight`),
      letterSpacing: num(label.letterSpacing, `${path}.label.letterSpacing`),
      textDecoration: str(label.textDecoration, `${path}.label.textDecoration`),
      fills: readPaints(label.fills, `${path}.label.fills`),
    },
  };
}

export function readSnapshot(value: unknown): Snapshot {
  return Object.fromEntries(Object.entries(record(value, 'snapshot')).map(([name, item]) => {
    const set = record(item, name);
    return [name, { id: str(set.id, `${name}.id`), variants: array(set.variants, `${name}.variants`).map((v, index) => readVariant(v, `${name}.variants.${index}`)) }];
  }));
}

function readSelection(value: unknown, path: string): Selection {
  const selection = record(value, path);
  const states = selection.states === undefined ? undefined : Object.fromEntries(Object.entries(record(selection.states, path))
    .map(([key, item]) => [key, typeof item === 'boolean' ? item : fail(path, 'states with boolean values')]));
  return { variants: optional(selection.variants, (item) => strings(item, path)), states };
}

export function readMapping(value: unknown): ComponentMapping {
  return Object.fromEntries(Object.entries(record(value, 'mapping')).map(([name, item]) => {
    const entry = record(item, name);
    const props = entry.props === undefined ? undefined : Object.fromEntries(Object.entries(record(entry.props, `${name}.props`)).map(([prop, options]) =>
      [prop, Object.fromEntries(Object.entries(record(options, `${name}.props.${prop}`)).map(([option, selection]) =>
        [option, readSelection(selection, `${name}.props.${prop}.${option}`)]))]));
    const recipe = Array.isArray(entry.recipe) ? entry.recipe.map((item, index) => str(item, `${name}.recipe.${index}`))
      : optional(entry.recipe, (item) => str(item, `${name}.recipe`));
    const only = optional(entry.platforms, (list) => array(list, `${name}.platforms`).map((item, index) => {
      const platform = platforms.find((known) => known === item);
      return platform ?? fail(`${name}.platforms.${index}`, 'web, ios or android');
    }));
    return [name, { id: str(entry.id, `${name}.id`), recipe, platforms: only, props }];
  }));
}
