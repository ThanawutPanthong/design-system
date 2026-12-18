import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../../scripts/publish-pages.mjs', import.meta.url));
const IDENTITY = { GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' };

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...IDENTITY } });

function writeFiles(dir, files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
}

const PAGES = { '.nojekyll': '', 'index.html': 'index', ...release('1.0.0', 1), 'preview/pr-4/index.html': 'pr 4' };

// A Release's catalog as build-catalog.ts writes it, as files under this folder.
function release(version, designVersion, folder = `v/${version}/`) {
  return { [`${folder}index.html`]: `catalog ${version}`, [`${folder}release.json`]: JSON.stringify({ version, designVersion, date: '2026-12-18' }) };
}

// A bare origin with main and, unless pages is null, a gh-pages branch holding these files, and a clone of it like
// the workflow's checkout.
function repos(t, pages = PAGES) {
  const root = mkdtempSync(join(tmpdir(), 'publish-pages-'));
  t.after(() => rmSync(root, { recursive: true }));
  const origin = join(root, 'origin.git');
  const seed = join(root, 'seed');
  git(root, 'init', '-q', '--bare', '-b', 'main', origin);
  git(root, 'init', '-q', '-b', 'main', seed);
  writeFiles(seed, { 'README.md': 'main' });
  git(seed, 'add', '.');
  git(seed, 'commit', '-qm', 'main');
  git(seed, 'push', '-q', origin, 'main');
  if (pages) {
    git(seed, 'switch', '-q', '--orphan', 'gh-pages');
    writeFiles(seed, pages);
    git(seed, 'add', '.');
    git(seed, 'commit', '-qm', 'pages');
    git(seed, 'push', '-q', origin, 'gh-pages');
  }
  const work = join(root, 'work');
  // Shallow and main only, like actions/checkout.
  git(root, 'clone', '-q', '--depth=1', '--single-branch', '-b', 'main', `file://${origin}`, work);
  const site = (files) => {
    const dir = mkdtempSync(join(root, 'site-'));
    writeFiles(dir, files);
    return dir;
  };
  return { origin, work, site };
}

const publish = (work, ...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: work, encoding: 'utf8', env: { ...process.env, ...IDENTITY } });

// Every file on the gh-pages branch of origin, by path, with its blob id.
function pagesFiles(origin) {
  const files = {};
  for (const line of git(origin, 'ls-tree', '-r', 'gh-pages').trim().split('\n')) {
    const [meta, path] = line.split('\t');
    files[path] = meta.split(' ')[2];
  }
  return files;
}

// The first push to origin finds that another run has just added this file, like a parallel deploy.
function pushFirst(origin, path, content) {
  writeFileSync(join(origin, 'hooks/pre-receive'), `#!/bin/sh
[ -e raced ] && exit 0
touch raced
unset GIT_QUARANTINE_PATH GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
blob=$(printf '${content}' | git hash-object -w --stdin)
git read-tree gh-pages
git update-index --add --cacheinfo 100644,$blob,${path}
tree=$(git write-tree)
rm -f index
commit=$(git commit-tree $tree -p gh-pages -m 'another run')
git update-ref refs/heads/gh-pages $commit
`, { mode: 0o755 });
}

const without = (files, prefix) => Object.fromEntries(Object.entries(files).filter(([path]) => !path.startsWith(prefix)));

test('deploying a preview adds only its folder', (t) => {
  const { origin, work, site } = repos(t);
  // The checkout's ignore rules must not drop files from the built site.
  writeFileSync(join(work, '.git/info/exclude'), '*.js\n');
  const before = pagesFiles(origin);
  const result = publish(work, 'deploy', 'preview/pr-5', site({ 'index.html': 'pr 5', 'assets/app.js': 'app' }));
  assert.equal(result.status, 0, result.stderr);
  const after = pagesFiles(origin);
  assert.deepEqual(without(after, 'preview/pr-5/'), before);
  assert.deepEqual(Object.keys(after).filter((path) => path.startsWith('preview/pr-5/')).sort(), ['preview/pr-5/assets/app.js', 'preview/pr-5/index.html']);
  assert.equal(git(origin, 'show', 'gh-pages:preview/pr-5/index.html'), 'pr 5');
});

test('deploying a preview again replaces its files', (t) => {
  const { origin, work, site } = repos(t);
  assert.equal(publish(work, 'deploy', 'preview/pr-5', site({ 'index.html': 'old', 'assets/old.js': 'old' })).status, 0);
  const result = publish(work, 'deploy', 'preview/pr-5', site({ 'index.html': 'new', 'assets/new.js': 'new' }));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(Object.keys(pagesFiles(origin)).filter((path) => path.startsWith('preview/pr-5/')).sort(), ['preview/pr-5/assets/new.js', 'preview/pr-5/index.html']);
});

test('removing a preview removes only its folder', (t) => {
  const { origin, work } = repos(t, { '.nojekyll': '', 'index.html': 'index', 'v/1.0.0/index.html': 'release', 'preview/pr-4/index.html': 'pr 4', 'preview/pr-5/index.html': 'pr 5', 'preview/pr-50/index.html': 'pr 50' });
  const before = pagesFiles(origin);
  const result = publish(work, 'remove', 'preview/pr-5');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(pagesFiles(origin), without(before, 'preview/pr-5/'));
});

test('removing a preview that is not there changes nothing', (t) => {
  const { origin, work } = repos(t);
  const head = git(origin, 'rev-parse', 'gh-pages');
  const result = publish(work, 'remove', 'preview/pr-5');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(git(origin, 'rev-parse', 'gh-pages'), head, 'no empty commit');
});

test('deploying a Release adds its folder and lists it on the index, and changes nothing else', (t) => {
  const { origin, work, site } = repos(t);
  const before = pagesFiles(origin);
  const result = publish(work, 'deploy', 'v/1.1.0-rc.1', site(release('1.1.0-rc.1', 2, '')));
  assert.equal(result.status, 0, result.stderr);
  const after = pagesFiles(origin);
  assert.deepEqual(without(without(after, 'v/1.1.0-rc.1/'), 'index.html'), without(before, 'index.html'));
  assert.deepEqual(Object.keys(after).filter((path) => path.startsWith('v/1.1.0-rc.1/')).sort(), ['v/1.1.0-rc.1/index.html', 'v/1.1.0-rc.1/release.json']);
  const index = git(origin, 'show', 'gh-pages:index.html');
  assert.match(index, /href="v\/1\.0\.0\/"/);
  assert.match(index, /href="v\/1\.1\.0-rc\.1\/"/);
  assert.equal(git(origin, 'rev-list', '--count', 'gh-pages').trim(), '2', 'one commit for the folder and the index');
});

test('without a stable Release the index opens on the newest prerelease', (t) => {
  const { origin, work, site } = repos(t, null);
  for (const version of ['1.5.0-rc.2', '1.5.0-rc.10', '1.5.0-rc.9']) {
    const result = publish(work, 'deploy', `v/${version}`, site(release(version, 1, '')));
    assert.equal(result.status, 0, result.stderr);
  }
  assert.match(git(origin, 'show', 'gh-pages:index.html'), /<iframe [^>]*src="v\/1\.5\.0-rc\.10\/"/);
});

test('a Release that is already on the site is never overwritten or removed', (t) => {
  const { origin, work, site } = repos(t);
  const head = git(origin, 'rev-parse', 'gh-pages');
  for (const files of [{ ...release('1.0.0', 1, ''), 'index.html': 'other' }, release('1.0.0', 1, '')]) {
    const result = publish(work, 'deploy', 'v/1.0.0', site(files));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /v\/1\.0\.0 is already on gh-pages/);
  }
  assert.notEqual(publish(work, 'remove', 'v/1.0.0').status, 0);
  assert.equal(git(origin, 'rev-parse', 'gh-pages'), head);
});

test('a Release that another run deployed first is not overwritten by the retry', (t) => {
  const { origin, work, site } = repos(t);
  pushFirst(origin, 'v/1.1.0/index.html', 'theirs');
  const result = publish(work, 'deploy', 'v/1.1.0', site(release('1.1.0', 1, '')));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /v\/1\.1\.0 is already on gh-pages/);
  assert.equal(git(origin, 'show', 'gh-pages:v/1.1.0/index.html'), 'theirs');
});

test('a catalog built for another version, or without its release.json, is not deployed as a Release', (t) => {
  const { origin, work, site } = repos(t);
  const head = git(origin, 'rev-parse', 'gh-pages');
  for (const files of [release('1.2.0', 1, ''), { 'index.html': 'preview' }]) {
    const result = publish(work, 'deploy', 'v/1.1.0', site(files));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /release\.json/);
  }
  assert.equal(git(origin, 'rev-parse', 'gh-pages'), head);
});

test('paths other than a preview or Release folder are refused', (t) => {
  const { origin, work, site } = repos(t);
  const head = git(origin, 'rev-parse', 'gh-pages');
  const dir = site({ 'index.html': 'x' });
  for (const path of ['', '.', 'v', 'v/1.1', 'v/v1.1.0', 'v/1.1.0/..', 'v/1.1.0/assets', 'v/1.1.0+build', 'preview', 'preview/pr-0', 'preview/pr-5/..', '../preview/pr-5', 'preview/pr-5/assets', '/preview/pr-5']) {
    const result = publish(work, 'deploy', path, dir);
    assert.notEqual(result.status, 0, `deploy ${JSON.stringify(path)}`);
    assert.notEqual(publish(work, 'remove', path).status, 0, `remove ${JSON.stringify(path)}`);
  }
  assert.equal(git(origin, 'rev-parse', 'gh-pages'), head);
});

test('a folder without index.html is not deployed', (t) => {
  const { origin, work, site } = repos(t);
  const head = git(origin, 'rev-parse', 'gh-pages');
  const result = publish(work, 'deploy', 'preview/pr-5', site({ 'assets/app.js': 'app' }));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /no index\.html/);
  assert.equal(git(origin, 'rev-parse', 'gh-pages'), head);
});

test('the first deploy starts gh-pages with .nojekyll and leaves main alone', (t) => {
  const { origin, work, site } = repos(t, null);
  const main = git(origin, 'rev-parse', 'main');
  const result = publish(work, 'deploy', 'preview/pr-5', site({ 'index.html': 'pr 5' }));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(Object.keys(pagesFiles(origin)).sort(), ['.nojekyll', 'preview/pr-5/index.html']);
  assert.equal(git(origin, 'rev-list', '--count', 'gh-pages').trim(), '2');
  assert.equal(git(origin, 'rev-parse', 'main'), main);
  assert.equal(git(work, 'status', '--porcelain'), '', 'the checkout is left clean');
  assert.equal(git(work, 'worktree', 'list').trim().split('\n').length, 1, 'the temporary worktree is removed');
});

test('a push that loses a race to another run is retried on top of it', (t) => {
  const { origin, work, site } = repos(t);
  pushFirst(origin, 'preview/pr-9/index.html', 'pr 9');
  const result = publish(work, 'deploy', 'preview/pr-5', site({ 'index.html': 'pr 5' }));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /trying again/);
  const files = pagesFiles(origin);
  assert.ok(files['preview/pr-9/index.html'] && files['preview/pr-5/index.html'] && files['v/1.0.0/index.html']);
});

test('a push refused for another reason is not retried', (t) => {
  const { origin, work, site } = repos(t);
  writeFileSync(join(origin, 'hooks/pre-receive'), '#!/bin/sh\necho "refused by policy" >&2\nexit 1\n', { mode: 0o755 });
  const result = publish(work, 'deploy', 'preview/pr-5', site({ 'index.html': 'pr 5' }));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /refused by policy/);
  assert.doesNotMatch(result.stderr, /trying again/);
});

test('a failed fetch reports its own error and leaves no temporary folder', (t) => {
  const { work, site } = repos(t);
  const temp = mkdtempSync(join(tmpdir(), 'publish-pages-tmp-'));
  t.after(() => rmSync(temp, { recursive: true }));
  git(work, 'remote', 'set-url', 'origin', join(temp, 'missing.git'));
  const result = spawnSync(process.execPath, [SCRIPT, 'deploy', 'preview/pr-5', site({ 'index.html': 'pr 5' })], { cwd: work, encoding: 'utf8', env: { ...process.env, ...IDENTITY, TMPDIR: temp } });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /missing\.git/);
  assert.doesNotMatch(result.stderr, /is not a working tree/);
  assert.deepEqual(readdirSync(temp), []);
});
