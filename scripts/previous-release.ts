// Prints the tag of the Release that this version's Design Catalog compares with, or nothing for the first Release.
// A stable Release compares with the stable one before it, so its change page shows everything a stable app gets by
// upgrading. A prerelease, or a stable Release with no earlier stable one, compares with the Release just before it.
// Run it in a clone of the repository. It reads the tags on origin, because the workflow's checkout has none.
// Usage: node scripts/previous-release.ts <version>
import { execFileSync } from 'node:child_process';
import { compareVersions, isPrerelease, SEMVER } from './releases.ts';

const version = process.argv[2] ?? '';
if (!SEMVER.test(version)) throw new Error('Usage: node scripts/previous-release.ts <version>');

const refs = execFileSync('git', ['ls-remote', '--tags', '--refs', 'origin', 'v*'], { encoding: 'utf8' });
const earlier = refs.split('\n')
  .map((line) => line.split('refs/tags/v')[1] ?? '')
  .filter((tagged) => SEMVER.test(tagged) && compareVersions(tagged, version) < 0)
  .sort(compareVersions);
const earlierStable = earlier.filter((tagged) => !isPrerelease(tagged));
const previous = (isPrerelease(version) ? undefined : earlierStable.at(-1)) ?? earlier.at(-1);
if (previous) console.log(`v${previous}`);
