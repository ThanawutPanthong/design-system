import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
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
