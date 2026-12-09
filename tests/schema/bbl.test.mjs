import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createDesignSystemEngine } from '../../packages/core/src/index.ts';
import { validateDesignSystem } from '../../packages/schema/src/index.ts';

function read(name) {
  return JSON.parse(readFileSync(new URL(`../../configs/${name}`, import.meta.url), 'utf8'));
}

test('the BBL config is valid and maps SDK names to Figma tokens', () => {
  const config = read('design-system.bbl.json');
  assert.deepEqual(validateDesignSystem(config).diagnostics ?? [], []);
  assert.equal(validateDesignSystem(config).ok, true);
  assert.equal(config.tokens.semantic.color.action.$value, '{semantic.semanticColor.surface.action.actionPrimary}');
  assert.deepEqual(Object.keys(config.themes.modes), ['light', 'dark']);
  assert.equal(JSON.stringify(config).includes('bblPrimative'), false);
});

test('the BBL button label uses the emphasized weight from Figma', () => {
  const { typography } = read('design-system.bbl.json').tokens.semantic;
  assert.equal(typography.button.$value, '{semantic.typography.labelMediumEmphasize}');
  assert.equal(typography.labelMediumEmphasize?.$value.fontWeight, 500);
});

test('the BBL button sizes match the Figma MainButton', () => {
  const { engine } = createDesignSystemEngine(read('design-system.bbl.json'));
  const figma = {
    small: { minHeight: 40, borderRadius: 8, paddingInline: 16, paddingBlock: 6, gap: 6, fontSize: 14 },
    medium: { minHeight: 44, borderRadius: 10, paddingInline: 16, paddingBlock: 10, gap: 6, fontSize: 16 },
    large: { minHeight: 56, borderRadius: 12, paddingInline: 16, paddingBlock: 16, gap: 6, fontSize: 18 },
  };
  for (const platform of ['web', 'ios', 'android']) {
    for (const [size, expected] of Object.entries(figma)) {
      const { root, label } = engine.resolveComponent('button', { platform, width: 1440, variants: { size } }).slots;
      const { fontSize, ...box } = expected;
      for (const [property, value] of Object.entries(box)) {
        assert.equal(root[property]?.value.value, value, `${platform} ${size} ${property}`);
      }
      assert.equal(label.typography.value.fontSize.value, fontSize, `${platform} ${size} fontSize`);
      assert.equal(label.typography.value.fontWeight, 500, `${platform} ${size} fontWeight`);
    }
  }
});

test('the border of an outline BBL button does not make it larger', () => {
  const { engine } = createDesignSystemEngine(read('design-system.bbl.json'));
  for (const size of ['small', 'medium', 'large']) {
    const { root, label } = engine.resolveComponent('button', { variants: { appearance: 'outline', size } }).slots;
    const border = root.borderWidth.value.value;
    const { fontSize, lineHeight } = label.typography.value;
    const contentHeight = Math.round(fontSize.value * lineHeight) + 2 * (root.paddingBlock?.value.value + border);
    assert.ok(contentHeight <= root.minHeight.value.value, `${size} is ${contentHeight}px tall`);
    assert.equal(root.paddingInline.value.value + border, 16, size);
  }
});

test('the BBL elevations match the Figma effect styles in both modes', () => {
  const { engine } = createDesignSystemEngine(read('design-system.bbl.json'));
  const figma = { 1: [0, 2], 2: [0, 4], 3: [0, 10], 4: [8, 14], 5: [0, 18] };
  for (const mode of ['light', 'dark']) {
    const { tokens } = engine.resolveTheme({ mode });
    const color = tokens['semantic.semanticColor.utilities.shadow.shadow'].value;
    for (const [level, [offsetY, blur]] of Object.entries(figma)) {
      assert.deepEqual([tokens[`semantic.elevation.${level}`]?.value].flat(), [{
        color,
        offsetX: { value: 0, unit: 'px' },
        offsetY: { value: offsetY, unit: 'px' },
        blur: { value: blur, unit: 'px' },
        spread: { value: 0, unit: 'px' },
      }], `${mode} ${level}`);
    }
  }
});

test('renaming a mapped Figma token fails validation', () => {
  const config = read('design-system.bbl.json');
  const action = config.tokens.semantic.semanticColor.surface.action;
  action.renamed = action.actionPrimary;
  delete action.actionPrimary;
  assert.ok(validateDesignSystem(config).diagnostics.some((item) => item.code === 'TOKEN_REFERENCE_NOT_FOUND'));
});

test('a mode accepts more than 256 overrides', () => {
  const config = read('design-system.json');
  const token = config.tokens.primitive.color.blue;
  config.tokens.primitive.many = {};
  for (const group of ['a', 'b']) {
    config.tokens.primitive.many[group] = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [`c${i}`, token]));
    for (let i = 0; i < 150; i++) config.themes.modes.dark.overrides[`primitive.many.${group}.c${i}`] = { $value: token.$value };
  }
  assert.equal(validateDesignSystem(config).ok, true);
});
