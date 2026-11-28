import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function manifest(project) {
  return JSON.parse(readFileSync(new URL(`../../apps/${project}/package.json`, import.meta.url)));
}

test('each playground declares independent Nx targets for development, checks and builds', () => {
  for (const project of ['playground-web', 'playground-next', 'playground-native']) {
    const app = manifest(project);
    assert.equal(app.name, project);
    assert.equal(app.private, true);
    assert.deepEqual(app.nx.tags, [project === 'playground-native' ? 'layer:app-native' : 'layer:app-web']);

    for (const target of ['dev', 'typecheck', 'build']) {
      assert.ok(app.scripts[target]?.trim(), `${project} needs a ${target} target`);
    }
  }
});

test('Web and Native playground manifests declare only their own platform frameworks', () => {
  const native = manifest('playground-native');
  for (const name of Object.keys(native.dependencies)) {
    assert.doesNotMatch(name, /^(?:react-dom$|next$|@mui\/|@emotion\/)/);
  }
  assert.ok(native.dependencies.expo);
  assert.ok(native.dependencies['react-native']);

  for (const project of ['playground-web', 'playground-next']) {
    const web = manifest(project);
    for (const name of Object.keys(web.dependencies)) {
      assert.doesNotMatch(name, /^(?:expo$|expo-|react-native$|@expo\/|@react-native\/)/);
    }
    assert.equal(web.dependencies.react, web.dependencies['react-dom']);
  }
});
