// Prints the GitHub Release notes of a version: its Design Version, its Design Catalog and its changelog section.
// Run it in the repository root.
// Usage: node scripts/release-notes.ts <version> <catalog-url>
import { readFileSync } from 'node:fs';

const [version, catalogUrl] = process.argv.slice(2);
if (!version || !catalogUrl) throw new Error('Usage: node scripts/release-notes.ts <version> <catalog-url>');

const { designVersion } = JSON.parse(readFileSync('packages/figma-tokens/design-version.json', 'utf8')) as { designVersion?: unknown };
if (!Number.isInteger(designVersion)) throw new Error('packages/figma-tokens/design-version.json needs a whole-number designVersion.');
const section = readFileSync('distribution/CHANGELOG.md', 'utf8').split(/^## /m).find((text) => text.split('\n')[0]?.trim() === version);
const notes = section?.slice(section.indexOf('\n')).trim();
if (!notes) throw new Error(`distribution/CHANGELOG.md has no notes under "## ${version}".`);

console.log(`**Design Version ${designVersion}** · [Design Catalog](${catalogUrl}) · [What changed in the design](${catalogUrl}?path=/story/changes--changes)\n\n${notes}`);
