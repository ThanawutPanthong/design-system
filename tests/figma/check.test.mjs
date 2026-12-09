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

test('a variant equal to the recipe only differs where a platform adds its own style', () => {
  const report = check([solidMedium]);
  assert.equal(report.checked, 1);
  assert.deepEqual(differences(report), [
    { property: 'shadow', figma: 'none', sdk: '0 0 4 0 #17171a0d', where: ['ios/light'] },
    { property: 'shadow', figma: 'none', sdk: '0 0 4 0 #17171a4d', where: ['ios/dark'] },
  ]);
});

test('reports a different value with both sides and the platforms and modes where it differs', () => {
  const black = { ...solidMedium, label: { ...solidMedium.label, fills: [{ color: '#000000' }], textDecoration: 'UNDERLINE' } };
  const found = differences(check([black])).filter((item) => item.property !== 'shadow');
  assert.deepEqual(found, [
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
  // #0064ff under #0048b7 at 15/255 opacity.
  const light = differences(check([hovered])).find((item) => item.property === 'background' && item.where.includes('web/light'));
  assert.deepEqual(light, { property: 'background', figma: '#0062fb', sdk: '#0064ff', where: ['web/light', 'ios/light', 'android/light'] });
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
  const text = formatReport(check([solidMedium, extraSmall], { ...mapping, StatusBadge: { id: '2:2' } }));
  for (const expected of ['Compared 1 Figma variants', '| shadow | none | 0 0 4 0 #17171a0d | 1: enable | ios/light |',
    'MainButton: size=xs (1 variant)', 'StatusBadge']) {
    assert.ok(text.includes(expected), expected);
  }
});

test('rejects a snapshot or mapping with the wrong shape by path', () => {
  assert.equal(readSnapshot({ MainButton: { id: '1:1', variants: [solidMedium] } }).MainButton.variants.length, 1);
  assert.throws(() => readSnapshot({ MainButton: { id: '1:1', variants: [{ ...solidMedium, padding: [1, 2] }] } }), /MainButton.variants.0.padding/);
  assert.throws(() => readSnapshot({ MainButton: { id: '1:1', variants: [{ ...solidMedium, fills: [{ token: 3 }] }] } }), /MainButton.variants.0.fills.0/);
  assert.equal(readMapping(mapping).MainButton.recipe, 'button');
  assert.throws(() => readMapping({ MainButton: { id: '1:1', props: { size: { md: { states: { hover: 'yes' } } } } } }), /MainButton.props.size.md/);
});
