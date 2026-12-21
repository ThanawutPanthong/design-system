import type { CapabilityRequest, CapabilitySupport } from '@design-system/compiler';
import type { PreparedComponent, RuleCondition } from '@design-system/core';
import { propertyCss, type Css } from './css.ts';

type RecipeMapping = {
  key: 'MuiButton' | 'MuiIconButton' | 'MuiTextField';
  variants: Readonly<Record<string, Readonly<Record<string, string>>>>;
  states: Readonly<Record<string, string>>;
  slots: Readonly<Record<string, string>>;
};

const input = (selector: string) => `:has(> .MuiInputBase-root${selector})`;

const mappings: Readonly<Partial<Record<string, RecipeMapping>>> = {
  button: {
    key: 'MuiButton',
    variants: {
      appearance: { solid: '.MuiButton-contained', outline: '.MuiButton-outlined', ghost: '.MuiButton-text', link: '.MuiButton-link' },
      size: { xsmall: '.MuiButton-sizeXsmall', small: '.MuiButton-sizeSmall', medium: '.MuiButton-sizeMedium', large: '.MuiButton-sizeLarge' },
      intent: {
        primary: '.MuiButton-colorPrimary', neutral: '.MuiButton-colorInherit', negative: '.MuiButton-colorError',
        primaryInverse: '.MuiButton-colorPrimaryInverse', neutralInverse: '.MuiButton-colorNeutralInverse',
      },
    },
    states: {
      hover: ':hover:not(.Mui-disabled)',
      pressed: ':active:not(.Mui-disabled)',
      focusVisible: '.Mui-focusVisible',
      focused: ':focus',
      disabled: '.Mui-disabled',
      loading: '.MuiButton-loading',
    },
    slots: {
      root: '', label: '', leadingIcon: ' > :where(.MuiButton-startIcon)',
      // MUI wraps the loading indicator in a display: contents span.
      trailingIcon: ' > :where(.MuiButton-endIcon)', indicator: ' > :where(.MuiButton-loadingWrapper) > :where(.MuiButton-loadingIndicator)',
    },
  },
  // MUI IconButton has no variant prop, so data-appearance picks solid or outline, and no attribute means ghost.
  iconButton: {
    key: 'MuiIconButton',
    variants: {
      appearance: {
        solid: '[data-appearance="solid"]',
        outline: '[data-appearance="outline"]',
        ghost: ':not([data-appearance="solid"],[data-appearance="outline"])',
      },
      size: { xsmall: '.MuiIconButton-sizeXsmall', small: '.MuiIconButton-sizeSmall', medium: '.MuiIconButton-sizeMedium', large: '.MuiIconButton-sizeLarge' },
      intent: {
        primary: '.MuiIconButton-colorPrimary', neutral: '.MuiIconButton-colorInherit', negative: '.MuiIconButton-colorError',
        primaryInverse: '.MuiIconButton-colorPrimaryInverse', neutralInverse: '.MuiIconButton-colorNeutralInverse',
      },
    },
    states: {
      hover: ':hover:not(.Mui-disabled)',
      pressed: ':active:not(.Mui-disabled)',
      focusVisible: '.Mui-focusVisible',
      focused: ':focus',
      disabled: '.Mui-disabled',
      loading: '.MuiIconButton-loading',
    },
    // The icon inherits the root text color.
    slots: { root: '', icon: '' },
  },
  textInput: {
    key: 'MuiTextField',
    variants: {
      appearance: { outline: ':has(> .MuiOutlinedInput-root)', plain: ':has(> .MuiInput-root)' },
    },
    states: {
      focused: input('.Mui-focused'),
      error: input('.Mui-error'),
      disabled: input('.Mui-disabled'),
      readOnly: input('.Mui-readOnly'),
      required: ':has(> .MuiInputBase-root .MuiInputBase-input:required)',
    },
    slots: {
      container: ' > :where(.MuiInputBase-root)',
      input: ' > :where(.MuiInputBase-root) :where(.MuiInputBase-input)',
      label: ' > :where(.MuiInputLabel-root)',
      outline: ' > :where(.MuiOutlinedInput-root) > :where(.MuiOutlinedInput-notchedOutline)',
      helperText: ' > :where(.MuiFormHelperText-root)',
    },
  },
};

const textOnly = new Set(['color', 'typography', 'fontFamily', 'fontWeight', 'fontSize', 'letterSpacing', 'lineHeight', 'textAlign', 'textDecoration']);
const intentColors = new Set(['color', 'backgroundColor', 'borderColor']);

function mappingFor(name: string): RecipeMapping | undefined {
  return Object.hasOwn(mappings, name) ? mappings[name] : undefined;
}

function lookup(map: Readonly<Record<string, string>> | undefined, key: string): string | undefined {
  return map && Object.hasOwn(map, key) ? map[key] : undefined;
}

function unsupported(reason: string): CapabilitySupport {
  return { status: 'unsupported', reason };
}

function variantSelectors(mapping: RecipeMapping, when: RuleCondition): string[] | undefined {
  const result: string[] = [];
  for (const [dimension, option] of Object.entries(when.variants ?? {})) {
    const selector = Object.hasOwn(mapping.variants, dimension) ? lookup(mapping.variants[dimension], option) : undefined;
    if (!selector) return undefined;
    result.push(selector);
  }
  return result;
}

export function recipeCapability(request: CapabilityRequest): CapabilitySupport {
  const mapping = mappingFor(request.component);
  if (!mapping) return unsupported('No MUI theme mapping for this component recipe.');
  switch (request.kind) {
    case 'slot':
      return request.slot && lookup(mapping.slots, request.slot) !== undefined
        ? { status: 'direct' } : unsupported('No stable MUI slot for this logical part.');
    case 'state':
      return request.state && lookup(mapping.states, request.state)
        ? { status: 'direct' } : unsupported('No supported MUI state selector for this condition.');
    case 'property': {
      if (request.when && !variantSelectors(mapping, request.when)) {
        return unsupported('This recipe variant has no supported MUI class mapping.');
      }
      if (request.property === 'gradient') return unsupported('Gradient orientation has no mapping in the Web slice.');
      if (mapping.key === 'MuiButton' && request.slot === 'label' && !textOnly.has(request.property ?? '')) {
        return unsupported('MUI Button renders its label directly in the root. Only text styles map here.');
      }
      if (request.property === 'transition') {
        return { status: 'transformed', fidelity: 'approximate', reason: 'The Web transition applies to all changed CSS properties.' };
      }
      if (request.property === 'typography' || request.property === 'shadow') {
        return { status: 'transformed', fidelity: 'equivalent', reason: 'Lower the typed composite into CSS declarations.' };
      }
      return { status: 'direct' };
    }
    default: return { status: 'direct' };
  }
}

type MuiOverrides = Partial<Record<RecipeMapping['key'], { defaultProps: Record<string, string | boolean>; rules: Css[] }>>;

const defaultProps: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>> = {
  MuiButton: {
    appearance: { solid: 'contained', outline: 'outlined', ghost: 'text', link: 'link' },
    size: { xsmall: 'xsmall', small: 'small', medium: 'medium', large: 'large' },
    intent: { primary: 'primary', neutral: 'inherit', negative: 'error', primaryInverse: 'primaryInverse', neutralInverse: 'neutralInverse' },
  },
  // Appearance has no IconButton prop. It comes from data-appearance.
  MuiIconButton: {
    size: { xsmall: 'xsmall', small: 'small', medium: 'medium', large: 'large' },
    intent: { primary: 'primary', neutral: 'inherit', negative: 'error', primaryInverse: 'primaryInverse', neutralInverse: 'neutralInverse' },
  },
  MuiTextField: { appearance: { outline: 'outlined', plain: 'standard' } },
};

// The recipe's colors and backgrounds undo two things MUI does, so these rules come last and restore them:
// a loading button hides its content under the spinner, and a label stays above an opaque input background.
const lastRules: Readonly<Record<RecipeMapping['key'], Css>> = {
  MuiButton: { '&:where(.MuiButton-loadingPositionCenter)': { color: 'transparent' } },
  MuiIconButton: { '&:where(.MuiIconButton-loading)': { color: 'transparent' } },
  MuiTextField: { '& > :where(.MuiInputLabel-standard)': { zIndex: 1 } },
};

// Colors from rules without an intent apply only to the MUI colors the recipe owns, so other color props
// keep MUI's palette. color="error" joins only when the recipe styles the negative intent.
function ownColors(mapping: RecipeMapping, recipe: PreparedComponent): string {
  const intents = mapping.variants.intent;
  if (!intents) return '';
  const owned = new Set(['primary', 'neutral', ...recipe.layers.flatMap(({ when }) => when.variants?.intent ?? [])]);
  const selectors = Object.entries(intents).filter(([intent]) => owned.has(intent)).map(([, selector]) => selector);
  return `:where(${selectors.join(',')})`;
}

// Sizes, colors and variants a recipe styles that MUI's own types lack, such as size="xsmall",
// color="primaryInverse" or variant="link", for the type augmentation.
export type CustomProps = Record<'MuiButton' | 'MuiIconButton', { size: string[]; color: string[]; variant: string[] }>;
const stockProps = {
  size: ['small', 'medium', 'large'],
  color: ['inherit', 'default', 'primary', 'secondary', 'success', 'error', 'info', 'warning'],
  variant: ['text', 'outlined', 'contained'],
};

export function customProps(recipes: Readonly<Record<string, PreparedComponent>>): CustomProps {
  const result: CustomProps = { MuiButton: { size: [], color: [], variant: [] }, MuiIconButton: { size: [], color: [], variant: [] } };
  for (const recipe of Object.values(recipes)) {
    const key = mappingFor(recipe.name)?.key;
    if (key !== 'MuiButton' && key !== 'MuiIconButton') continue;
    for (const { when } of recipe.layers) {
      for (const [dimension, prop] of [['size', 'size'], ['intent', 'color'], ['appearance', 'variant']] as const) {
        const option = when.variants?.[dimension];
        const value = option && lookup(defaultProps[key]?.[dimension], option);
        if (value && !stockProps[prop].includes(value)) result[key][prop].push(value);
      }
    }
  }
  return result;
}

export function componentStyles(recipes: Readonly<Record<string, PreparedComponent>>): MuiOverrides {
  const overrides: MuiOverrides = {};
  for (const recipe of Object.values(recipes)) {
    const mapping = mappingFor(recipe.name);
    if (!mapping) continue;
    const defaults: Record<string, string | boolean> = {};
    for (const [dimension, option] of Object.entries(recipe.defaults)) {
      const prop = dimension === 'appearance' ? 'variant' : dimension === 'intent' ? 'color' : dimension;
      const defaultMapping = defaultProps[mapping.key]?.[dimension];
      const value = lookup(defaultMapping, option);
      if (value) defaults[prop] = value;
    }
    // The recipe owns the Button shadow. MUI's own elevation stays available through the prop.
    if (mapping.key === 'MuiButton') defaults.disableElevation = true;
    const owned = ownColors(mapping, recipe);
    const ordered: Css[] = [];
    for (const { when, styles } of recipe.layers) {
      const selectors = variantSelectors(mapping, when);
      if (!selectors) continue;
      for (const [name, active] of Object.entries(when.states ?? {})) {
        const selector = lookup(mapping.states, name);
        if (selector) selectors.push(active ? selector : `:not(${selector})`);
      }
      const predicate = selectors.map((selector) => `:where(${selector})`).join('');
      const media = [
        when.minWidth === undefined ? '' : `(min-width: ${when.minWidth}px)`,
        when.states?.hover === true ? '(hover: hover)' : '',
      ].filter(Boolean);
      const scoped: Css = {};
      for (const slot of Object.keys(mapping.slots)) {
        const declarations = styles[slot];
        if (!declarations) continue;
        const slotSelector = lookup(mapping.slots, slot);
        const properties = Object.keys(declarations);
        // Expand typography before individual font properties so the latter win within the same layer.
        for (const property of ['typography', ...properties.filter((name) => name !== 'typography')]) {
          const rule = declarations[property];
          if (rule === undefined) continue;
          const intentGuard = intentColors.has(property) && !when.variants?.intent ? owned : '';
          const selector = `&${predicate}${intentGuard}${slotSelector ?? ''}`;
          const css = propertyCss(property, rule);
          const previous = scoped[selector];
          const combined = typeof previous === 'object' ? previous : {};
          Object.assign(combined, css);
          if (rule && (property === 'transition' || property === 'animationDuration')) {
            const reducedMotion = '@media (prefers-reduced-motion: reduce)';
            const current = combined[reducedMotion];
            combined[reducedMotion] = {
              ...(typeof current === 'object' && current),
              [property]: property === 'transition' ? 'none' : '0ms',
            };
          }
          scoped[selector] = combined;
          // The iconButton recipe has no indicator slot, and MUI's own spinner color is too faint on a filled button.
          if (mapping.key === 'MuiIconButton' && property === 'color') {
            scoped[`&${predicate}${intentGuard} > :where(.MuiIconButton-loadingWrapper) > :where(.MuiIconButton-loadingIndicator)`] = css;
          }
        }
      }
      if (Object.keys(scoped).length) ordered.push(media.length ? { [`@media ${media.join(' and ')}`]: scoped } : scoped);
    }
    overrides[mapping.key] = { defaultProps: defaults, rules: [...ordered, lastRules[mapping.key]] };
  }
  return overrides;
}
