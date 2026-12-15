// Builds the Design Catalog of one configuration as a static folder that works under any sub-path.
// The folder never contains Figma images or font files, because the catalog is public.
// Run: node scripts/build-catalog.ts --config <json> (--release <semver> | --preview pr-<n>) --design-version <n> --out <dir>

import { execFileSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const USAGE = 'Usage: pnpm catalog:build --config <json> (--release <semver> | --preview pr-<n>) --design-version <n> --out <dir>';
// A semver version with an optional prerelease. Build metadata (+...) is refused: a Pages path should not carry it.
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;
const FORBIDDEN = /\.(png|jpe?g|gif|webp|avif|woff2?|ttf|otf|eot)$/i;
const ROOT = resolve(import.meta.dirname, '..');

function readOptions() {
  const { values } = parseArgs({
    options: {
      config: { type: 'string' }, release: { type: 'string' }, preview: { type: 'string' },
      'design-version': { type: 'string' }, out: { type: 'string' },
    },
  });
  const { config, release, preview, out } = values;
  const designVersion = values['design-version'];
  if (!config || !out || !designVersion || Boolean(release) === Boolean(preview)) throw new Error(USAGE);
  if (release && !SEMVER.test(release)) throw new Error(`--release must be a semver version such as 1.2.0, not "${release}".`);
  if (preview && !/^pr-[1-9]\d*$/.test(preview)) throw new Error(`--preview must look like pr-12, not "${preview}".`);
  if (!/^(0|[1-9]\d*)$/.test(designVersion)) throw new Error(`--design-version must be a whole number, not "${designVersion}".`);
  return { config: resolve(config), out: resolve(out), designVersion, label: release ? `Release ${release}` : `Preview ${preview}` };
}

async function files(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
}

try {
  const { config, out, designVersion, label } = readOptions();
  // Never empty a folder: a wrong --out must not delete anything, and a published Release must not change.
  const existing = await readdir(out).catch((error: unknown) => {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
    throw error;
  });
  if (existing.length) throw new Error(`${out} is not empty. Build the catalog into a new folder.`);

  // The Web SDK reads its generated theme from packages/web/generated, as in pnpm dev:figma.
  execFileSync(process.execPath, ['scripts/compile-design-system.ts', '--web', config, 'packages/web/generated'], { cwd: ROOT, stdio: 'inherit' });
  // A relative base lets the same folder live under /v/<semver>/ or /preview/pr-<n>/.
  execFileSync('pnpm', ['--filter', 'figma-showcase', 'exec', 'vite', 'build', '--mode', 'catalog', '--base', './', '--outDir', out], {
    cwd: ROOT, stdio: 'inherit', env: { ...process.env, VITE_CATALOG_VERSION: label, VITE_DESIGN_VERSION: designVersion },
  });

  const leaked = (await files(out)).filter((file) => FORBIDDEN.test(file));
  if (leaked.length) throw new Error(`The catalog must not contain Figma images or font files:\n${leaked.join('\n')}`);
  console.log(`Built the Design Catalog for ${label} in ${out}.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'The Design Catalog build failed.');
  process.exitCode = 1;
}
