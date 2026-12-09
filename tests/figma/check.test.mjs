import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createDesignSystemEngine } from '../../packages/core/src/index.ts';
import { checkComponents, formatReport, readMapping, readSnapshot } from '../../scripts/figma-check.ts';

const config = JSON.parse(readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8'));
const { engine } = createDesignSystemEngine(config);

const token = (path, color) => ({ token: `semantic.semanticColor.${path}`, color });
// A Figma MainButton variant whose values equal the BBL medium solid primary button.
const solidMedium = {
  props: { style: 'filled', size: 'md', state: 'enable' },
  height: 44, minHeight: 44, radius: 10, padding: [10, 16, 10, 16], gap: 6, opacity: 1,
  fills: [token('surface.action.actionPrimary', '#0064ff')], strokes: [], effects: [],
  label: {
    textStyle: 'Label/Medium (M)', fontSize: 16, fontWeight: 500, lineHeight: 22, letterSpacing: 0,
    textDecoration: 'NONE', textCase: 'ORIGINAL', fills: [token('content.action.onActionPrimary', '#ffffff')],
  },
};
const mapping = {
  MainButton: {
    id: '1:1',
    recipe: 'button',
    props: {
      style: { filled: { variants: { appearance: 'solid' } } },
      size: { md: { variants: { size: 'medium' } } },
      state: { enable: {}, hovered: { states: { hover: true } } },
    },
  },
};
const check = (variants, map = mapping) => checkComponents({ MainButton: { id: '1:1', variants } }, map, engine);
const differences = (report) => report.findings.map(({ property, figma, sdk, where }) => ({ property, figma, sdk, where }));

test('a variant equal to the recipe has no differences on any platform or mode', () => {
  const report = check([solidMedium]);
  assert.equal(report.checked, 1);
  assert.deepEqual(differences(report), []);
});

test('lists only the platforms and modes where a value differs', () => {
  // A literal light color matches the light theme and differs in dark.
  const literal = { ...solidMedium, fills: [{ color: '#0064ff' }] };
  assert.deepEqual(differences(check([literal])), [{ property: 'background', figma: '#0064ff', sdk: '#357ef8', where: ['web/dark', 'ios/dark', 'android/dark'] }]);
});

test('reports a different value with both sides and the platforms and modes where it differs', () => {
  const black = { ...solidMedium, label: { ...solidMedium.label, fills: [{ color: '#000000' }], textDecoration: 'UNDERLINE' } };
  assert.deepEqual(differences(check([black])), [
    { property: 'label.color', figma: '#000000', sdk: '#ffffff', where: ['all'] },
    { property: 'label.textDecoration', figma: 'UNDERLINE', sdk: 'NONE', where: ['all'] },
  ]);
});

test('blends the Figma state overlay before comparing the background', () => {
  const hovered = {
    ...solidMedium,
    props: { ...solidMedium.props, state: 'hovered' },
    fills: [...solidMedium.fills, token('overlaySurface.action.actionPrimaryHovered', '#0048b70f')],
  };
  assert.deepEqual(differences(check([hovered])), []);
  // The pressed overlay is darker, so the blend differs from the hovered recipe color.
  const pressedOverlay = { ...hovered, fills: [...solidMedium.fills, token('overlaySurface.action.actionPrimaryPressed', '#0048b71a')] };
  const light = differences(check([pressedOverlay])).find((item) => item.where.includes('web/light'));
  assert.deepEqual(light, { property: 'background', figma: '#0061f8', sdk: '#0062fb', where: ['web/light', 'ios/light', 'android/light'] });
});

test('counts Figma variants the mapping leaves out and rejects a prop it does not know', () => {
  const extraSmall = { ...solidMedium, props: { ...solidMedium.props, size: 'xs' } };
  const report = check([solidMedium, extraSmall, extraSmall]);
  assert.equal(report.checked, 1);
  assert.deepEqual(report.missing, [{ component: 'MainButton', prop: 'size', value: 'xs', count: 2 }]);
  assert.throws(() => check([{ ...solidMedium, props: { ...solidMedium.props, isLoading: 'true' } }]), /MainButton.*isLoading/);
});

test('lists Figma components without a recipe and recipes without a mapping', () => {
  const report = check([solidMedium], { ...mapping, StatusBadge: { id: '2:2' }, IconButton: { id: '3:3', recipe: 'iconButton' } });
  assert.deepEqual(report.noRecipe, ['StatusBadge']);
  assert.deepEqual(report.notMapped, ['IconButton']);
  assert.throws(() => check([solidMedium], { MainButton: { ...mapping.MainButton, recipe: 'missingRecipe' } }), /missingRecipe/);
});

test('a mapped component missing from the snapshot asks for a new fetch', () => {
  assert.throws(() => checkComponents({}, mapping, engine), /MainButton.*fetch:figma/);
});

test('the report lists every section', () => {
  const extraSmall = { ...solidMedium, props: { ...solidMedium.props, size: 'xs' } };
  const black = { ...solidMedium, label: { ...solidMedium.label, fills: [{ color: '#000000' }] } };
  const text = formatReport(check([black, extraSmall], { ...mapping, StatusBadge: { id: '2:2' } }));
  for (const expected of ['Compared 1 Figma variants', '| label.color | #000000 | #ffffff | 1: enable | all |',
    'MainButton: size=xs (1 variant)', 'StatusBadge']) {
    assert.ok(text.includes(expected), expected);
  }
});

test('compares the label underline, and skips the radius of a variant that draws nothing', () => {
  const underlined = { ...solidMedium, label: { ...solidMedium.label, textDecoration: 'UNDERLINE' } };
  assert.deepEqual(differences(check([underlined])).map(({ property }) => property), ['label.textDecoration']);
  // A Figma radius on a variant with no fill, stroke or effect changes nothing on screen.
  const bare = { ...solidMedium, radius: 0, fills: [], label: { ...solidMedium.label, fills: [{ color: '#ffffff' }] } };
  assert.deepEqual([...new Set(differences(check([bare])).map(({ property }) => property))], ['background']);
});

test('names a variant with a true boolean prop by the prop and leaves a false one out', () => {
  const withNegative = {
    MainButton: { ...mapping.MainButton, props: { ...mapping.MainButton.props, isNegative: { false: {}, true: {} } } },
  };
  const black = { ...solidMedium, label: { ...solidMedium.label, fills: [{ color: '#000000' }] } };
  const names = (isNegative) => check([{ ...black, props: { ...black.props, isNegative } }], withNegative).findings[0].variants;
  assert.deepEqual(names('true'), ['enable isNegative']);
  assert.deepEqual(names('false'), ['enable']);
});

test('a mapping value can build on the option an earlier prop chose', () => {
  const inverse = {
    MainButton: {
      ...mapping.MainButton,
      props: {
        hierarchy: { primary: { variants: { intent: 'primary' } } },
        ...mapping.MainButton.props,
        isInverse: { true: { variants: { intent: '{intent}Shadow' } } },
      },
    },
  };
  const variant = { ...solidMedium, props: { hierarchy: 'primary', ...solidMedium.props, isInverse: 'true' } };
  // No recipe has a primaryShadow intent, so the error shows the expanded value.
  assert.throws(() => check([variant], inverse), /intent=primaryShadow/);
  const unknown = { MainButton: { ...inverse.MainButton, props: { ...inverse.MainButton.props, isInverse: { true: { variants: { intent: '{tone}Inverse' } } } } } };
  assert.throws(() => check([variant], unknown), /MainButton.*\{tone\}/);
});

test('rejects a snapshot or mapping with the wrong shape by path', () => {
  assert.equal(readSnapshot({ MainButton: { id: '1:1', variants: [solidMedium] } }).MainButton.variants.length, 1);
  assert.throws(() => readSnapshot({ MainButton: { id: '1:1', variants: [{ ...solidMedium, padding: [1, 2] }] } }), /MainButton.variants.0.padding/);
  assert.throws(() => readSnapshot({ MainButton: { id: '1:1', variants: [{ ...solidMedium, fills: [{ token: 3 }] }] } }), /MainButton.variants.0.fills.0/);
  assert.equal(readMapping(mapping).MainButton.recipe, 'button');
  assert.throws(() => readMapping({ MainButton: { id: '1:1', props: { size: { md: { states: { hover: 'yes' } } } } } }), /MainButton.props.size.md/);
});

test('the BBL MainButton and IconButton match Figma apart from the focus ring and disabled colors', () => {
  const read = (path) => JSON.parse(readFileSync(new URL(`../../packages/figma-tokens/${path}`, import.meta.url), 'utf8'));
  const report = checkComponents(readSnapshot(read('snapshot/components.json')), readMapping(read('figma-components.json')), engine);
  // Kept on purpose until the designer decides: a visible keyboard focus ring, and opacity for disabled buttons.
  const open = report.findings.filter((item) => ['MainButton', 'IconButton'].includes(item.component) && item.property !== 'focusRing'
    && !item.variants.every((name) => name.split(' ').includes('disable')));
  assert.deepEqual(open.map(({ component, property, figma, sdk, variants, where }) =>
    `${component} ${property} ${figma} → ${sdk} (${variants[0]}, ${where.join(' ')})`), []);
  assert.deepEqual(report.missing.filter(({ component, prop }) => prop === 'isNegative' || prop === 'size' || prop === 'isInverse'
    || (component === 'MainButton' && prop === 'style')), []);
});

// Layered recipes use the stable reference config, so later BBL design changes do not break them.
const reference = createDesignSystemEngine(JSON.parse(readFileSync(new URL('../../configs/design-system.json', import.meta.url), 'utf8'))).engine;
const tokenPx = (path) => reference.resolveToken(path).value.value;
const iconMapping = (recipe) => ({
  IconButton: {
    id: '3:3', recipe, platforms: ['android'],
    props: {
      style: { filled: { variants: { appearance: 'solid' } } },
      size: { md: { variants: { size: 'medium' } } },
      state: { enable: {}, hovered: { states: { hover: true } } },
    },
  },
});
// Equal to the Native IconButton, which applies the iconButton root over the button root.
const nativeIcon = {
  props: { style: 'filled', size: 'md', state: 'enable' },
  height: 48, minHeight: 48, radius: tokenPx('component.button.radius'),
  padding: [tokenPx('primitive.spacing.small'), 0, tokenPx('primitive.spacing.small'), 0], gap: tokenPx('primitive.spacing.small'),
  opacity: 1, fills: [{ token: 'semantic.color.action' }], strokes: [], effects: [], icon: { fills: [{ token: 'semantic.color.text' }] },
};
const checkIcon = (variants, recipe = ['button', 'iconButton']) =>
  checkComponents({ IconButton: { id: '3:3', variants } }, iconMapping(recipe), reference);

test('layers recipes like the Native IconButton and skips the variants and states a recipe lacks', () => {
  const hovered = { ...nativeIcon, props: { ...nativeIcon.props, state: 'hovered' } };
  const report = checkIcon([nativeIcon, hovered]);
  assert.equal(report.checked, 2);
  // Only the enabled variant equals the reference. The hovered one just has to resolve.
  assert.deepEqual(report.findings.filter((finding) => finding.variants.includes('enable')), []);
  const buttonOnly = differences(checkIcon([nativeIcon], 'button')).map((item) => item.property);
  assert.ok(buttonOnly.includes('paddingInline'), buttonOnly.join());
});

test('compares only the listed platforms and the icon color where the recipe has an icon slot', () => {
  const black = { ...nativeIcon, icon: { fills: [{ color: '#000000' }] } };
  // The reference iOS button has a shadow, so a missing shadow difference shows iOS was left out.
  const found = differences(checkIcon([black]));
  assert.deepEqual([...new Set(found.map((item) => `${item.property} ${item.figma}`))], ['icon.color #000000']);
  assert.deepEqual(found.flatMap((item) => item.where).sort(), ['android/dark', 'android/light', 'android/studioLight']);
  const everywhere = { IconButton: { ...iconMapping(['button', 'iconButton']).IconButton, platforms: undefined } };
  const shadows = differences(checkComponents({ IconButton: { id: '3:3', variants: [nativeIcon] } }, everywhere, reference))
    .filter((item) => item.property === 'shadow');
  assert.ok(shadows.length > 0 && shadows.every((item) => item.where.every((where) => where.startsWith('ios/'))));
  const withIcon = { ...solidMedium, icon: { fills: [{ color: '#000000' }] } };
  assert.equal(differences(check([withIcon])).some((item) => item.property === 'icon.color'), false);
});
