import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../../scripts/check-release-version.mjs', import.meta.url));
const IDENTITY = { GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' };

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...IDENTITY } });

// A repository whose manifest says 1.5.0-rc.1, with these tags on origin only, and a registry that holds these versions.
async function release(t, { tags = [], published = [], status } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'release-version-'));
  t.after(() => rmSync(root, { recursive: true }));

  const server = createServer((request, response) => {
    const found = published.length > 0;
    response.writeHead(status ?? (found ? 200 : 404), { 'content-type': 'application/json' });
    response.end(JSON.stringify(found ? {
      name: '@acme/sdk',
      'dist-tags': { latest: published.at(-1) },
      versions: Object.fromEntries(published.map((version) => [version, { name: '@acme/sdk', version }])),
    } : { error: 'refused' }));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());

  const origin = join(root, 'origin.git');
  const work = join(root, 'work');
  git(root, 'init', '-q', '--bare', origin);
  git(root, 'init', '-q', '-b', 'main', work);
  mkdirSync(join(work, 'distribution'));
  writeFileSync(join(work, 'distribution/package.json'), JSON.stringify({
    name: '@acme/sdk', version: '1.5.0-rc.1', publishConfig: { registry: `http://127.0.0.1:${server.address().port}` },
  }));
  git(work, 'add', '.');
  git(work, 'commit', '-qm', 'main');
  git(work, 'remote', 'add', 'origin', origin);
  for (const tag of tags) git(work, 'push', '-q', 'origin', `HEAD:refs/tags/${tag}`);

  // Not spawnSync: it would block the registry above.
  return (...args) => new Promise((done) => {
    const env = { ...process.env, npm_config_fetch_retries: '0', npm_config_cache: join(root, 'npm-cache') };
    execFile(process.execPath, [SCRIPT, ...args], { cwd: work, env }, (error, stdout, stderr) => done({ status: error ? error.code : 0, stdout, stderr }));
  });
}

test('a version that matches the manifest and is new can be released', async (t) => {
  const check = await release(t);
  const result = await check('1.5.0-rc.1');
  assert.equal(result.status, 0, result.stderr);
});

test('a version that differs from the manifest is refused', async (t) => {
  const check = await release(t);
  for (const version of ['1.5.0', 'v1.5.0-rc.1']) {
    const result = await check(version);
    assert.notEqual(result.status, 0, version);
    assert.match(result.stderr, /distribution\/package\.json has 1\.5\.0-rc\.1/);
  }
});

test('a version whose tag is already on origin is refused', async (t) => {
  const check = await release(t, { tags: ['v1.5.0-rc.1'] });
  const result = await check('1.5.0-rc.1');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /tag v1\.5\.0-rc\.1 already exists/);
});

test('a version that is already in the registry is refused', async (t) => {
  const check = await release(t, { published: ['1.5.0-rc.1'] });
  const result = await check('1.5.0-rc.1');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /1\.5\.0-rc\.1 is already published/);
});

test('other tags and published versions do not block a new version', async (t) => {
  const check = await release(t, { tags: ['v1.4.0', 'v1.5.0-rc.10'], published: ['1.4.0', '1.5.0-rc.10'] });
  const result = await check('1.5.0-rc.1');
  assert.equal(result.status, 0, result.stderr);
});

test('a registry error is not read as a new version', async (t) => {
  for (const status of [401, 403, 500]) {
    const check = await release(t, { status });
    const result = await check('1.5.0-rc.1');
    assert.notEqual(result.status, 0, `${status}`);
    assert.match(result.stderr, /Could not check/);
  }
});
