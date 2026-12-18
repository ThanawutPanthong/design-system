import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { describeDesignChanges, formatDesignChanges, listDesignChanges } from '../../scripts/design-changes.ts';

const srgb = (r, g, b) => ({ colorSpace: 'srgb', components: [r / 255, g / 255, b / 255] });
const px = (value) => ({ value, unit: 'px' });
const lines = (...items) => `${items.join('\n')}\n`;

// A small configuration in the shape the compiler accepts, with a light and a dark Theme mode.
function config() {
  return {
    schemaVersion: '1.0.0',
    metadata: { name: 'Test', version: '1.0.0' },
    tokens: {
      primitive: { blue: { $type: 'color', $value: srgb(0, 100, 255) } },
      semantic: {
        color: {
          actionPrimary: { $type: 'color', $value: srgb(0, 100, 255) },
          surface: { $type: 'color', $value: '{primitive.blue}' },
        },
        space: { small: { $type: 'dimension', $value: px(8) } },
      },
      component: {},
    },
    themes: {
      default: 'light',
      system: { light: 'light', dark: 'dark' },
      modes: {
        light: { overrides: {} },
        dark: { overrides: { 'semantic.color.actionPrimary': { $value: srgb(0, 85, 221) } } },
      },
    },
    components: {
      button: {
        slots: ['root'],
        base: { root: { paddingInline: px(16) } },
        variants: { size: { small: { root: { paddingInline: px(12) } } } },
        states: { hover: { root: { backgroundColor: '{semantic.color.actionPrimary}' } } },
      },
    },
  };
}

test('identical configurations have no changes', () => {
  const result = listDesignChanges(config(), config());
  assert.deepEqual(result, { firstRelease: false, changes: [] });
  assert.equal(formatDesignChanges(result), 'No Token or Component recipe changes.\n');
});

test('without a previous configuration it is the first Release', () => {
  const result = listDesignChanges(undefined, config());
  assert.deepEqual(result, { firstRelease: true, changes: [] });
  assert.equal(formatDesignChanges(result), 'First Release: there is no earlier configuration to compare.\n');
});

test('a Token value changed in one Theme mode is listed for that mode only', () => {
  const next = config();
  next.themes.modes.dark.overrides['semantic.color.actionPrimary'] = { $value: srgb(0, 68, 187) };
  const result = listDesignChanges(config(), next);
  assert.deepEqual(result.changes, [
    { area: 'token', kind: 'changed', token: 'semantic.color.actionPrimary', mode: 'dark', before: srgb(0, 85, 221), after: srgb(0, 68, 187) },
  ]);
  assert.equal(formatDesignChanges(result), lines('### Tokens', '', '- `semantic.color.actionPrimary` (dark): `#0055dd` → `#0044bb`'));
});

test('a Token value changed the same way in every Theme mode is listed once', () => {
  const next = config();
  next.tokens.semantic.space.small.$value = px(10);
  const result = listDesignChanges(config(), next);
  assert.deepEqual(result.changes, [{ area: 'token', kind: 'changed', token: 'semantic.space.small', before: px(8), after: px(10) }]);
  assert.equal(formatDesignChanges(result), lines('### Tokens', '', '- `semantic.space.small`: `8px` → `10px`'));
});

test('added and removed Tokens are listed once, in path order', () => {
  const next = config();
  delete next.tokens.semantic.space.small;
  next.tokens.semantic.color.border = { $type: 'color', $value: srgb(204, 204, 204) };
  const result = listDesignChanges(config(), next);
  assert.deepEqual(result.changes, [
    { area: 'token', kind: 'added', token: 'semantic.color.border', after: srgb(204, 204, 204) },
    { area: 'token', kind: 'removed', token: 'semantic.space.small', before: px(8) },
  ]);
  assert.equal(formatDesignChanges(result), lines('### Tokens', '', '- `semantic.color.border` added: `#cccccc`', '- `semantic.space.small` removed (was `8px`)'));
});

test('a changed alias target is listed as the referenced Tokens', () => {
  const next = config();
  next.tokens.semantic.color.surface.$value = '{semantic.color.actionPrimary}';
  const result = listDesignChanges(config(), next);
  assert.deepEqual(result.changes, [
    { area: 'token', kind: 'changed', token: 'semantic.color.surface', before: '{primitive.blue}', after: '{semantic.color.actionPrimary}' },
  ]);
  assert.equal(formatDesignChanges(result), lines('### Tokens', '', '- `semantic.color.surface`: `{primitive.blue}` → `{semantic.color.actionPrimary}`'));
});

test('a Token metadata change is listed', () => {
  const next = config();
  next.tokens.semantic.space.small.$description = '@designers smallest gap';
  const result = listDesignChanges(config(), next);
  assert.equal(formatDesignChanges(result), lines('### Other', '', '- `tokens.semantic.space.small.$description` added: `@designers smallest gap`'));
});

test('recipe changes name the component, variant, state or compound, slot and property', () => {
  const previous = config();
  previous.components.button.compoundVariants = [
    { when: { variants: { size: 'small' }, states: { disabled: true } }, styles: { root: { opacity: 0.4 } } },
  ];
  const next = structuredClone(previous);
  next.components.button.variants.size.small.root.paddingInline = px(10);
  next.components.button.states.hover.root.backgroundColor = '{semantic.color.surface}';
  next.components.button.compoundVariants[0].styles.root.opacity = 0.5;
  const result = listDesignChanges(previous, next);
  assert.deepEqual(result.changes, [
    { area: 'recipe', kind: 'changed', component: 'button', layer: 'variant', when: ['size=small'], slot: 'root', property: 'paddingInline', before: px(12), after: px(10) },
    { area: 'recipe', kind: 'changed', component: 'button', layer: 'state', when: ['hover'], slot: 'root', property: 'backgroundColor', before: '{semantic.color.actionPrimary}', after: '{semantic.color.surface}' },
    { area: 'recipe', kind: 'changed', component: 'button', layer: 'compound', when: ['size=small', 'disabled'], slot: 'root', property: 'opacity', before: 0.4, after: 0.5 },
  ]);
  assert.equal(formatDesignChanges(result), lines(
    '### Component recipes',
    '',
    '- `button` size=small · root · paddingInline: `12px` → `10px`',
    '- `button` hover · root · backgroundColor: `{semantic.color.actionPrimary}` → `{semantic.color.surface}`',
    '- `button` when size=small + disabled · root · opacity: `0.4` → `0.5`',
  ));
});

test('the change report keeps names and values apart from the words, for the Design Catalog', () => {
  const next = config();
  next.themes.modes.dark.overrides['semantic.color.actionPrimary'] = { $value: srgb(0, 68, 187) };
  next.components.button.base.root.paddingInline = px(20);
  assert.deepEqual(describeDesignChanges(listDesignChanges(config(), next)), {
    sections: [
      { title: 'Tokens', lines: [[{ code: 'semantic.color.actionPrimary' }, ' (dark): ', { code: '#0055dd' }, ' → ', { code: '#0044bb' }]] },
      { title: 'Component recipes', lines: [[{ code: 'button' }, ' root · paddingInline: ', { code: '16px' }, ' → ', { code: '20px' }]] },
    ],
  });
  assert.deepEqual(describeDesignChanges(listDesignChanges(undefined, config())), { message: 'First Release: there is no earlier configuration to compare.' });
  assert.deepEqual(describeDesignChanges(listDesignChanges(config(), config())), { message: 'No Token or Component recipe changes.' });
});

test('a compound variant with one condition is told apart from the variant', () => {
  const previous = config();
  previous.components.button.compoundVariants = [{ when: { variants: { size: 'small' } }, styles: { root: { paddingInline: px(14) } } }];
  const next = structuredClone(previous);
  next.components.button.variants.size.small.root.paddingInline = px(10);
  assert.equal(formatDesignChanges(listDesignChanges(previous, next)), lines('### Component recipes', '', '- `button` size=small · root · paddingInline: `12px` → `10px`'));
  const removed = structuredClone(previous);
  delete removed.components.button.compoundVariants;
  assert.equal(formatDesignChanges(listDesignChanges(previous, removed)), lines('### Component recipes', '', '- `button` when size=small · root · paddingInline removed (was `14px`)'));
});

test('the output is the same for the same input, whatever the key order', () => {
  const previous = config();
  const next = config();
  next.tokens.semantic.space.small.$value = px(10);
  next.themes.modes.dark.overrides['semantic.color.actionPrimary'] = { $value: srgb(0, 68, 187) };
  next.components.button.variants.size.small.root.paddingInline = px(10);
  const reversed = (value) => (value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).reverse().map(([key, field]) => [key, reversed(field)]))
    : value);
  const first = formatDesignChanges(listDesignChanges(previous, next));
  assert.equal(formatDesignChanges(listDesignChanges(previous, next)), first);
  assert.equal(formatDesignChanges(listDesignChanges(reversed(previous), reversed(next))), first);
  assert.deepEqual(listDesignChanges(previous, reversed(previous)).changes, []);
});

test('changes outside Tokens and styled properties are listed by path', () => {
  const next = config();
  next.themes.default = 'dark';
  next.components.button.defaults = { size: 'small' };
  next.components.button.base.root.outlineColor = { value: '{semantic.color.actionPrimary}', fallback: '{primitive.blue}' };
  next.platformOverrides = { native: { tokens: { 'semantic.space.small': { $value: px(10) } } } };
  const result = listDesignChanges(config(), next);
  assert.equal(formatDesignChanges(result), lines(
    '### Component recipes',
    '',
    '- `button` root · outlineColor added: `{semantic.color.actionPrimary} (fallback {primitive.blue})`',
    '',
    '### Other',
    '',
    '- `components.button.defaults.size` added: `small`',
    '- `platformOverrides.native.tokens.semantic.space.small` added: `10px`',
    '- `themes.default`: `light` → `dark`',
  ));
});

test('the overrides of an added Theme mode are listed', () => {
  const next = config();
  next.themes.modes.contrast = { overrides: { 'semantic.color.actionPrimary': { $value: srgb(0, 0, 0) } } };
  assert.equal(formatDesignChanges(listDesignChanges(config(), next)), lines('### Other', '', '- `themes.modes.contrast.overrides.semantic.color.actionPrimary` added: `#000000`'));
});

test('Tokens are still compared when the Theme modes were renamed', () => {
  const next = config();
  next.themes = { default: 'day', system: { light: 'day', dark: 'night' }, modes: { day: { overrides: {} }, night: { overrides: {} } } };
  next.tokens.semantic.space.small.$value = px(10);
  const tokens = listDesignChanges(config(), next).changes.filter((change) => change.area === 'token');
  assert.deepEqual(tokens, [{ area: 'token', kind: 'changed', token: 'semantic.space.small', before: px(8), after: px(10) }]);
});

test('values that differ below the shown precision are shown exactly', () => {
  // Both are #0064ff in 8-bit hex.
  const previous = config();
  previous.tokens.primitive.blue.$value = { colorSpace: 'srgb', components: [0, 0.392, 1] };
  const next = config();
  next.tokens.primitive.blue.$value = { colorSpace: 'srgb', components: [0, 0.3921, 1] };
  assert.equal(formatDesignChanges(listDesignChanges(previous, next)), lines('### Tokens', '', '- `primitive.blue`: `{"colorSpace":"srgb","components":[0,0.392,1]}` → `{"colorSpace":"srgb","components":[0,0.3921,1]}`'));
});

const BBL = JSON.parse(readFileSync(new URL('../../configs/design-system.bbl.json', import.meta.url), 'utf8'));

// The command the Figma pull workflow runs, on two configuration files.
function report(t, next) {
  const dir = mkdtempSync(join(tmpdir(), 'design-changes-'));
  t.after(() => rmSync(dir, { recursive: true }));
  writeFileSync(join(dir, 'previous.json'), JSON.stringify(BBL));
  writeFileSync(join(dir, 'next.json'), JSON.stringify(next));
  const script = fileURLToPath(new URL('../../scripts/report-design-changes.ts', import.meta.url));
  return spawnSync(process.execPath, [script, join(dir, 'previous.json'), join(dir, 'next.json')], { encoding: 'utf8' });
}

test('the report command lists a changed BBL color in plain words', (t) => {
  const next = structuredClone(BBL);
  next.themes.modes.dark.overrides['semantic.semanticColor.surface.action.actionPrimary'].$value.components = [0, 0.3333, 0.8667];
  const { status, stdout, stderr } = report(t, next);
  assert.equal(status, 0, stderr);
  assert.equal(stdout, lines('### Tokens', '', '- `semantic.semanticColor.surface.action.actionPrimary` (dark): `#357ef8` → `#0055dd`'));
});

test('the report command shortens a list too long for a pull request body', (t) => {
  const next = structuredClone(BBL);
  // Spread over groups, because the schema bounds the keys of one object.
  for (let group = 0; group < 50; group++) {
    next.tokens.semantic[`added${group}`] = Object.fromEntries(Array.from({ length: 40 }, (_, index) =>
      [`color${index}`, { $type: 'color', $value: { colorSpace: 'srgb', components: [0, 0, 0] } }]));
  }
  const { status, stdout, stderr } = report(t, next);
  assert.equal(status, 0, stderr);
  assert.ok(stdout.length <= 60_100, `${stdout.length} characters`);
  const left = Number(stdout.match(/…and (\d+) more changes\. See the changed files for the rest\.\n$/)?.[1]);
  const shown = stdout.split('\n').filter((line) => line.startsWith('- ')).length;
  assert.equal(shown + left, 2000);
});
