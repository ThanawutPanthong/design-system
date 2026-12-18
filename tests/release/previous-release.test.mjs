import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../../scripts/previous-release.ts', import.meta.url));
const IDENTITY = { GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' };
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...IDENTITY } });

// Runs the script in a repository whose origin has these tags. The tags are on origin only, as in a shallow checkout.
function previous(t, tags, version) {
  const root = mkdtempSync(join(tmpdir(), 'previous-release-'));
  t.after(() => rmSync(root, { recursive: true }));
  const origin = join(root, 'origin.git');
  const work = join(root, 'work');
  git(root, 'init', '-q', '--bare', origin);
  git(root, 'init', '-q', '-b', 'main', work);
  git(work, 'commit', '-q', '--allow-empty', '-m', 'main');
  git(work, 'remote', 'add', 'origin', origin);
  if (tags.length) git(work, 'push', '-q', 'origin', ...tags.map((tag) => `HEAD:refs/tags/${tag}`));
  return spawnSync(process.execPath, [SCRIPT, version], { cwd: work, encoding: 'utf8' });
}

const cases = [
  ['the first Release has none', [], '1.5.0-rc.1', ''],
  ['a prerelease follows the Release just before it', ['v1.4.0', 'v1.5.0-rc.2', 'v1.5.0-rc.10'], '1.5.0-rc.11', 'v1.5.0-rc.10'],
  ['the first prerelease of a version follows the stable one before it', ['v1.4.0', 'v1.10.0', 'v1.9.0'], '1.11.0-rc.1', 'v1.10.0'],
  ['a stable Release follows the stable one before it, not its own candidates', ['v1.4.0', 'v1.5.0-rc.1', 'v1.5.0-rc.2'], '1.5.0', 'v1.4.0'],
  ['the first stable Release follows its last candidate', ['v1.5.0-rc.1', 'v1.5.0-rc.2'], '1.5.0', 'v1.5.0-rc.2'],
  ['a patch of an older line ignores newer Releases', ['v1.4.0', 'v1.5.0', 'v2.0.0'], '1.4.1', 'v1.4.0'],
  ['the version itself and other tags do not count', ['v1.4.0', 'v1.5.0', 'v-old', 'vnext', '1.4.9'], '1.5.0', 'v1.4.0'],
];
for (const [name, tags, version, expected] of cases) {
  test(name, (t) => {
    const result = previous(t, tags, version);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), expected);
  });
}

test('a missing or malformed version is refused', (t) => {
  for (const version of ['', 'v1.5.0', '1.5']) assert.notEqual(previous(t, [], version).status, 0, version);
});
