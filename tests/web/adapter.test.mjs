import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compileDesignSystem, formatDiagnostics } from '../../packages/compiler/src/index.ts';
import { muiAdapter } from '../../packages/mui-adapter/src/index.ts';

const source = readFileSync(new URL('../../configs/design-system.json', import.meta.url), 'utf8');
const target = { adapters: [muiAdapter], targets: [{ adapter: 'mui', platform: 'web', versions: { mui: '9.6.0' } }] };

function preset(result) {
  assert.equal(result.ok, true, formatDiagnostics(result.diagnostics));
  const file = result.files.find(({ path }) => path === 'web/preset.ts');
  return JSON.parse(file.content.split('export const webPreset = ')[1].replace(/ as const;\s*$/, ''));
}

test('MUI lowering resolves Web token values and emits typed augmentation', () => {
  const first = compileDesignSystem(source, target);
  assert.deepEqual(first.files, compileDesignSystem(source, target).files);
  const { modes, systemModes } = preset(first);
  assert.deepEqual(systemModes, { light: 'light', dark: 'dark' });
  assert.equal(modes.light.palette.primary.main, 'rgb(27, 66, 166)');
  assert.equal(modes.studioLight.palette.primary.main, 'rgb(84, 46, 163)');
  assert.equal(modes.dark.palette.background.default, 'rgb(18, 23, 41)');
  assert.equal(modes.light.spacing.scale['2'], '16px');
  assert.equal(modes.light.shape.borderRadius, 8);
  assert.equal(modes.light.breakpoints.values.tablet, 640);
  assert.equal(modes.light.typography.eyebrow.fontSize, '14px');
  // A typography token has no letter case, so MUI's uppercase button and overline text does not apply.
  assert.equal(modes.light.typography.eyebrow.textTransform, 'none');
  assert.equal(modes.light.transitions.duration.standard, 150);
  assert.match(modes.light.shadows['1'], /2px 4px/);
  const augmentation = first.files.find(({ path }) => path === 'web/augmentation.ts').content;
  assert.match(augmentation, /"tablet": true/);
  assert.match(augmentation, /"eyebrow": true/);
  assert.ok(first.files.every(({ path }) => !path.startsWith('native/')));
});

test('recipe rules keep default MUI props, zero-specificity predicates and ordered CSS', () => {
  const { light } = preset(compileDesignSystem(source, target)).modes;
  // The recipe owns the Button shadow, so MUI's own elevation is off unless an app turns it back on.
  assert.deepEqual(light.components.MuiButton.defaultProps, { color: 'primary', size: 'medium', variant: 'contained', disableElevation: true });
  assert.deepEqual(light.components.MuiTextField.defaultProps, { variant: 'outlined' });
  const button = light.components.MuiButton.rules;
  assert.ok(button.some((rule) => rule['@media (min-width: 640px)']?.['&']?.paddingInline === '24px'));
  const inputRules = light.components.MuiTextField.rules;
  const compound = inputRules.findIndex((rule) => Object.entries(rule).some(([selector, style]) =>
    selector.includes('.Mui-focused') && selector.includes('.Mui-error') && style.borderWidth === '2px'));
  const error = inputRules.findIndex((rule) => Object.entries(rule).some(([selector, style]) =>
    selector.includes('.Mui-error') && style.borderColor));
  assert.ok(error >= 0 && compound > error);
});

test('MUI reports unsupported recipe requirements and system global differences', () => {
  const input = JSON.parse(source);
  input.components.textInput.base.leadingIcon = { color: { value: '{semantic.color.action}', required: true } };
  const unsupported = compileDesignSystem(JSON.stringify(input), target);
  assert.equal(unsupported.ok, false);
  assert.ok(unsupported.diagnostics.some(({ code, slot }) => code === 'REQUIRED_CAPABILITY_UNSUPPORTED' && slot === 'leadingIcon'));
  delete input.components.textInput.base.leadingIcon;
  input.themes.modes.dark.overrides['primitive.radius'] = { $value: { value: 12, unit: 'px' } };
  const differs = compileDesignSystem(JSON.stringify(input), target);
  assert.equal(differs.ok, true);
  assert.ok(differs.diagnostics.some(({ code }) => code === 'MUI_SYSTEM_GLOBAL_VALUES'));
  assert.equal(preset(differs).modes.dark.shape.borderRadius, 12);
});

test('the loading indicator rule reaches the indicator inside MUI\'s loading wrapper', () => {
  const { light } = preset(compileDesignSystem(source, target)).modes;
  const selectors = light.components.MuiButton.rules.flatMap((rule) => Object.keys(rule));
  assert.ok(selectors.some((selector) => selector.endsWith(' > :where(.MuiButton-loadingWrapper) > :where(.MuiButton-loadingIndicator)')), selectors.join('\n'));
});

test('the last rules keep what MUI does for loading content and the standard label', () => {
  const bbl = readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8');
  for (const config of [source, bbl]) {
    const { MuiButton, MuiIconButton, MuiTextField } = preset(compileDesignSystem(config, target)).modes.light.components;
    // Only the centered spinner covers the label. At the start or end the label stays visible.
    assert.deepEqual(MuiButton.rules.at(-1), { '&:where(.MuiButton-loadingPositionCenter)': { color: 'transparent' } });
    assert.deepEqual(MuiIconButton.rules.at(-1), { '&:where(.MuiIconButton-loading)': { color: 'transparent' } });
    assert.deepEqual(MuiTextField.rules.at(-1), { '& > :where(.MuiInputLabel-standard)': { zIndex: 1 } });
  }
});

test('IconButton maps to MuiIconButton, and data-appearance picks a style because MUI IconButton has no variant', () => {
  const bbl = readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8');
  const { light } = preset(compileDesignSystem(bbl, target)).modes;
  const icon = light.components.MuiIconButton;
  assert.deepEqual(icon.defaultProps, { color: 'primary', size: 'medium' });
  const selectors = icon.rules.flatMap((rule) => Object.keys(rule));
  assert.ok(selectors.some((selector) => selector.includes(':where([data-appearance="solid"])')), selectors.join('\n'));
  assert.ok(selectors.some((selector) => selector.includes(':where([data-appearance="outline"])')));
  assert.ok(selectors.some((selector) => selector.includes(':where(.MuiIconButton-sizeSmall)')));
});

test('the negative intent styles MUI color="error", and base colors reach it', () => {
  const bbl = readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8');
  const { light } = preset(compileDesignSystem(bbl, target)).modes;
  for (const [key, prefix] of [['MuiButton', 'MuiButton'], ['MuiIconButton', 'MuiIconButton']]) {
    const selectors = light.components[key].rules.flatMap((rule) => Object.keys(rule));
    assert.ok(selectors.some((selector) => selector.includes(`:where(.${prefix}-colorError)`)), `${key}\n${selectors.join('\n')}`);
    assert.ok(selectors.some((selector) => selector.includes(`.${prefix}-colorPrimary,.${prefix}-colorInherit,.${prefix}-colorError`)), key);
  }
  // A recipe without a negative intent leaves color="error" on MUI's palette.
  const reference = preset(compileDesignSystem(source, target)).modes.light.components.MuiButton;
  assert.ok(reference.rules.flatMap((rule) => Object.keys(rule)).every((selector) => !selector.includes('colorError')));
});

test('the xsmall size styles MUI size="xsmall", and the augmentation adds it only when a recipe styles it', () => {
  const bbl = compileDesignSystem(readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8'), target);
  const { light } = preset(bbl).modes;
  for (const key of ['MuiButton', 'MuiIconButton']) {
    const selectors = light.components[key].rules.flatMap((rule) => Object.keys(rule));
    assert.ok(selectors.some((selector) => selector.includes(`:where(.${key}-sizeXsmall)`)), key);
  }
  const augmentation = (result) => result.files.find(({ path }) => path === 'web/augmentation.ts').content;
  assert.match(augmentation(bbl), /interface ButtonPropsSizeOverrides \{\n    "xsmall": true;\n  \}/);
  assert.match(augmentation(bbl), /interface IconButtonPropsSizeOverrides \{\n    "xsmall": true;\n  \}/);
  assert.doesNotMatch(augmentation(compileDesignSystem(source, target)), /xsmall/);
});

test('the inverse intents style custom MUI colors, which the augmentation adds only when a recipe styles them', () => {
  const bbl = compileDesignSystem(readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8'), target);
  const { light } = preset(bbl).modes;
  for (const key of ['MuiButton', 'MuiIconButton']) {
    const selectors = light.components[key].rules.flatMap((rule) => Object.keys(rule));
    for (const color of ['PrimaryInverse', 'NeutralInverse']) {
      assert.ok(selectors.some((selector) => selector.includes(`:where(.${key}-color${color})`)), `${key} ${color}`);
    }
  }
  const augmentation = (result) => result.files.find(({ path }) => path === 'web/augmentation.ts').content;
  assert.match(augmentation(bbl), /interface ButtonPropsColorOverrides \{\n    "neutralInverse": true;\n    "primaryInverse": true;\n  \}/);
  assert.match(augmentation(bbl), /interface IconButtonPropsColorOverrides \{\n    "neutralInverse": true;\n    "primaryInverse": true;\n  \}/);
  assert.doesNotMatch(augmentation(compileDesignSystem(source, target)), /Inverse/);
});

test('the link appearance styles MUI variant="link" with an underlined label', () => {
  const bbl = compileDesignSystem(readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8'), target);
  const rules = preset(bbl).modes.light.components.MuiButton.rules;
  const link = rules.flatMap((rule) => Object.entries(rule)).filter(([selector]) => selector.includes(':where(.MuiButton-link)'));
  assert.ok(link.some(([, style]) => style.textDecoration === 'underline'), JSON.stringify(link));
  const augmentation = bbl.files.find(({ path }) => path === 'web/augmentation.ts').content;
  assert.match(augmentation, /interface ButtonPropsVariantOverrides \{\n    "link": true;\n  \}/);
  assert.doesNotMatch(compileDesignSystem(source, target).files.find(({ path }) => path === 'web/augmentation.ts').content, /"link"/);
});
