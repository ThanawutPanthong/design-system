import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { compileDesignSystem, formatDiagnostics } from '../../packages/compiler/src/index.ts';
import { verifyArtifacts, writeArtifacts } from '../../packages/compiler/src/artifacts.ts';

const source = readFileSync(new URL('../../configs/design-system.json', import.meta.url), 'utf8');

function adapter(id, platforms, capabilities = () => ({ status: 'direct' }), compile) {
  return {
    id, platforms, capabilities,
    compile: compile ?? ((_design, context) => ({
      files: [{ path: 'theme.json', content: JSON.stringify({ target: context.platform }) }],
    })),
  };
}

test('passes the same normalized input to isolated adapters and preserves dynamic recipe rules', () => {
  const inputs = [];
  const platformData = new Map();
  const inspect = (design, context) => {
    inputs.push(design);
    platformData.set(context.platform, context.modes.light);
    return { files: [{ path: 'theme.json', content: '{}' }] };
  };
  const result = compileDesignSystem(source, {
    adapters: [adapter('mui-test', ['web'], undefined, inspect), adapter('native-test', ['android'], undefined, inspect)],
    targets: [{ adapter: 'mui-test', platform: 'web' }, { adapter: 'native-test', platform: 'android' }],
  });
  assert.equal(result.ok, true, formatDiagnostics(result.diagnostics));
  assert.equal(inputs.length, 2);
  assert.strictEqual(inputs[0], inputs[1]);
  assert.equal(platformData.get('web').theme.tokens['component.textInput.minHeight'].value.value, 44);
  assert.equal(platformData.get('android').theme.tokens['component.textInput.minHeight'].value.value, 48);
  assert.ok(platformData.get('android').recipes.button.layers.some(({ when }) => when.states?.pressed));
  assert.ok(platformData.get('web').recipes.button.layers.some(({ when }) => when.minWidth === 640));
  assert.ok(result.files.some(({ path }) => path === 'native/android/theme.json'));
});

test('warns on optional skips, selects compatible fallbacks, and fails required declarations', () => {
  const support = ({ kind, property, candidate }) => kind === 'property' && (
    property === 'cursor' || (property === 'outlineColor' && candidate === 'primary')
  ) ? { status: 'unsupported', reason: 'Unsupported fixture property.' } : { status: 'direct' };
  const web = adapter('web-test', ['web'], support, (_design, context) => {
    const layers = context.modes.light.recipes.button.layers;
    assert.ok(layers.some(({ styles }) => styles.root?.outlineColor === undefined && styles.root?.cursor === undefined));
    assert.ok(layers.some(({ styles }) => styles.root?.outlineColor?.value));
    return { files: [{ path: 'theme.json', content: '{}' }] };
  });
  const options = { adapters: [web], targets: [{ adapter: web.id, platform: 'web' }] };
  const result = compileDesignSystem(source, options);
  assert.equal(result.ok, true);
  assert.ok(result.diagnostics.some(({ code }) => code === 'UNSUPPORTED_PROPERTY'));
  assert.ok(result.diagnostics.some(({ code }) => code === 'FALLBACK_APPLIED'));
  const input = JSON.parse(source);
  input.components.button.platformOverrides.web.root.cursor = { value: 'pointer', required: true };
  const rejected = compileDesignSystem(JSON.stringify(input), options);
  assert.equal(rejected.ok, false);
  assert.ok(rejected.diagnostics.some(({ code }) => code === 'REQUIRED_PROPERTY_UNSUPPORTED'));
  assert.equal('files' in rejected, false);
});

test('validates before registration or adapter execution and generates reproducible verified files', async () => {
  const bad = adapter('web-test', ['web'], undefined, () => assert.fail('Invalid input must not call an adapter.'));
  const result = compileDesignSystem('{}', { adapters: [bad], targets: [{ adapter: bad.id, platform: 'web' }] });
  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some(({ code }) => code === 'INVALID_STRUCTURE'));

  const first = compileDesignSystem(source);
  const second = compileDesignSystem(JSON.stringify(JSON.parse(source)));
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.deepEqual(first.files, second.files);
  assert.ok(first.files.some(({ path }) => path === 'reports/compatibility-report.json'));
  verifyArtifacts(first.files);

  const parent = await mkdtemp(join(tmpdir(), 'compiler-test-'));
  const output = join(parent, 'generated');
  try {
    await writeArtifacts(output, first.files);
    await writeArtifacts(output, second.files);
    assert.ok((await readFile(join(output, 'metadata.json'), 'utf8')).includes('configurationHash'));
    await writeFile(join(output, 'user.txt'), 'keep me');
    await assert.rejects(writeArtifacts(output, first.files), /unexpected|unmanaged/i);
    assert.equal(await readFile(join(output, 'user.txt'), 'utf8'), 'keep me');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('invalid artifact paths fail compilation before writing', () => {
  const web = adapter('web-test', ['web'], undefined, () => ({
    files: [{ path: '../outside.json', content: '{}' }],
  }));
  const result = compileDesignSystem(source, { adapters: [web], targets: [{ adapter: web.id, platform: 'web' }] });
  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some(({ code }) => code === 'INVALID_ARTIFACT'));
});

test('uses rendering context and reports slot, state, feature and transform classifications', () => {
  const input = JSON.parse(source);
  const web = adapter('context-test', ['web'], (request, context) => {
    if (request.kind === 'component' && request.component === 'textInput') {
      return { status: 'conditional', available: context.versions.ui === '2', reason: 'Version 2 supports input slots.' };
    }
    if (request.kind === 'slot' && request.slot === 'indicator') return { status: 'unsupported', reason: 'No separate indicator.' };
    if (request.kind === 'state' && request.state === 'disabled') return { status: 'unsupported', reason: 'No state event.' };
    if (request.kind === 'feature' && request.feature === 'responsive') return { status: 'unsupported', reason: 'Fixed width.' };
    if (request.kind === 'property' && request.property === 'cursor') {
      return { status: 'transformed', fidelity: 'approximate', reason: 'Uses the nearest cursor.' };
    }
    return { status: 'direct' };
  }, (_design, context) => {
    const rules = context.modes.light.recipes.button.layers;
    assert.ok(!rules.some(({ kind }) => kind === 'responsive'));
    assert.ok(!rules.some(({ when }) => Object.hasOwn(when.states ?? {}, 'disabled')));
    assert.ok(context.modes.light.recipes.textInput);
    assert.ok(!context.modes.light.recipes.button.slots.includes('indicator'));
    return { files: [{ path: 'theme.ts', content: 'export {};' }] };
  });
  const target = { adapter: web.id, platform: 'web', versions: { ui: '2' }, deviceFeatures: ['pointer', 'pointer'] };
  const result = compileDesignSystem(source, { adapters: [web], targets: [target] });
  assert.equal(result.ok, true, formatDiagnostics(result.diagnostics));
  for (const code of ['UNSUPPORTED_COMPONENT_SLOT', 'UNSUPPORTED_COMPONENT_STATE', 'UNSUPPORTED_FEATURE', 'APPROXIMATE_PLATFORM_TRANSFORMATION']) {
    assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === code), code);
  }
  assert.ok(result.compatibility.some(({ classification }) => classification === 'conditional'));
  assert.deepEqual(result.metadata.targets[0].deviceFeatures, ['pointer']);
  input.components.button.platformOverrides.web.root.cursor = { value: 'pointer', required: true };
  const strict = compileDesignSystem(JSON.stringify(input), { adapters: [web], targets: [target] });
  assert.equal(strict.ok, false);
  assert.ok(strict.diagnostics.some(({ code }) => code === 'REQUIRED_PROPERTY_UNSUPPORTED'));
});

test('blocks missing or duplicate targets, validation and adapter-output errors', () => {
  let called = false;
  const web = adapter('web-test', ['web'], undefined, () => { called = true; return { files: [] }; });
  const target = { adapter: web.id, platform: 'web' };
  for (const [options, code] of [
    [{ targets: [target] }, 'ADAPTER_NOT_REGISTERED'],
    [{ adapters: [web, web], targets: [target] }, 'INVALID_ADAPTER'],
    [{ adapters: [web], targets: [target, target] }, 'DUPLICATE_TARGET'],
    [{
      adapters: [{ ...web, validate: () => [{ code: 'CHECK_FAILED', severity: 'error', message: 'Check failed.', sourcePath: '' }] }],
      targets: [target],
    }, 'CHECK_FAILED'],
  ]) {
    const result = compileDesignSystem(source, options);
    assert.equal(result.ok, false);
    assert.ok(result.diagnostics.some((item) => item.code === code), code);
    assert.equal(called, false);
  }
  const empty = compileDesignSystem(source, { adapters: [web], targets: [target] });
  assert.equal(empty.ok, false);
  assert.ok(empty.diagnostics.some(({ code }) => code === 'EMPTY_ADAPTER_OUTPUT'));
});

test('verifies hashes, refuses competing writes and replaces only a managed artifact tree', async () => {
  const result = compileDesignSystem(source);
  const first = result.files;
  assert.throws(() => verifyArtifacts(first.map((file) =>
    file.path === 'metadata.json' ? { ...file, content: '{}' } : file)), /manifest/i);
  const parent = await mkdtemp(join(tmpdir(), 'compiler-lock-test-'));
  const output = join(parent, 'generated');
  try {
    const attempts = await Promise.allSettled([writeArtifacts(output, first), writeArtifacts(output, first)]);
    assert.equal(attempts.filter(({ status }) => status === 'fulfilled').length, 1);
    assert.equal(attempts.filter(({ status }) => status === 'rejected').length, 1);
    const metadata = join(output, 'metadata.json');
    const originalTime = new Date('2020-01-01T00:00:00Z');
    await utimes(metadata, originalTime, originalTime);
    await writeArtifacts(output, first);
    assert.equal((await stat(metadata)).mtimeMs, originalTime.getTime());

    await writeFile(metadata, '{}');
    await assert.rejects(writeArtifacts(output, first), /modified/);
    assert.equal(await readFile(join(output, 'metadata.json'), 'utf8'), '{}');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('rejects case collisions and invalid adapter JSON', () => {
  for (const files of [
    [{ path: 'Abc/a.ts', content: '' }, { path: 'abc/b.ts', content: '' }],
    [{ path: 'artifact.json', content: '{' }],
    [{ path: 'a', content: '' }, { path: 'a/b', content: '' }],
  ]) {
    const web = adapter('web-test', ['web'], undefined, () => ({ files }));
    const result = compileDesignSystem(source, { adapters: [web], targets: [{ adapter: web.id, platform: 'web' }] });
    assert.equal(result.ok, false);
    assert.ok(result.diagnostics.some(({ code }) => code === 'INVALID_ARTIFACT'));
  }
});
