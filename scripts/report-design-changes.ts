// Prints the plain-language change list between two configuration files, for the Figma pull request body.
// Run: node scripts/report-design-changes.ts <previous.json> <next.json>

import { parseDesignSystem } from '../packages/schema/src/index.ts';
import type { DesignSystemConfig } from '../packages/schema/src/types.ts';
import { formatDesignChanges, listDesignChanges } from './design-changes.ts';
import { readDesignSystem } from './read-design-system.ts';

// GitHub rejects a pull request body over 65,536 characters; the rest of the body needs room too.
const MAX_LENGTH = 60_000;

async function read(file: string): Promise<DesignSystemConfig> {
  const result = parseDesignSystem(await readDesignSystem(file));
  if (!result.ok) throw new Error(`${file} is invalid. Run pnpm validate:config ${file}.`);
  return result.config;
}

function shorten(text: string): string {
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
  return `${kept.join('\n')}\n\n…and ${left} more changes. See the changed files for the rest.\n`;
}

try {
  const [previous, next] = process.argv.slice(2);
  if (!previous || !next) throw new Error('Usage: node scripts/report-design-changes.ts <previous.json> <next.json>');
  process.stdout.write(shorten(formatDesignChanges(listDesignChanges(await read(previous), await read(next)))));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Cannot list the design changes.');
  process.exitCode = 1;
}
