// Builds the Design Catalog of one configuration as a static folder that works under any sub-path.
// The folder never contains Figma images or BBL Sans font files, because the catalog is public.
// The change page compares the configuration with --previous: the previous Release's, or main's for a preview.
// Without --previous it says "first Release".
// A Release's folder also gets a release.json, from which publish-pages.mjs builds the index of all Releases.
// Run: node scripts/build-catalog.ts --config <json> [--previous <json>] (--release <semver> | --preview pr-<n>) --design-version <n> --out <dir>

import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { parseDesignSystem } from '../packages/schema/src/index.ts';
import type { DesignSystemConfig } from '../packages/schema/src/types.ts';
import { describeDesignChanges, listDesignChanges } from './design-changes.ts';
import { readDesignSystem } from './read-design-system.ts';
import { SEMVER } from './releases.ts';
import type { Release } from './releases.ts';

const USAGE = 'Usage: pnpm catalog:build --config <json> [--previous <json>] (--release <semver> | --preview pr-<n>) --design-version <n> --out <dir>';
const FORBIDDEN = /\.(png|jpe?g|gif|webp|avif|woff2?|ttf|otf|eot)$/i;
// The font of Storybook's own interface, which every Storybook build contains.
const STORYBOOK_FONT = /^nunito-sans-[a-z-]+\.woff2$/;
const ROOT = resolve(import.meta.dirname, '..');

function readOptions() {
  const { values } = parseArgs({
    options: {
      config: { type: 'string' }, previous: { type: 'string' }, release: { type: 'string' }, preview: { type: 'string' },
      'design-version': { type: 'string' }, out: { type: 'string' },
    },
  });
  const { config, previous, release, preview, out } = values;
  const designVersion = values['design-version'];
  if (!config || !out || !designVersion || previous === '' || Boolean(release) === Boolean(preview)) throw new Error(USAGE);
  if (release && !SEMVER.test(release)) throw new Error(`--release must be a semver version such as 1.2.0, not "${release}".`);
  if (preview && !/^pr-[1-9]\d*$/.test(preview)) throw new Error(`--preview must look like pr-12, not "${preview}".`);
  if (!/^(0|[1-9]\d*)$/.test(designVersion)) throw new Error(`--design-version must be a whole number, not "${designVersion}".`);
  return { config: resolve(config), previous: previous && resolve(previous), out: resolve(out), designVersion, release, kind: release ? 'release' : 'preview', label: release ? `Release ${release}` : `Preview ${preview}` };
}

async function readConfig(file: string): Promise<DesignSystemConfig> {
  const parsed = parseDesignSystem(await readDesignSystem(file));
  if (!parsed.ok) throw new Error(`${file} is invalid. Run pnpm validate:config ${file}.`);
  return parsed.config;
}

async function files(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
}

try {
  const { config, previous, out, designVersion, release, kind, label } = readOptions();
  // Never empty a folder: a wrong --out must not delete anything, and a published Release must not change.
  const existing = await readdir(out).catch((error: unknown) => {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
    throw error;
  });
  if (existing.length) throw new Error(`${out} is not empty. Build the catalog into a new folder.`);

  // The same report as the Figma pull request body. Storybook bundles it from a file outside the app, see .storybook/main.ts.
  const report = describeDesignChanges(listDesignChanges(previous ? await readConfig(previous) : undefined, await readConfig(config)));
  const scratch = await mkdtemp(join(tmpdir(), 'catalog-changes-'));
  const changesFile = join(scratch, 'design-changes.json');
  try {
    await writeFile(changesFile, JSON.stringify(report));
    // The Web SDK reads its generated theme from packages/web/generated, as in pnpm dev:storybook.
    execFileSync(process.execPath, ['scripts/compile-design-system.ts', '--web', config, 'packages/web/generated'], { cwd: ROOT, stdio: 'inherit' });
    // Storybook uses relative paths, so the same folder can live under /v/<semver>/ or /preview/pr-<n>/.
    execFileSync('pnpm', ['--filter', 'storybook-web', 'exec', 'storybook', 'build', '--output-dir', out, '--disable-telemetry'], {
      cwd: ROOT, stdio: 'inherit', env: { ...process.env, STORYBOOK_CATALOG_KIND: kind, STORYBOOK_CATALOG_LABEL: `${label} · Design Version ${designVersion}`, CATALOG_CHANGES_FILE: changesFile },
    });
  } finally {
    await rm(scratch, { recursive: true });
  }

  const leaked = (await files(out)).filter((file) => FORBIDDEN.test(file) && !STORYBOOK_FONT.test(basename(file)));
  if (leaked.length) throw new Error(`The catalog must not contain Figma images or font files:\n${leaked.join('\n')}`);
  if (release) {
    const entry: Release = { version: release, designVersion: Number(designVersion), date: new Date().toISOString().slice(0, 10) };
    await writeFile(join(out, 'release.json'), `${JSON.stringify(entry)}\n`);
  }
  console.log(`Built the Design Catalog for ${label} in ${out}.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'The Design Catalog build failed.');
  process.exitCode = 1;
}
