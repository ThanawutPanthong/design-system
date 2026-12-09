import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createDesignSystemEngine, getInteractionEligibility } from '../../packages/core/src/index.ts';

const config = () => JSON.parse(readFileSync(new URL('../../configs/design-system.json', import.meta.url), 'utf8'));
const dim = (value) => ({ value, unit: 'px' });

function engine(input = config()) {
  const result = createDesignSystemEngine(input);
  assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
  return result.engine;
}

test('resolves aliases, composite properties and named themes with dependency paths', () => {
  const core = engine();
  const light = core.resolveToken('semantic.typography.body');
  assert.equal(light.type, 'typography');
  assert.deepEqual(light.value.fontSize, dim(16));
  assert.ok(light.dependencies.includes('primitive.font.bodySize'));
  const dark = core.resolveTheme({ mode: 'system', systemAppearance: 'dark' });
  assert.equal(dark.name, 'dark');
  assert.deepEqual(dark.tokens['semantic.border'].value.color, dark.tokens['semantic.color.border'].value);
  assert.equal(core.resolveTheme({ mode: 'system' }).name, 'light');
});

test('orders compounds, states, responsive rules, and target/OS overrides independently', () => {
  const input = config();
  const recipe = input.components.button;
  recipe.states.pressed.root = { minHeight: dim(22) };
  recipe.compoundVariants[0].styles.root.minHeight = dim(25);
  recipe.responsive[0].styles.root.minHeight = dim(30);
  recipe.platformOverrides.native.root.minHeight = dim(40);
  recipe.platformOverrides.android.root.minHeight = dim(50);
  input.platformOverrides.android.components = { button: { root: { minHeight: dim(60) } } };
  const core = engine(input);
  const options = { states: { pressed: true }, width: 700 };
  assert.deepEqual(core.resolveComponent('button', { states: options.states }).slots.root.minHeight.value, dim(25));
  assert.deepEqual(core.resolveComponent('button', { ...options, platform: 'web' }).slots.root.minHeight.value, dim(30));
  assert.deepEqual(core.resolveComponent('button', { ...options, platform: 'ios' }).slots.root.minHeight.value, dim(40));
  assert.deepEqual(core.resolveComponent('button', { ...options, platform: 'android' }).slots.root.minHeight.value, dim(60));
});

test('preserves typed fallbacks and resets and isolates overrides', () => {
  const core = engine();
  const button = core.resolveComponent('button', { platform: 'ios', states: { focusVisible: true } });
  assert.ok(button.slots.root.outlineColor.fallback);
  assert.equal(button.slots.root.outlineColor.required, false);
  assert.equal(button.slots.root.cursor, undefined);
  const input = core.resolveComponent('textInput', { variants: { appearance: 'plain' }, platform: 'android' });
  assert.equal(input.slots.outline.borderWidth, undefined);
  assert.deepEqual(input.slots.container.minHeight.value, dim(48));
  assert.deepEqual(core.resolveToken('component.textInput.minHeight', { platform: 'ios' }).value, dim(44));
});

test('snapshots input and returns immutable deterministic results', () => {
  const input = config();
  const core = engine(input);
  const before = structuredClone(input);
  const first = core.resolveComponent('button', { states: { pressed: true } });
  assert.deepEqual(input, before);
  input.tokens.primitive.color.bluePressed.$value.components[0] = 1;
  assert.deepEqual(core.resolveComponent('button', { states: { pressed: true } }), first);
  assert.throws(() => { first.slots.root.backgroundColor.value.components[0] = 1; }, TypeError);
  assert.deepEqual(core.getDiagnostics(), []);
});

test('provides diagnostics for invalid config and runtime queries', () => {
  const input = config();
  input.tokens.primitive.color.blue.$value = '{semantic.color.action}';
  const invalid = createDesignSystemEngine(input);
  assert.equal(invalid.ok, false);
  assert.ok(invalid.diagnostics.some(({ code }) => code === 'TOKEN_REFERENCE_CYCLE'));
  const core = engine();
  for (const [code, query] of [
    ['UNKNOWN_THEME', () => core.resolveTheme({ mode: 'missing' })],
    ['TOKEN_REFERENCE_NOT_FOUND', () => core.resolveToken('primitive.missing')],
    ['UNKNOWN_VARIANT', () => core.resolveComponent('button', { variants: { appearance: 'missing' } })],
    ['UNKNOWN_STATE', () => core.resolveComponent('button', { states: { dragging: true } })],
  ]) assert.throws(query, (error) => error.diagnostic.code === code);
});

test('interaction eligibility is explicit and independent from style selection', () => {
  assert.deepEqual(getInteractionEligibility({ disabled: true }), { canActivate: false, canEdit: false });
  assert.deepEqual(getInteractionEligibility({ readOnly: true }), { canActivate: true, canEdit: false });
  assert.equal(getInteractionEligibility({ loading: true }, { blockActivationWhileLoading: true }).canActivate, false);
});

test('orders variants and compounds and replaces an entire property declaration', () => {
  const input = config();
  const recipe = input.components.button;
  recipe.variants.appearance.solid.root.paddingInline = { value: dim(12), fallback: dim(6), required: true };
  recipe.variants.size.medium.root = { paddingInline: dim(18) };
  recipe.compoundVariants.push(
    { when: { variants: { size: 'medium' } }, styles: { label: { lineHeight: 1.4 } } },
    { when: { variants: { size: 'medium' } }, styles: { label: { lineHeight: 1.6 } } },
  );
  const core = engine(input);
  const result = core.resolveComponent('button');
  assert.deepEqual(result.slots.root.paddingInline, {
    value: dim(18),
    required: false,
    sourcePath: '/components/button/variants/size/medium/root/paddingInline',
  });
  assert.equal(result.slots.label.lineHeight.value, 1.6);
  const reversed = engine({ ...input, components: { textInput: input.components.textInput, button: recipe } });
  assert.equal(JSON.stringify(reversed.resolveTokens()), JSON.stringify(core.resolveTokens()));
});

test('matches simultaneous focus and error conditions and reports invalid selection context', () => {
  const core = engine();
  const result = core.resolveComponent('textInput', { states: { focused: true, error: true }, mode: 'dark' });
  assert.deepEqual(result.slots.outline.borderWidth.value, dim(2));
  assert.deepEqual(result.slots.outline.borderColor.value, core.resolveToken('semantic.color.error', { mode: 'dark' }).value);
  assert.equal(core.resolveComponent('button', { states: { pressed: true, disabled: true } }).slots.root.backgroundColor.sourcePath,
    '/components/button/variants/appearance/solid/root/backgroundColor');
  for (const [code, query] of [
    ['UNKNOWN_COMPONENT', () => core.resolveComponent('prototype')],
    ['UNKNOWN_PLATFORM', () => core.resolveTheme({ platform: 'unknown' })],
    ['INVALID_SYSTEM_APPEARANCE', () => core.resolveTheme({ mode: 'system', systemAppearance: 'dusk' })],
    ['INVALID_STATE', () => core.resolveComponent('button', { states: { pressed: 'true' } })],
    ['INVALID_VIEWPORT', () => core.resolveComponent('button', { width: Infinity })],
  ]) assert.throws(query, (error) => error.diagnostic.code === code);
});

test('rejects an overlong alias graph even if its tail is already memoized', () => {
  const input = config();
  const chain = { t000: { $type: 'number', $value: 1 } };
  for (let index = 1; index <= 128; index++) {
    const name = `t${String(index).padStart(3, '0')}`;
    const previous = `t${String(index - 1).padStart(3, '0')}`;
    chain[name] = { $type: 'number', $value: `{primitive.chain.${previous}}` };
  }
  input.tokens.primitive.chain = chain;
  const result = createDesignSystemEngine(input);
  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some(({ code }) => code === 'TOKEN_REFERENCE_LIMIT'));
});

test('caches named contexts and applies responsive styles at the target-adjusted threshold', () => {
  const input = config();
  input.themes.system.light = 'studioLight';
  input.platformOverrides.android.tokens['primitive.breakpoint.tablet'] = { $value: dim(720) };
  const core = engine(input);
  const lookup = { mode: 'system', systemAppearance: 'light', platform: 'android' };
  const theme = core.resolveTheme(lookup);
  assert.equal(theme.brand, 'studio');
  assert.equal(theme.density, 'comfortable');
  assert.equal(theme.breakpoints.tablet, 720);
  assert.strictEqual(theme, core.resolveTheme(lookup));
  assert.strictEqual(theme.tokens, core.resolveTokens(lookup));
  assert.strictEqual(theme.tokens['semantic.color.action'], core.resolveToken('semantic.color.action', lookup));
  const at = (width, platform) => core.resolveComponent('button', { width, platform }).slots.root.paddingInline.value;
  assert.deepEqual(at(719, 'android'), dim(16));
  assert.deepEqual(at(720, 'android'), dim(24));
  assert.deepEqual(at(640, 'web'), dim(24));
});

test('replaces whole arrays when a document-level target override wins', () => {
  const input = config();
  input.components.button.platformOverrides.web.root.gridTemplateColumns = [dim(12), dim(24)];
  input.platformOverrides.web.components.button.root.gridTemplateColumns = ['{primitive.spacing.medium}'];
  const core = engine(input);
  const resolved = core.resolveComponent('button', { platform: 'web' });
  assert.deepEqual(resolved.slots.root.gridTemplateColumns.value, [dim(16)]);
  assert.ok(Object.isFrozen(resolved.slots.root.gridTemplateColumns.value));
  assert.equal(core.resolveComponent('button', { platform: 'ios' }).slots.root.gridTemplateColumns, undefined);
});

test('rejects malformed query maps and returns absent dictionary entries without prototypes', () => {
  const core = engine();
  assert.throws(() => core.resolveComponent('button', { variants: [] }), (error) => error.diagnostic.code === 'INVALID_VARIANTS');
  assert.throws(() => core.resolveComponent('button', { states: null }), (error) => error.diagnostic.code === 'INVALID_STATES');
  assert.equal(core.resolveTokens().toString, undefined);
  assert.equal(core.resolveComponent('button').slots.toString, undefined);
});

test('resolves a base-only recipe with a mode that has no appearance or breakpoints', () => {
  const input = JSON.parse(readFileSync(new URL('../schema/fixtures/minimal.valid.json', import.meta.url), 'utf8'));
  input.themes.modes.unbranded = { overrides: {} };
  const core = engine(input);
  const context = { platform: 'web', mode: 'unbranded' };
  const theme = core.resolveTheme(context);
  assert.equal(theme.appearance, undefined);
  assert.deepEqual(Object.keys(theme.breakpoints), []);
  const recipe = core.prepareComponent('panel', context);
  assert.deepEqual(recipe.defaults, {});
  assert.deepEqual(recipe.states, []);
  assert.deepEqual(recipe.layers.map(({ kind }) => kind), ['base']);
  assert.deepEqual(core.resolveComponent('panel', { ...context, width: 0 }).slots.root.gap.value, dim(12));
  assert.throws(() => core.resolveComponent('panel', { variants: { appearance: 'outline' } }),
    (error) => error.diagnostic.code === 'UNKNOWN_VARIANT');
  assert.throws(() => core.resolveComponent('panel', { states: { pressed: true } }),
    (error) => error.diagnostic.code === 'UNKNOWN_STATE');
});
