// Checks, before a release publishes anything, that its version is the one in distribution/package.json and is new.
// Run it in the repository root.
// Usage: node scripts/check-release-version.mjs <version>
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const version = process.argv[2];
assert.ok(version, 'Usage: node scripts/check-release-version.mjs <version>');

const manifest = JSON.parse(readFileSync('distribution/package.json', 'utf8'));
assert.equal(version, manifest.version, `The release version is ${version}, but distribution/package.json has ${manifest.version}.`);

const tag = `v${version}`;
const remoteTag = execFileSync('git', ['ls-remote', 'origin', `refs/tags/${tag}`], { encoding: 'utf8' });
assert.equal(remoteTag, '', `The tag ${tag} already exists on origin.`);

// The scope's registry is passed because npm ignores publishConfig here and would ask npmjs.org, which never has it.
const scope = manifest.name.split('/')[0];
const view = spawnSync('npm', ['view', `${manifest.name}@${version}`, 'version', '--json', `--${scope}:registry=${manifest.publishConfig.registry}`], { encoding: 'utf8' });
assert.notEqual(view.status, 0, `${manifest.name}@${version} is already published.`);
// Only "not found" means that the version is new; a refused token or an outage does not.
assert.match(view.stdout ?? '', /"code": "E404"/, `Could not check ${manifest.publishConfig.registry} for ${manifest.name}@${version}:\n${view.stderr ?? view.error}`);

console.log(`${manifest.name}@${version} can be released.`);
