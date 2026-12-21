import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../../scripts/release-notes.ts', import.meta.url));
const CHANGELOG = `# Changelog

## Unreleased

- Not released yet.

## 1.5.0

- Stable change.

### Migration

Rename the import.

## 1.5.0-rc.1

- Candidate change.

## 1.4.0
`;

function notes(t, args, designVersion = '{ "designVersion": 7 }') {
  const root = mkdtempSync(join(tmpdir(), 'release-notes-'));
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(join(root, 'distribution'));
  mkdirSync(join(root, 'packages/figma-tokens'), { recursive: true });
  writeFileSync(join(root, 'distribution/CHANGELOG.md'), CHANGELOG);
  writeFileSync(join(root, 'packages/figma-tokens/design-version.json'), designVersion);
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: root, encoding: 'utf8' });
}

test('the notes show the Design Version, the catalog and only this version\'s changelog', (t) => {
  const result = notes(t, ['1.5.0', 'https://example.com/v/1.5.0/']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `**Design Version 7** · [Design Catalog](https://example.com/v/1.5.0/) · [What changed in the design](https://example.com/v/1.5.0/?path=/story/changes--changes)

- Stable change.

### Migration

Rename the import.
`);
});

test('a prerelease gets its own section, not the stable one', (t) => {
  const { stdout } = notes(t, ['1.5.0-rc.1', 'https://example.com/']);
  assert.match(stdout, /Candidate change/);
  assert.doesNotMatch(stdout, /Stable change/);
});

test('a version without changelog notes is refused', (t) => {
  for (const version of ['1.6.0', '1.5', '1.4.0']) {
    const result = notes(t, [version, 'https://example.com/']);
    assert.notEqual(result.status, 0, version);
    assert.match(result.stderr, /CHANGELOG\.md has no notes under/);
  }
});

test('a Design Version that is not a whole number is refused', (t) => {
  for (const file of ['{}', '{ "designVersion": "7" }']) {
    const result = notes(t, ['1.5.0', 'https://example.com/'], file);
    assert.notEqual(result.status, 0, file);
    assert.match(result.stderr, /design-version\.json/);
  }
});
