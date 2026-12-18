import { compareVersions, isPrerelease } from './releases.ts';
import type { Release } from './releases.ts';

/**
 * The page at / of the Design Catalog site. It lists every Release by Design Version, newest first, and shows the
 * catalog of the latest stable Release, or of the newest prerelease while there is no stable one.
 * The values need no HTML escaping: readRelease and the folder names allow only versions, numbers and dates.
 */
export function catalogIndex(releases: Release[]): string {
  const newestFirst = [...releases].sort((a, b) => compareVersions(b.version, a.version));
  const latestStable = newestFirst.find(({ version }) => !isPrerelease(version));
  const opened = latestStable ?? newestFirst[0];
  if (!opened) throw new Error('The catalog index needs at least one Release.');

  const designVersions = [...new Set(releases.map(({ designVersion }) => designVersion))].sort((a, b) => b - a);
  const item = (release: Release) => {
    const label = release === latestStable ? ' <strong>latest stable</strong>' : isPrerelease(release.version) ? ' <em>prerelease</em>' : '';
    return `        <li><a href="v/${release.version}/" target="catalog">${release.version}</a>${label} <time>${release.date}</time></li>`;
  };
  const groups = designVersions.map((designVersion) => `      <h2 id="design-${designVersion}">Design Version ${designVersion}</h2>
      <ul aria-labelledby="design-${designVersion}">
${newestFirst.filter((release) => release.designVersion === designVersion).map(item).join('\n')}
      </ul>`);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>BBL Design Catalog</title>
    <style>
      body { display: flex; height: 100vh; margin: 0; font-family: system-ui, sans-serif; }
      nav { box-sizing: border-box; flex: 0 0 16rem; padding: 1rem; overflow: auto; border-inline-end: 1px solid; }
      h1 { font-size: 1.25rem; }
      h2 { font-size: 1rem; }
      ul { padding: 0; list-style: none; }
      li { margin-block: 0.75rem; }
      time { display: block; font-size: 0.875rem; }
      iframe { flex: 1; min-width: 0; min-height: 0; border: 0; }
      @media (max-width: 48rem) {
        body { flex-direction: column; }
        nav { flex: 0 0 auto; max-height: 35vh; border-inline-end: 0; border-block-end: 1px solid; }
      }
    </style>
  </head>
  <body>
    <nav aria-label="Releases">
      <h1>BBL Design Catalog</h1>
${groups.join('\n')}
    </nav>
    <iframe name="catalog" title="Design Catalog of the selected Release" src="v/${opened.version}/"></iframe>
  </body>
</html>
`;
}
