// Puts one folder of the GitHub Pages site on the gh-pages branch, or removes a preview, and leaves every other folder
// as it is. Deploying a Release also rebuilds the index at /, and fails when that Release is already there (ADR 0018).
// Run it in a clone of the repository whose origin it can push to, as the workflows' checkout.
// Usage: node scripts/publish-pages.mjs deploy preview/pr-<n> <dir>
//        node scripts/publish-pages.mjs deploy v/<semver> <dir>
//        node scripts/publish-pages.mjs remove preview/pr-<n>
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { catalogIndex } from './catalog-index.ts';
import { readRelease, SEMVER } from './releases.ts';

const BRANCH = 'gh-pages';
const ATTEMPTS = 3;
const USAGE = 'Usage: node scripts/publish-pages.mjs deploy (preview/pr-<n> | v/<semver>) <dir> | remove preview/pr-<n>';

const [command, sitePath, dir] = process.argv.slice(2);
assert.ok((command === 'deploy' && dir) || (command === 'remove' && !dir), USAGE);
// The version when the path is a Release's folder.
const version = sitePath?.startsWith('v/') ? sitePath.slice('v/'.length) : undefined;
if (version === undefined) assert.match(sitePath ?? '', /^preview\/pr-[1-9][0-9]*$/, `${USAGE}\nThe path must look like preview/pr-12 or v/1.2.0.`);
else {
  assert.equal(command, 'deploy', 'A published Release is never removed.');
  assert.match(version, SEMVER, `${USAGE}\nThe path must look like v/1.2.0.`);
}
if (command === 'deploy') assert.ok(existsSync(join(dir, 'index.html')) && statSync(dir).isDirectory(), `${dir} is not a built site: it has no index.html.`);
if (version !== undefined) readRelease(dir, version);

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

// Another run (a preview of another pull request, its cleanup or a Release) may push between our fetch and our push.
// We start again from its commit, so the index also lists a Release it added. Any other push failure stops the script.
for (let attempt = 1; publish() === 'lost race'; attempt++) {
  if (attempt === ATTEMPTS) throw new Error(`Other runs pushed to ${BRANCH} first ${ATTEMPTS} times; run this again.`);
  console.warn(`Another run pushed to ${BRANCH} first, trying again from its commit.`);
}

function publish() {
  const { base, remote } = latestPagesCommit();
  const temp = mkdtempSync(join(tmpdir(), 'gh-pages-'));
  const worktree = join(temp, 'site');
  try {
    git('.', 'worktree', 'add', '-q', '--detach', worktree, base);
    const target = join(worktree, sitePath);
    if (version !== undefined) assert.ok(!existsSync(target), `${sitePath} is already on ${BRANCH}. A published Release never changes.`);
    rmSync(target, { recursive: true, force: true });
    if (command === 'deploy') cpSync(resolve(dir), target, { recursive: true });
    if (version !== undefined) {
      const folder = join(worktree, 'v');
      writeFileSync(join(worktree, 'index.html'), catalogIndex(readdirSync(folder).map((name) => readRelease(join(folder, name), name))));
    }
    // -f: the site is the build output, so the repository's ignore rules do not apply to it.
    git(worktree, 'add', '-A', '-f', '.');
    if (git(worktree, 'status', '--porcelain') === '') {
      console.log(`${sitePath} on ${BRANCH} is already up to date.`);
      return 'done';
    }
    git(worktree, 'commit', '-q', '-m', `${command === 'deploy' ? 'Deploy' : 'Remove'} ${sitePath}`);
    try {
      git(worktree, 'push', '-q', 'origin', `HEAD:refs/heads/${BRANCH}`);
    } catch (error) {
      if (remotePagesCommit() === remote) throw error;
      return 'lost race';
    }
    console.log(`${command === 'deploy' ? 'Deployed' : 'Removed'} ${sitePath} on ${BRANCH}.`);
    return 'done';
  } finally {
    rmSync(temp, { recursive: true, force: true });
    git('.', 'worktree', 'prune');
  }
}

// The commit gh-pages points to on origin, or '' when it does not exist.
function remotePagesCommit() {
  return git('.', 'ls-remote', 'origin', `refs/heads/${BRANCH}`).split('\t')[0];
}

// The commit to build on, and what origin's gh-pages was when we read it. Without a gh-pages branch, the base is a
// first commit with only .nojekyll, which stops GitHub Pages from running Jekyll and dropping files that start with _.
function latestPagesCommit() {
  if (remotePagesCommit() === '') {
    const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], { input: '', encoding: 'utf8' }).trim();
    const tree = execFileSync('git', ['mktree'], { input: `100644 blob ${blob}\t.nojekyll\n`, encoding: 'utf8' }).trim();
    return { base: git('.', 'commit-tree', tree, '-m', 'Start the GitHub Pages site'), remote: '' };
  }
  // Only the latest commit: the history holds every earlier preview.
  git('.', 'fetch', '-q', '--depth=1', 'origin', `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`);
  const base = git('.', 'rev-parse', `refs/remotes/origin/${BRANCH}`);
  return { base, remote: base };
}
