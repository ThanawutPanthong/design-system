// Lays out the Figma component snapshot as the showcase page shows it: one section per Figma component set,
// one row per variant without its state, and one column per state. Each cell says what the SDK renders on Web.

type Selection = { readonly variants?: Readonly<Record<string, string>>; readonly states?: Readonly<Record<string, boolean>> };
type SnapshotVariant = { readonly id: string; readonly props: Readonly<Record<string, string>>; readonly icon?: unknown };
type SnapshotSet = { readonly id: string; readonly variants: readonly SnapshotVariant[] };
type MappingEntry = {
  readonly id: string;
  readonly recipe?: string | readonly string[];
  readonly platforms?: readonly string[];
  readonly props?: Readonly<Record<string, Readonly<Record<string, Selection>>>>;
};

export interface Cell {
  readonly figmaId: string;
  readonly label: string;
  readonly state: string;
  // The Figma variant shows an icon, so the SDK cell renders one too.
  readonly icon: boolean;
  readonly sdk?: Selection;
  readonly reason?: string;
}
export interface Row { readonly label: string; readonly cells: readonly Cell[] }
export interface Section { readonly name: string; readonly recipe?: string; readonly columns: readonly string[]; readonly rows: readonly Row[] }

const STATE = 'state';

// "isInverse=true" reads as "isInverse", "false" drops out, other values show as they are.
function rowLabel(props: Readonly<Record<string, string>>, varying: readonly string[]): string {
  return varying.map((prop) => (props[prop] === 'true' ? prop : props[prop] === 'false' ? '' : props[prop])).filter(Boolean).join(' ');
}

function webSelection(entry: MappingEntry, props: Readonly<Record<string, string>>): { sdk?: Selection; reason?: string } {
  if (!entry.recipe) return { reason: 'No SDK component' };
  if (!entry.props) return { reason: 'Not mapped to Figma yet' };
  if (entry.platforms && !entry.platforms.includes('web')) return { reason: 'The SDK does not style it on Web yet' };
  const variants: Record<string, string> = {};
  const states: Record<string, boolean> = {};
  for (const [prop, value] of Object.entries(props)) {
    const selection = entry.props[prop]?.[value];
    if (!selection) return { reason: `${prop}=${value} is not in the SDK` };
    // "{intent}Inverse" builds on the option an earlier prop chose, as in scripts/figma-check.ts.
    for (const [dimension, option] of Object.entries(selection.variants ?? {})) {
      variants[dimension] = option.replace(/\{(\w+)\}/g, (_, name: string) => variants[name] ?? '');
    }
    Object.assign(states, selection.states);
  }
  return { sdk: { variants, states } };
}

export function buildSections(snapshot: Readonly<Record<string, SnapshotSet>>, mapping: Readonly<Record<string, MappingEntry>>): Section[] {
  return Object.entries(mapping).map(([name, entry]) => {
    const variants = snapshot[name]?.variants ?? [];
    const values = (prop: string) => [...new Set(variants.map((variant) => variant.props[prop]).filter((value) => value !== undefined))];
    const props = [...new Set(variants.flatMap((variant) => Object.keys(variant.props)))];
    const varying = props.filter((prop) => prop !== STATE && values(prop).length > 1);
    const mappedStates = Object.keys(entry.props?.[STATE] ?? {});
    // Mapped states first, in the mapping's order, then any state Figma has that the mapping lacks.
    const columns = props.includes(STATE) ? [...new Set([...mappedStates.filter((state) => values(STATE).includes(state)), ...values(STATE)])] : [''];

    const rows = new Map<string, Cell[]>();
    for (const variant of variants) {
      const label = rowLabel(variant.props, varying);
      const cells = rows.get(label) ?? [];
      cells.push({ figmaId: variant.id, label, state: variant.props[STATE] ?? '', icon: variant.icon !== undefined, ...webSelection(entry, variant.props) });
      rows.set(label, cells);
    }
    const order = (cell: Cell) => columns.indexOf(cell.state);
    return {
      name,
      // Layered recipes end with the component's own recipe, e.g. button then iconButton.
      recipe: typeof entry.recipe === 'string' ? entry.recipe : entry.recipe?.at(-1),
      columns,
      rows: [...rows].map(([label, cells]) => ({ label, cells: cells.sort((a, b) => order(a) - order(b)) })),
    };
  });
}

// MUI Button props for a button recipe selection. Hover and press cannot be forced in a browser,
// so those cells render a live button with a hint. MUI marks keyboard focus with Mui-focusVisible.
type MuiProps = { props: Record<string, string | boolean>; hint?: string };

function withSizeAndStates(props: Record<string, string | boolean>, { variants = {}, states = {} }: Selection): MuiProps {
  if (variants.size) props.size = variants.size;
  if (states.disabled) props.disabled = true;
  if (states.focusVisible) props.className = 'Mui-focusVisible';
  const hint = states.hover ? 'Hover to see' : states.pressed ? 'Press to see' : undefined;
  return hint ? { props, hint } : { props };
}

const muiColor = (intent = 'primary') => (intent === 'neutral' ? 'inherit' : intent === 'negative' ? 'error' : intent);

export function buttonProps(selection: Selection): MuiProps {
  const { appearance = 'solid', intent } = selection.variants ?? {};
  return withSizeAndStates({
    variant: { solid: 'contained', outline: 'outlined', ghost: 'text', link: 'link' }[appearance] ?? 'contained',
    color: muiColor(intent),
  }, selection);
}

// MUI IconButton has no variant prop. The SDK reads data-appearance, and no attribute means ghost.
export function iconButtonProps(selection: Selection): MuiProps {
  const { appearance, intent } = selection.variants ?? {};
  return withSizeAndStates({
    ...((appearance === 'solid' || appearance === 'outline') && { 'data-appearance': appearance }),
    color: muiColor(intent),
  }, selection);
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const round = (n: number) => Math.round(n * 1000) / 1000;

// CSS for a resolved Universal JSON color, dimension or shadow token value.
export function tokenCss(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    const layers = value.map((layer) => {
      if (!isRecord(layer)) return undefined;
      const sizes = ['offsetX', 'offsetY', 'blur', 'spread'].map((field) => tokenCss(layer[field]));
      const color = tokenCss(layer.color);
      return sizes.every(Boolean) && color ? `${layer.inset ? 'inset ' : ''}${sizes.join(' ')} ${color}` : undefined;
    });
    return layers.every(Boolean) ? layers.join(', ') : undefined;
  }
  if (!isRecord(value)) return undefined;
  if (Array.isArray(value.components)) {
    const [r, g, b] = value.components.map((part) => Math.round((typeof part === 'number' ? part : 0) * 255));
    return typeof value.alpha === 'number' ? `rgb(${r} ${g} ${b} / ${round(value.alpha)})` : `rgb(${r} ${g} ${b})`;
  }
  if (typeof value.value === 'number' && typeof value.unit === 'string') return `${value.value}${value.unit}`;
  return undefined;
}

// CSS text styles for a resolved typography token value.
export function typographyCss(value: unknown): Record<string, string | number> | undefined {
  if (!isRecord(value) || !isRecord(value.fontSize)) return undefined;
  const family = Array.isArray(value.fontFamily) ? value.fontFamily.map((name) => (name.includes(' ') ? `"${name}"` : name)).join(', ') : undefined;
  const css: Record<string, string | number> = {};
  if (family) css.fontFamily = family;
  const fontSize = tokenCss(value.fontSize);
  if (fontSize) css.fontSize = fontSize;
  if (typeof value.fontWeight === 'number') css.fontWeight = value.fontWeight;
  if (typeof value.lineHeight === 'number') css.lineHeight = value.lineHeight;
  const letterSpacing = tokenCss(value.letterSpacing);
  if (letterSpacing) css.letterSpacing = letterSpacing;
  return css;
}

export interface TokenRow { readonly path: string; readonly name: string; readonly values: readonly unknown[] }
export interface TokenGroup { readonly title: string; readonly kind: 'color' | 'typography' | 'size' | 'shadow'; readonly rows: readonly TokenRow[] }
type ModeTokens = { readonly name: string; readonly tokens: Readonly<Record<string, unknown>> };

const TOKEN_GROUPS: readonly { title: string; kind: TokenGroup['kind']; prefixes: readonly string[] }[] = [
  { title: 'Colors', kind: 'color', prefixes: ['semantic.semanticColor.', 'component.componentColor.'] },
  { title: 'Typography', kind: 'typography', prefixes: ['semantic.typography.'] },
  { title: 'Spacing, radius and action sizes', kind: 'size', prefixes: ['semantic.spacing.', 'semantic.radius.', 'semantic.actionSpace.'] },
  { title: 'Elevation', kind: 'shadow', prefixes: ['semantic.elevation.'] },
];

// One row per Token of the first mode, with its value in each mode, so Light and Dark sit side by side.
export function tokenGroups(modes: readonly ModeTokens[]): TokenGroup[] {
  const paths = Object.keys(modes[0]?.tokens ?? {});
  return TOKEN_GROUPS.map(({ title, kind, prefixes }) => ({
    title,
    kind,
    rows: paths.flatMap((path) => {
      const prefix = prefixes.find((item) => path.startsWith(item));
      if (!prefix) return [];
      const values = modes.map((mode) => mode.tokens[path]);
      if (kind === 'typography' && !typographyCss(values[0])) return [];
      // Semantic colors drop their long prefix; component colors, spacing and radius keep their kind in the name.
      const name = prefix === 'semantic.semanticColor.' || kind === 'typography' ? path.slice(prefix.length) : path.slice(path.indexOf('.') + 1);
      return [{ path, name, values }];
    }),
  }));
}
