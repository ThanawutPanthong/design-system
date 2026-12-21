import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildSections, buttonProps, iconButtonProps, tokenCss, tokenGroups, typographyCss } from '../../apps/figma-showcase/showcase.ts';

const read = (path) => JSON.parse(readFileSync(new URL(`../../packages/figma-tokens/${path}`, import.meta.url), 'utf8'));
const snapshot = read('snapshot/components.json');
const mapping = read('figma-components.json');
const sections = buildSections(snapshot, mapping);
const section = (name) => sections.find((item) => item.name === name);

// Until ADR 0020 removes apps/figma-showcase, Storybook has a copy of this file.
test('Storybook lays out Tokens and Figma variants with the same code', () => {
  const code = (app) => readFileSync(new URL(`../../apps/${app}`, import.meta.url), 'utf8');
  assert.equal(code('storybook/stories/showcase.ts'), code('figma-showcase/showcase.ts'));
});

test('lays out each Figma component set like Figma, one row per variant and one column per state', () => {
  const button = section('MainButton');
  assert.deepEqual(button.columns, ['enable', 'hovered', 'pressed', 'focused', 'disable']);
  assert.equal(button.rows.length, snapshot.MainButton.variants.length / 5);
  assert.ok(button.rows.every((row) => row.cells.length === 5));
  assert.deepEqual(sections.map((item) => item.name), Object.keys(mapping));
  // A layered mapping renders the component of its last recipe.
  assert.deepEqual([section('MainButton').recipe, section('IconButton').recipe], ['button', 'iconButton']);
});

test('marks every cell with what the SDK can show on Web', () => {
  const cells = (name) => section(name).rows.flatMap((row) => row.cells);
  const primary = cells('MainButton').find((cell) => cell.label === 'primary filled md' && cell.state === 'pressed');
  assert.deepEqual(primary.sdk, { variants: { intent: 'primary', appearance: 'solid', size: 'medium' }, states: { pressed: true } });
  const extraSmall = cells('MainButton').find((cell) => cell.label === 'primary filled xs');
  assert.deepEqual(extraSmall.sdk.variants, { intent: 'primary', appearance: 'solid', size: 'xsmall' });
  const inverse = cells('MainButton').find((cell) => cell.label === 'secondary ghost md isInverse' && cell.state === 'enable');
  assert.deepEqual(inverse.sdk.variants, { intent: 'neutralInverse', appearance: 'ghost', size: 'medium' });
  const link = cells('MainButton').find((cell) => cell.label === 'primary linkText md');
  assert.deepEqual(link.sdk.variants, { intent: 'primary', appearance: 'link', size: 'medium' });
  const inline = cells('IconButton').find((cell) => cell.label === 'primary inLine md');
  assert.deepEqual([inline.sdk, inline.reason], [undefined, 'style=inLine is not in the SDK']);
  const icon = cells('IconButton').find((cell) => cell.label === 'primary outlined sm' && cell.state === 'enable');
  assert.deepEqual(icon.sdk, { variants: { intent: 'primary', appearance: 'outline', size: 'small' }, states: {} });
  assert.equal(cells('StatusBadge').length, snapshot.StatusBadge.variants.length);
  assert.ok(cells('StatusBadge').every((cell) => cell.reason === 'No SDK component'));
  assert.ok(cells('Checkbox').every((cell) => cell.reason === 'Not mapped to Figma yet'));
  assert.ok(cells('MainButton').every((cell) => typeof cell.figmaId === 'string' && cell.figmaId.length > 0));
  assert.ok(section('MainButton').rows.some((row) => row.label === 'primary filled lg isInverse'));
  assert.equal(primary.icon, Boolean(snapshot.MainButton.variants.find((variant) => variant.id === primary.figmaId).icon));
});

test('turns a recipe selection into MUI Button props, and says when a state needs a pointer', () => {
  assert.deepEqual(buttonProps({ variants: { appearance: 'outline', intent: 'neutral', size: 'small' }, states: { disabled: true } }),
    { props: { variant: 'outlined', color: 'inherit', size: 'small', disabled: true } });
  assert.deepEqual(buttonProps({ variants: { appearance: 'solid' }, states: { focusVisible: true } }),
    { props: { variant: 'contained', color: 'primary', className: 'Mui-focusVisible' } });
  assert.deepEqual(buttonProps({ variants: { appearance: 'ghost' }, states: { hover: true } }),
    { props: { variant: 'text', color: 'primary' }, hint: 'Hover to see' });
  assert.deepEqual(buttonProps({ states: { pressed: true } }), { props: { variant: 'contained', color: 'primary' }, hint: 'Press to see' });
  assert.deepEqual(buttonProps({ variants: { intent: 'negative' } }), { props: { variant: 'contained', color: 'error' } });
  assert.deepEqual(buttonProps({ variants: { appearance: 'link' } }), { props: { variant: 'link', color: 'primary' } });
  assert.deepEqual(buttonProps({ variants: { intent: 'neutralInverse' } }), { props: { variant: 'contained', color: 'neutralInverse' } });
});

test('turns a recipe selection into MUI IconButton props, with data-appearance for solid and outline', () => {
  assert.deepEqual(iconButtonProps({ variants: { appearance: 'solid', intent: 'neutral', size: 'large' }, states: { disabled: true } }),
    { props: { 'data-appearance': 'solid', color: 'inherit', size: 'large', disabled: true } });
  assert.deepEqual(iconButtonProps({ variants: { appearance: 'ghost' }, states: { pressed: true } }), { props: { color: 'primary' }, hint: 'Press to see' });
  assert.deepEqual(iconButtonProps({ variants: { intent: 'negative' } }), { props: { color: 'error' } });
});

test('turns token values into CSS', () => {
  assert.equal(tokenCss({ colorSpace: 'srgb', components: [0, 0.3922, 1] }), 'rgb(0 100 255)');
  assert.equal(tokenCss({ colorSpace: 'srgb', components: [0, 0, 0], alpha: 0.5 }), 'rgb(0 0 0 / 0.5)');
  assert.equal(tokenCss({ value: 8, unit: 'px' }), '8px');
  assert.equal(tokenCss([{ color: { colorSpace: 'srgb', components: [0, 0, 0], alpha: 0.05 }, offsetX: { value: 0, unit: 'px' },
    offsetY: { value: 8, unit: 'px' }, blur: { value: 14, unit: 'px' }, spread: { value: 0, unit: 'px' } }]), '0px 8px 14px 0px rgb(0 0 0 / 0.05)');
  assert.equal(tokenCss('anything else'), undefined);
});

test('turns a typography token into CSS text styles', () => {
  assert.deepEqual(typographyCss({ fontFamily: ['BBL Sans', 'sans-serif'], fontSize: { value: 16, unit: 'px' }, fontWeight: 500,
    lineHeight: 1.375, letterSpacing: { value: 0, unit: 'px' } }),
  { fontFamily: '"BBL Sans", sans-serif', fontSize: '16px', fontWeight: 500, lineHeight: 1.375, letterSpacing: '0px' });
  assert.equal(typographyCss({ value: 8, unit: 'px' }), undefined);
});

test('lists each Token once with its value in every Theme mode, grouped like the Token page', () => {
  const blue = { colorSpace: 'srgb', components: [0, 0, 1] };
  const white = { colorSpace: 'srgb', components: [1, 1, 1] };
  const light = {
    'semantic.semanticColor.text.primary': blue,
    'component.componentColor.button.fill': white,
    'component.button.minHeight': { value: 44, unit: 'px' },
    'semantic.radius.small': { value: 4, unit: 'px' },
    'semantic.typography.body': { fontSize: { value: 16, unit: 'px' } },
    'semantic.typography.notText': { value: 1, unit: 'px' },
    'semantic.elevation.low': [],
    'primitive.blue.500': blue,
  };
  const dark = { ...light, 'semantic.semanticColor.text.primary': white };
  assert.deepEqual(tokenGroups([{ name: 'light', tokens: light }, { name: 'dark', tokens: dark }]), [
    { title: 'Colors', kind: 'color', rows: [
      { path: 'semantic.semanticColor.text.primary', name: 'text.primary', values: [blue, white] },
      { path: 'component.componentColor.button.fill', name: 'componentColor.button.fill', values: [white, white] },
    ] },
    { title: 'Typography', kind: 'typography', rows: [
      { path: 'semantic.typography.body', name: 'body', values: [light['semantic.typography.body'], light['semantic.typography.body']] },
    ] },
    { title: 'Spacing, radius and action sizes', kind: 'size', rows: [
      { path: 'semantic.radius.small', name: 'radius.small', values: [{ value: 4, unit: 'px' }, { value: 4, unit: 'px' }] },
    ] },
    { title: 'Elevation', kind: 'shadow', rows: [
      { path: 'semantic.elevation.low', name: 'elevation.low', values: [[], []] },
    ] },
  ]);
});
