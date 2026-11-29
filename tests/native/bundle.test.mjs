import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

const run = promisify(execFile);

test('the iOS and Android Metro bundles include the provider without Web or compiler code', async () => {
  const output = await mkdtemp(join(tmpdir(), 'design-native-bundle-'));
  try {
    await run('pnpm', ['--filter', 'playground-native', 'exec', 'expo', 'export', '--platform', 'ios',
      '--platform', 'android', '--source-maps', '--output-dir', output], {
      env: { ...process.env, CI: 'true', EXPO_NO_TELEMETRY: '1' },
      timeout: 120_000,
    });
    // pnpm virtual-store paths encode peer versions in their prefix. Match actual package directories.
    const forbidden = /(?:node_modules\/(?:@mui\/|@emotion\/|react-dom\/|react-native-web\/)|packages\/(?:web|mui-adapter|compiler|core|schema)\/)/;
    for (const platform of ['ios', 'android']) {
      const bundles = join(output, '_expo', 'static', 'js', platform);
      const names = (await readdir(bundles)).filter((name) => name.endsWith('.map'));
      assert.ok(names.length, `Metro source map missing for ${platform}`);
      const maps = await Promise.all(names.map(async (name) => JSON.parse(await readFile(join(bundles, name), 'utf8'))));
      const sources = maps.flatMap(({ sources }) => sources).filter(Boolean).map((path) => path.replaceAll('\\', '/'));
      for (const component of ['index', 'theme', 'Button', 'TextInput', 'primitives', 'layout', 'IconButton', 'Switch', 'selection', 'SearchInput']) {
        assert.ok(sources.some((path) => path.includes(`packages/native/src/${component}.tsx`)), component);
      }
      assert.ok(sources.some((path) => path.includes('native-adapter/src/runtime.ts')));
      assert.deepEqual(sources.filter((path) => forbidden.test(path)), [], `${platform} contains a forbidden module`);
      console.log(`${platform}: audited ${sources.length} Metro module paths`);
    }
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});
