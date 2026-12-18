// What the Release scripts share: version syntax and order, and the release.json file in each Release's Design Catalog.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A semver version with an optional prerelease. Build metadata (+...) is refused: a Pages path should not carry it.
export const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;

export interface Release {
  version: string;
  designVersion: number;
  /** The day the catalog was built, as YYYY-MM-DD. */
  date: string;
}

export const isPrerelease = (version: string) => version.includes('-');

const numeric = new Intl.Collator('en', { numeric: true });

/** Orders versions from oldest to newest: 1.5.0-rc.2, 1.5.0-rc.10, 1.5.0, 1.10.0. */
export function compareVersions(a: string, b: string): number {
  const [coreA = '', preA] = split(a);
  const [coreB = '', preB] = split(b);
  const core = numeric.compare(coreA, coreB);
  if (core !== 0) return core;
  if (preA === undefined || preB === undefined) return Number(preB !== undefined) - Number(preA !== undefined);
  return numeric.compare(preA, preB);
}

function split(version: string): [string, string?] {
  const dash = version.indexOf('-');
  return dash === -1 ? [version] : [version.slice(0, dash), version.slice(dash + 1)];
}

/** Reads release.json from a Release's catalog folder and checks that it describes this version. */
export function readRelease(folder: string, version: string): Release {
  if (!SEMVER.test(version)) throw new Error(`${folder} is not named after a semver version.`);
  const file = join(folder, 'release.json');
  let release: Partial<Release>;
  try {
    release = JSON.parse(readFileSync(file, 'utf8')) as Partial<Release>;
  } catch (error) {
    throw new Error(`The catalog of Release ${version} needs a release.json.`, { cause: error });
  }
  const { designVersion, date } = release;
  if (release.version !== version) throw new Error(`The release.json of Release ${version} says ${release.version}.`);
  if (!Number.isInteger(designVersion) || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
    throw new Error(`The release.json of Release ${version} needs a whole-number designVersion and a YYYY-MM-DD date.`);
  }
  return { version, designVersion: designVersion as number, date: date as string };
}
