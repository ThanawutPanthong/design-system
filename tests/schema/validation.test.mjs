import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseDesignSystem, validateDesignSystem } from '../../packages/schema/src/index.ts';

function config(name = 'design-system.json') {
  return JSON.parse(readFileSync(new URL(`../../configs/${name}`, import.meta.url), 'utf8'));
}

test('reference and template validate as data and as strict JSON', () => {
  for (const name of ['design-system.json', 'design-system.template.json']) {
    assert.equal(validateDesignSystem(config(name)).ok, true, name);
    const text = readFileSync(new URL(`../../configs/${name}`, import.meta.url), 'utf8');
    assert.equal(parseDesignSystem(text).ok, true, name);
  }
});

test('rejects duplicate keys, unsafe data, and unsupported versions', () => {
  assert.equal(parseDesignSystem('{"a":1,"a":2}').diagnostics[0].code, 'DUPLICATE_KEY');
  assert.equal(parseDesignSystem('{"__proto__":{}}').diagnostics[0].code, 'INVALID_JSON_DATA');
  assert.equal(parseDesignSystem('{"a": Infinity}').diagnostics[0].code, 'INVALID_JSON');
  const input = config();
  input.schemaVersion = '2.0.0';
  assert.equal(validateDesignSystem(input).diagnostics[0].code, 'UNSUPPORTED_SCHEMA_VERSION');
});

test('rejects missing, group and incompatible aliases', () => {
  for (const [alias, code] of [
    ['{primitive.color.missing}', 'TOKEN_REFERENCE_NOT_FOUND'],
    ['{primitive.color}', 'TOKEN_REFERENCE_NOT_FOUND'],
    ['{primitive.spacing.medium}', 'INVALID_TOKEN_TYPE'],
  ]) {
    const input = config();
    input.tokens.semantic.color.action.$value = alias;
    assert.ok(validateDesignSystem(input).diagnostics.some((item) => item.code === code), alias);
  }
});

test('checks cycles introduced by combined mode and platform overrides', () => {
  const input = config();
  input.themes.modes.dark.overrides['primitive.color.blue'] = { $value: '{semantic.color.action}' };
  input.platformOverrides.android.tokens['semantic.color.action'] = { $value: '{primitive.color.blue}' };
  assert.ok(validateDesignSystem(input).diagnostics.some((item) =>
    item.code === 'TOKEN_REFERENCE_CYCLE' && item.mode === 'dark' && item.platform === 'android'));
});

test('rejects invalid slots, variant conditions and platform-specific property misuse', () => {
  const input = config();
  input.components.button.base.badSlot = { opacity: 1 };
  input.components.button.compoundVariants[0].when.variants.appearance = 'bad';
  assert.ok(validateDesignSystem(input).diagnostics.some((item) => item.code === 'UNKNOWN_SLOT'));
  assert.ok(validateDesignSystem(input).diagnostics.some((item) => item.code === 'UNKNOWN_VARIANT'));
  input.components.button.platformOverrides.ios = { root: { cursor: 'pointer' } };
  assert.ok(validateDesignSystem(input).diagnostics.some((item) => item.code === 'INVALID_STRUCTURE'));
});

test('fixture files expose precise reference paths', () => {
  const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
  assert.equal(parseDesignSystem(fixture('minimal.valid.json')).ok, true);
  const result = parseDesignSystem(fixture('missing-reference.invalid.json'));
  assert.ok(result.diagnostics.some(({ code, sourcePath }) =>
    code === 'TOKEN_REFERENCE_NOT_FOUND' && sourcePath === '/components/panel/base/root/gap'));
});

test('rejects unknown properties, missing required fields and malformed typed values', () => {
  const cases = [
    (input) => { delete input.metadata; },
    (input) => { input.metadata.extra = 1; },
    (input) => { input.tokens.primitive.spacing.small.$value.unit = 'vw'; },
    (input) => { input.tokens.primitive.color.blue.$value.components[0] = 2; },
    (input) => { input.tokens.primitive.motion.ease.$value = [2, 0, 0, 1]; },
    (input) => { input.tokens.semantic.color.action.$value = '{primitive.color} '; },
    (input) => { input.components.button.states.unregistered = {}; },
    (input) => { input.platformOverrides.web.components.button.root.elevation = 2; },
    (input) => { input.components.button.base.root.cursor = 'pointer'; },
    (input) => { input.components.button.base.label.textDecoration = 'blink'; },
  ];
  for (const mutate of cases) {
    const input = config();
    mutate(input);
    assert.ok(validateDesignSystem(input).diagnostics.some(({ code }) => code === 'INVALID_STRUCTURE'), String(mutate));
  }
});

test('checks named theme selections, variant defaults, ordering, and responsive rules', () => {
  const input = config();
  input.themes.default = 'missing';
  input.themes.system.dark = 'light';
  input.components.button.variantOrder = ['appearance'];
  delete input.components.button.defaults.intent;
  input.components.button.responsive[0].at = 'unknown';
  delete input.components.textInput.states.error;
  input.platformOverrides.web.components.unknown = {};
  const codes = new Set(validateDesignSystem(input).diagnostics.map(({ code }) => code));
  for (const code of ['UNKNOWN_THEME', 'INVALID_SYSTEM_THEME', 'INVALID_ORDER', 'MISSING_VARIANT_DEFAULT',
    'UNKNOWN_BREAKPOINT', 'UNKNOWN_STATE', 'UNKNOWN_COMPONENT']) {
    assert.ok(codes.has(code), code);
  }
});

test('checks target-only references, composite fields, and constrained numeric aliases', () => {
  const input = config();
  input.platformOverrides.web.components.button.root.gridTemplateColumns = ['{primitive.color.blue}'];
  input.tokens.semantic.gradient.$value[0].position = '{primitive.font.lineHeight}';
  input.tokens.semantic.typography.body.$value.fontSize = '{primitive.font.weight}';
  const result = validateDesignSystem(input);
  assert.ok(result.diagnostics.some(({ code, platform, sourcePath }) => code === 'INVALID_TOKEN_TYPE'
    && platform === 'web' && sourcePath.endsWith('/gridTemplateColumns/0')));
  assert.ok(result.diagnostics.some(({ code, sourcePath }) => code === 'VALUE_OUT_OF_RANGE'
    && sourcePath.endsWith('/0/position')));
  assert.ok(result.diagnostics.some(({ code, sourcePath }) => code === 'INVALID_TOKEN_TYPE'
    && sourcePath.endsWith('/fontSize')));
});

test('checks shadowed overrides, target inheritance and source immutability', () => {
  const input = config();
  const small = input.tokens.primitive.spacing.small.$value;
  input.platformOverrides.native.tokens['primitive.breakpoint.tablet'] = { $value: small };
  input.platformOverrides.android.tokens['primitive.breakpoint.tablet'] = { $value: { value: 48, unit: 'rem' } };
  input.themes.modes.dark.overrides['primitive.color.blue'] = { $value: { value: 9, unit: 'px' } };
  input.platformOverrides.web.tokens = { 'primitive.color.blue': { $value: '{primitive.color.ink}' } };
  const snapshot = structuredClone(input);
  const result = validateDesignSystem(input);
  assert.deepEqual(input, snapshot);
  assert.ok(result.diagnostics.some(({ code, sourcePath }) => code === 'INVALID_TOKEN_TYPE'
    && sourcePath === '/themes/modes/dark/overrides/primitive.color.blue/$value'));
  assert.ok(result.diagnostics.some(({ code, platform }) => code === 'INVALID_BREAKPOINT' && platform === 'android'));
  assert.ok(result.diagnostics.every(({ code, platform }) => code !== 'INVALID_BREAKPOINT' || platform !== 'ios'));
});

test('reports escaped JSON pointers and rejects non-JSON in-memory values', () => {
  const duplicate = parseDesignSystem('{"a/b":[{"~key":1,"~key":2}]}');
  assert.equal(duplicate.diagnostics[0].sourcePath, '/a~1b/0/~0key');
  const input = config();
  input.extensions = { 'org.test': Object.defineProperty({}, 'getValue', { enumerable: true, get() { throw new Error('executed getter'); } }) };
  assert.equal(validateDesignSystem(input).diagnostics[0].code, 'INVALID_JSON_DATA');
  const deep = '['.repeat(100) + '0' + ']'.repeat(100);
  assert.equal(parseDesignSystem(`{"test":${deep},"test":null}`).ok, false);
});

test('accepts textDecoration none or underline on any platform', () => {
  const input = config();
  input.components.button.base.label.textDecoration = 'underline';
  input.platformOverrides.android.components = { button: { label: { textDecoration: { value: 'none', required: false } } } };
  assert.deepEqual(validateDesignSystem(input).diagnostics ?? [], []);
});
