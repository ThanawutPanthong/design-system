import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compileDesignSystem, formatDiagnostics } from '../../packages/compiler/src/index.ts';
import { nativeAdapter } from '../../packages/native-adapter/src/index.ts';
import { getNativeSlot, resolveNativeRecipe, selectNativeTheme } from '../../packages/native-adapter/src/runtime.ts';
import { muiAdapter } from '../../packages/mui-adapter/src/index.ts';
import visualFixtures from '../../packages/visual-fixtures/fixtures.json' with { type: 'json' };

const reference = readFileSync(new URL('../../configs/design-system.json', import.meta.url), 'utf8');
const request = (platform, options = {}) => ({
  adapter: 'native', platform, versions: { reactNative: '0.85.3' }, architecture: 'new', ...options,
});
const options = { adapters: [nativeAdapter], targets: [request('ios'), request('android')] };

function preset(result, platform) {
  assert.ok(result.ok, formatDiagnostics(result.diagnostics));
  const module = result.files.find(({ path }) => path === `native/${platform}/preset.ts`);
  const text = module.content.split('export const nativePreset = ')[1].replace(/ as const satisfies NativePreset;\s*$/, '');
  return JSON.parse(text);
}

test('lowers the shared config to distinct iOS and Android slots and preserves state and width conditions', () => {
  const result = compileDesignSystem(reference, options);
  assert.ok(result.ok, formatDiagnostics(result.diagnostics));
  assert.deepEqual(result.files, compileDesignSystem(reference, options).files);
  const ios = selectNativeTheme(preset(result, 'ios'), 'system', 'dark');
  const android = selectNativeTheme(preset(result, 'android'), 'system', 'dark');
  assert.equal(ios.name, 'dark');
  assert.equal(android.name, 'dark');
  assert.equal(ios.tokens['semantic.color.surface'].value, 'rgb(18, 23, 41)');
  const press = { states: { pressed: true }, width: 700 };
  const iosButton = resolveNativeRecipe(ios.recipes.button, press);
  const androidButton = resolveNativeRecipe(android.recipes.button, press);
  assert.equal(getNativeSlot(iosButton, 'root', 'view').style.backgroundColor, 'rgb(20, 48, 128)');
  assert.equal(getNativeSlot(iosButton, 'root', 'view').style.paddingHorizontal, 24);
  assert.equal(getNativeSlot(iosButton, 'root', 'view').style.boxShadow[0].blurRadius, 4);
  assert.equal(getNativeSlot(androidButton, 'root', 'view').style.elevation, 2);
  assert.equal(getNativeSlot(androidButton, 'root', 'view').style.boxShadow, undefined);
  assert.equal(getNativeSlot(androidButton, 'root', 'text'), undefined);
  assert.equal(getNativeSlot(iosButton, 'label', 'text').style.fontFamily, 'System');
  assert.equal(getNativeSlot(androidButton, 'label', 'text').style.lineHeight, 24);
  const iosInput = resolveNativeRecipe(ios.recipes.textInput, { states: { focused: true, error: true } });
  assert.equal(getNativeSlot(iosInput, 'outline', 'view').style.borderWidth, 2);
  assert.equal(getNativeSlot(iosInput, 'outline', 'view').style.borderColor, 'rgb(255, 143, 156)');
  assert.equal(getNativeSlot(iosInput, 'container', 'view').style.minHeight, 44);
  const androidInput = resolveNativeRecipe(android.recipes.textInput, { variants: { appearance: 'plain' } });
  assert.equal(getNativeSlot(androidInput, 'container', 'view').style.minHeight, 48);
  assert.equal(getNativeSlot(androidInput, 'outline', 'view').style.borderWidth, undefined);
});

test('diagnoses unsupported units, spaces, states and category violations and uses a compatible fallback', () => {
  const input = JSON.parse(reference);
  const root = input.components.button.base.root;
  root.minWidth = { value: { value: 2, unit: 'rem' }, fallback: { value: 32, unit: 'px' }, required: true };
  root.fontSize = { value: 16, unit: 'px' };
  root.backgroundColor = { colorSpace: 'display-p3', components: [0, 1, 0] };
  input.components.button.states.selected = { root: { opacity: 1 } };
  input.components.button.stateOrder.push('selected');
  const result = compileDesignSystem(JSON.stringify(input), options);
  const theme = selectNativeTheme(preset(result, 'android'));
  assert.equal(getNativeSlot(resolveNativeRecipe(theme.recipes.button), 'root', 'view').style.minWidth, 32);
  assert.ok(result.diagnostics.some(({ code, property }) => code === 'FALLBACK_APPLIED' && property === 'minWidth'));
  assert.ok(result.diagnostics.some(({ code, property }) => code === 'UNSUPPORTED_PROPERTY' && property === 'fontSize'));
  assert.ok(result.diagnostics.some(({ code, state }) => code === 'UNSUPPORTED_COMPONENT_STATE' && state === 'selected'));
  root.minWidth.required = true;
  delete root.minWidth.fallback;
  const rejected = compileDesignSystem(JSON.stringify(input), options);
  assert.equal(rejected.ok, false);
  assert.ok(rejected.diagnostics.some(({ code, property }) => code === 'REQUIRED_PROPERTY_UNSUPPORTED' && property === 'minWidth'));
});

test('lowers the BBL focus style of Button, which an IconButton shows through its empty root', () => {
  const bbl = readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8');
  const result = compileDesignSystem(bbl, options);
  for (const platform of ['ios', 'android']) {
    const { recipes } = selectNativeTheme(preset(result, platform), 'light');
    const root = (name, states) => getNativeSlot(resolveNativeRecipe(recipes[name], { states }), 'root', 'view').style;
    const rest = root('button', {});
    const focused = root('button', { focusVisible: true });
    assert.equal(rest.outlineWidth, undefined, platform);
    assert.equal(focused.outlineWidth, 2, platform);
    assert.notEqual(focused.backgroundColor, rest.backgroundColor, platform);
    for (const property of ['outlineWidth', 'outlineColor', 'backgroundColor']) {
      assert.equal(root('iconButton', { focusVisible: true })[property], undefined, `${platform} ${property}`);
    }
  }
});

test('conditional shadow capabilities use New Architecture and minimum Android API', () => {
  const input = JSON.parse(reference);
  input.components.button.platformOverrides.android.root.shadow = { value: '{semantic.shadow}', required: true };
  const source = JSON.stringify(input);
  const low = compileDesignSystem(source, { adapters: [nativeAdapter], targets: [request('android')] });
  assert.equal(low.ok, false);
  const high = compileDesignSystem(source, {
    adapters: [nativeAdapter],
    targets: [request('android', { versions: { reactNative: '0.85.3', androidMinApi: '28' } })],
  });
  const theme = selectNativeTheme(preset(high, 'android'));
  const button = resolveNativeRecipe(theme.recipes.button);
  assert.equal(getNativeSlot(button, 'root', 'view').style.boxShadow[0].offsetY, 2);
  assert.ok(high.compatibility.some(({ property, classification }) => property === 'shadow' && classification === 'conditional'));
});

test('keeps Native typography, logical directions, width thresholds and reduced-motion timing', () => {
  const input = JSON.parse(reference);
  const button = input.components.button;
  button.base.label.textAlign = 'start';
  button.base.label.fontSize = { value: 20, unit: 'px' };
  button.base.root.transition = '{semantic.transition}';
  button.responsive[0].styles.label = { fontSize: { value: 22, unit: 'px' } };
  input.platformOverrides.android.tokens['primitive.breakpoint.tablet'] = { $value: { value: 720, unit: 'px' } };
  const result = compileDesignSystem(JSON.stringify(input), options);
  const ios = selectNativeTheme(preset(result, 'ios'), 'studioLight');
  const android = selectNativeTheme(preset(result, 'android'), 'system', null);
  assert.equal(android.name, 'light');
  assert.equal(ios.tokens['semantic.color.action'].value, 'rgb(84, 46, 163)');
  const landscape = resolveNativeRecipe(ios.recipes.button, { width: 640, rtl: true, reduceMotion: true });
  assert.equal(getNativeSlot(landscape, 'label', 'text').style.fontSize, 22);
  assert.equal(getNativeSlot(landscape, 'label', 'text').style.lineHeight, 33);
  assert.equal(getNativeSlot(landscape, 'label', 'text').style.textAlign, 'right');
  assert.equal(getNativeSlot(landscape, 'root', 'view').motion.duration, 0);
  const portrait = resolveNativeRecipe(android.recipes.button, { width: 719 });
  assert.equal(getNativeSlot(portrait, 'label', 'text').style.fontSize, 20);
  assert.equal(getNativeSlot(portrait, 'label', 'text').style.lineHeight, 30);
  assert.equal(getNativeSlot(portrait, 'label', 'text').style.textAlign, 'left');
  assert.equal(getNativeSlot(portrait, 'root', 'view').motion.duration, 150);
  assert.throws(() => selectNativeTheme(preset(result, 'ios'), 'missing'), /Unknown Native theme/);
  assert.throws(() => resolveNativeRecipe(ios.recipes.button, { width: -1 }), /finite and non-negative/);
});

test('only includes hover rules for a declared Native pointer capability', () => {
  const input = JSON.parse(reference);
  input.components.button.states.hover = { root: { opacity: 0.73 } };
  const source = JSON.stringify(input);
  const settings = {
    adapters: [nativeAdapter],
    targets: [request('ios', { deviceFeatures: ['pointer'] }), request('android')],
  };
  const result = compileDesignSystem(source, settings);
  const render = (platform, states) => {
    const theme = selectNativeTheme(preset(result, platform));
    return getNativeSlot(resolveNativeRecipe(theme.recipes.button, { states }), 'root', 'view').style;
  };
  assert.equal(render('ios', { hover: true }).opacity, 0.73);
  assert.equal(render('android', { hover: true }).opacity, undefined);
  assert.equal(render('ios', { pressed: true, disabled: true }).backgroundColor, 'rgb(27, 66, 166)');
  assert.equal(render('ios', { pressed: true, disabled: true }).opacity, 0.58);
});

test('production Web and Native adapters can compile the same design identity together', () => {
  const both = compileDesignSystem(reference, {
    adapters: [nativeAdapter, muiAdapter],
    targets: [request('android'), { adapter: 'mui', platform: 'web', versions: { mui: '9.6.0' } }],
  });
  assert.equal(both.ok, true, formatDiagnostics(both.diagnostics));
  const nativeOnly = compileDesignSystem(reference, options);
  assert.equal(both.metadata.configurationHash, nativeOnly.metadata.configurationHash);
  const web = both.files.find(({ path }) => path === 'web/preset.ts');
  const android = both.files.find(({ path }) => path === 'native/android/preset.ts');
  assert.ok(web && android);
  assert.doesNotMatch(android.content, /MuiButton|MuiTextField|emotion/);
  const mode = selectNativeTheme(preset(both, 'android'), 'studioLight');
  assert.ok(web.content.includes(mode.tokens['semantic.color.action'].value));
});

test('iOS and Android style values match the shared visual fixtures', () => {
  const result = compileDesignSystem(reference, options);
  const { expected } = visualFixtures;
  const rgb = (channels) => `rgb(${channels.join(', ')})`;

  for (const [platform, minHeight] of [['ios', expected.input.iosHeight], ['android', expected.input.androidHeight]]) {
    const profile = preset(result, platform);
    for (const mode of ['light', 'dark']) {
      const { tokens, recipes } = selectNativeTheme(profile, mode);
      assert.equal(tokens['semantic.color.surface'].value, rgb(expected[mode].surface));
      const button = (settings) => getNativeSlot(resolveNativeRecipe(recipes.button, settings), 'root', 'view').style;
      const fill = button({ width: 390 });
      assert.equal(fill.backgroundColor, rgb(expected.button.action));
      assert.equal(fill.borderRadius, expected.button.borderRadius);
      assert.equal(fill.minHeight, expected.button.minHeight);
      assert.equal(fill.paddingHorizontal, expected.button.inlinePadding.compact);
      assert.equal(button({ width: 1024 }).paddingHorizontal, expected.button.inlinePadding.wide);
      assert.equal(button({ states: { pressed: true } }).backgroundColor, rgb(expected.button.pressed));
      assert.equal(button({ states: { disabled: true } }).opacity, expected.button.disabledOpacity);
      const outlined = button({ variants: { appearance: 'outline' } });
      assert.equal(outlined.borderWidth, 1);
      assert.equal(outlined.borderColor, rgb(expected[mode].border));
      const label = getNativeSlot(resolveNativeRecipe(recipes.button), 'label', 'text').style;
      assert.equal(label.fontSize, expected.button.fontSize);

      const focused = resolveNativeRecipe(recipes.textInput, { states: { focused: true } });
      assert.equal(getNativeSlot(focused, 'outline', 'view').style.borderColor, rgb(expected[mode].focus));
      assert.equal(getNativeSlot(focused, 'container', 'view').style.minHeight, minHeight);
      const invalid = resolveNativeRecipe(recipes.textInput, { states: { focused: true, error: true } });
      const outline = getNativeSlot(invalid, 'outline', 'view').style;
      assert.equal(outline.borderColor, rgb(expected[mode].error));
      assert.equal(outline.borderWidth, expected.input.focusedInvalidBorderWidth);
    }
  }
});

test('lowers foundation recipes to category-correct Native slots and keeps platform theme selection', () => {
  const input = JSON.parse(reference);
  input.components.image.base.root.outlineWidth = { value: 1, unit: 'px' };
  const compiled = compileDesignSystem(JSON.stringify(input), options);
  for (const platform of ['ios', 'android']) {
    const { recipes } = selectNativeTheme(preset(compiled, platform), 'dark');
    const root = (recipe, kind, settings) => getNativeSlot(resolveNativeRecipe(recipe, settings), 'root', kind)?.style;
    assert.equal(root(recipes.view, 'view', { variants: { appearance: 'surface' } }).backgroundColor, 'rgb(18, 23, 41)');
    assert.equal(root(recipes.text, 'text', { variants: { variant: 'eyebrow' } }).fontSize, 14);
    assert.equal(root(recipes.pressable, 'view', { states: { pressed: true, disabled: true } }).opacity, 0.58);
    assert.equal(root(recipes.stack, 'view', { variants: { axis: 'horizontal' } }).flexDirection, 'row');
    const divider = root(recipes.divider, 'view', { variants: { axis: 'vertical' } });
    assert.deepEqual(divider, { backgroundColor: 'rgb(166, 179, 201)', width: 1 });
    const image = root(recipes.image, 'image', { variants: { appearance: 'rounded' } });
    assert.deepEqual(image, { borderRadius: 8 });
    assert.equal(getNativeSlot(resolveNativeRecipe(recipes.image), 'root', 'text'), undefined);
    const scroll = resolveNativeRecipe(recipes.scrollView, { variants: { appearance: 'padded' } });
    assert.deepEqual(getNativeSlot(scroll, 'content', 'view').style, { padding: 16 });
  }
  assert.ok(compiled.diagnostics.some(({ code, component, property }) =>
    code === 'UNSUPPORTED_PROPERTY' && component === 'image' && property === 'outlineWidth'));
});

test('projects interactive slots and reports unsupported native Switch geometry', () => {
  const input = JSON.parse(reference);
  input.components.switch.base.track.width = { value: 42, unit: 'px' };
  const compiled = compileDesignSystem(JSON.stringify(input), options);
  for (const platform of ['ios', 'android']) {
    const { recipes } = selectNativeTheme(preset(compiled, platform));
    const icon = resolveNativeRecipe(recipes.iconButton, { variants: { size: 'large' }, states: { pressed: true } });
    assert.equal(getNativeSlot(icon, 'root', 'view').style.minWidth, 56);
    assert.equal(getNativeSlot(icon, 'icon', 'view').foregroundColor, 'rgb(27, 66, 166)');
    const enabled = resolveNativeRecipe(recipes.switch, { states: { checked: true } });
    assert.equal(getNativeSlot(enabled, 'track', 'view').foregroundColor, 'rgb(27, 66, 166)');
    assert.equal(getNativeSlot(enabled, 'track', 'view').style.width, undefined);
    const mixed = resolveNativeRecipe(recipes.checkbox, { states: { indeterminate: true, pressed: true, disabled: true } });
    assert.equal(getNativeSlot(mixed, 'indicator', 'view').style.backgroundColor, 'rgb(27, 66, 166)');
    assert.equal(getNativeSlot(mixed, 'root', 'view').style.opacity, 0.58);
    const radio = resolveNativeRecipe(recipes.radio, { states: { selected: true } });
    assert.equal(getNativeSlot(radio, 'mark', 'view').style.borderRadius, 6);
    const search = resolveNativeRecipe(recipes.searchInput);
    assert.equal(getNativeSlot(search, 'clearLabel', 'text').style.fontSize, 22);
    assert.equal(getNativeSlot(search, 'container', 'view').style.minHeight, 48);
  }
  assert.ok(compiled.diagnostics.some(({ code, component, property }) =>
    code === 'UNSUPPORTED_PROPERTY' && component === 'switch' && property === 'width'));
});

test('lowers textDecoration to the Native textDecorationLine of a text slot', () => {
  const input = JSON.parse(reference);
  input.components.button.base.label.textDecoration = 'underline';
  const ios = selectNativeTheme(preset(compileDesignSystem(JSON.stringify(input), options), 'ios'), 'light');
  assert.equal(getNativeSlot(resolveNativeRecipe(ios.recipes.button, {}), 'label', 'text').style.textDecorationLine, 'underline');
});
