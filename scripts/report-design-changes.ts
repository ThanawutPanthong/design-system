// Prints the plain-language change list between two configuration files, for the Figma pull request body. When the
// next file fails validation it prints the diagnostics instead, so the designer knows what to fix in Figma.
// In GitHub Actions it also writes valid=true|false to GITHUB_OUTPUT.
// Run: node scripts/report-design-changes.ts <previous.json> <next.json>

import { appendFile } from 'node:fs/promises';
import { parseDesignSystem } from '../packages/schema/src/index.ts';
import type { Diagnostic } from '../packages/schema/src/types.ts';
import { code, formatDesignChanges, listDesignChanges } from './design-changes.ts';
import { readDesignSystem } from './read-design-system.ts';

// GitHub rejects a pull request body over 65,536 characters; the rest of the body needs room too.
const MAX_LENGTH = 60_000;

function shorten(text: string, items: string, rest: string): string {
  if (text.length <= MAX_LENGTH) return text;
  const lines = text.split('\n');
  const kept: string[] = [];
  let size = 0;
  for (const line of lines) {
    if (size + line.length + 1 > MAX_LENGTH) break;
    kept.push(line);
    size += line.length + 1;
  }
  const left = lines.slice(kept.length).filter((line) => line.startsWith('- ')).length;
  return `${kept.join('\n')}\n\n…and ${left} more ${items}. See ${rest} for the rest.\n`;
}

// The validator reports a broken reference once for the base values and again for every Theme mode and platform,
// so a diagnostic is listed once with the places it applies to.
function formatDiagnostics(diagnostics: Diagnostic[]): string {
  const groups = new Map<string, { diagnostic: Diagnostic; places: Set<string> }>();
  for (const diagnostic of diagnostics) {
    const key = JSON.stringify([diagnostic.sourcePath, diagnostic.code, diagnostic.message]);
    const group = groups.get(key) ?? { diagnostic, places: new Set<string>() };
    group.places.add([diagnostic.mode, diagnostic.platform].filter(Boolean).join('/') || 'base');
    groups.set(key, group);
  }
  const lines = [...groups].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, { diagnostic, places }]) =>
    `- ${code(diagnostic.code)} at ${code(diagnostic.sourcePath || '/')}: ${code(diagnostic.message)} (${[...places].sort().join(', ')})`);
  return `The values from Figma do not pass validation. Fix them in Figma and pull again.\n\n${lines.join('\n')}\n`;
}

try {
  const [previousFile, nextFile] = process.argv.slice(2);
  if (!previousFile || !nextFile) throw new Error('Usage: node scripts/report-design-changes.ts <previous.json> <next.json>');
  const previous = parseDesignSystem(await readDesignSystem(previousFile));
  if (!previous.ok) throw new Error(`${previousFile} is invalid. Run pnpm validate:config ${previousFile}.`);
  const next = parseDesignSystem(await readDesignSystem(nextFile));
  process.stdout.write(next.ok
    ? shorten(formatDesignChanges(listDesignChanges(previous.config, next.config)), 'changes', 'the changed files')
    : shorten(formatDiagnostics(next.diagnostics), 'problems', 'pnpm validate:config'));
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `valid=${next.ok}\n`);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Cannot list the design changes.');
  process.exitCode = 1;
}
