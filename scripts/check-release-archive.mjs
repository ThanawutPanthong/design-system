// Installs a built SDK archive in an empty npm project and checks that it carries the expected design.
// package:verify proves the packaging with the reference design; this checks the archive that is published.
// Usage: node scripts/check-release-archive.mjs <archive.tgz> <config.json> [tag]
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const [archive, config, tag] = process.argv.slice(2);
assert.ok(archive && config, 'Usage: node scripts/check-release-archive.mjs <archive.tgz> <config.json> [tag]');

const manifest = JSON.parse(await readFile(new URL('../distribution/package.json', import.meta.url), 'utf8'));
if (tag) assert.equal(tag, `v${manifest.version}`, `The tag ${tag} does not match the package version ${manifest.version}.`);

const consumer = await mkdtemp(join(tmpdir(), 'design-sdk-release-'));
try {
  await writeFile(join(consumer, 'package.json'), '{"name":"release-check","private":true,"type":"module"}\n');
  await run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', resolve(archive)], { cwd: consumer });

  const root = join(consumer, 'node_modules', manifest.name);
  const installed = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  assert.deepEqual([installed.name, installed.version], [manifest.name, manifest.version]);
  assert.equal(installed.private, undefined, 'npm refuses to publish a private package.');

  const expected = JSON.parse(await readFile(config, 'utf8'));
  const bundled = JSON.parse(await readFile(join(root, 'dist/config/design-system.json'), 'utf8'));
  assert.deepEqual(bundled, expected, `The archive does not bundle ${config}.`);

  // The token and schema entries need no framework peers, so plain Node can load them.
  const script = `
    const { getDesignTokens, availableModes } = await import('${manifest.name}/tokens');
    const { validateDesignSystem } = await import('${manifest.name}/schema');
    const config = JSON.parse(await (await import('node:fs/promises')).readFile('${join(root, 'dist/config/design-system.json')}', 'utf8'));
    if (!validateDesignSystem(config).ok) throw new Error('The bundled configuration is invalid.');
    if (Object.keys(getDesignTokens()).length === 0) throw new Error('The token entry returned no tokens.');
    console.log(availableModes.join(', '));
  `;
  const { stdout } = await run(process.execPath, ['--input-type=module', '-e', script], { cwd: consumer });
  console.log(`${manifest.name}@${manifest.version} installs, bundles ${expected.metadata.name} ${expected.metadata.version}, modes: ${stdout.trim()}`);
} finally {
  await rm(consumer, { recursive: true, force: true });
}
