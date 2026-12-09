// Report where the BBL recipes differ from the Figma components (ADR 0014). It reports without failing.
// Run after pnpm fetch:figma and pnpm tokens: pnpm check:figma

import { access, readFile } from 'node:fs/promises';
import { createDesignSystemEngineFromJson } from '../packages/core/src/index.ts';
import { checkComponents, formatReport, readMapping, readSnapshot } from './figma-check.ts';
import { readDesignSystem } from './read-design-system.ts';

const readJson = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, 'utf8'));
const SNAPSHOT = 'packages/figma-tokens/snapshot/components.json';

try {
  const result = createDesignSystemEngineFromJson(await readDesignSystem('configs/design-system.bbl.json'));
  if (!result.ok) throw new Error('configs/design-system.bbl.json is invalid. Run pnpm validate:config.');
  await access(SNAPSHOT).catch(() => { throw new Error(`${SNAPSHOT} is missing. Run pnpm fetch:figma and pnpm tokens in packages/figma-tokens.`); });
  const snapshot = readSnapshot(await readJson(SNAPSHOT));
  const mapping = readMapping(await readJson('packages/figma-tokens/figma-components.json'));
  process.stdout.write(formatReport(checkComponents(snapshot, mapping, result.engine)));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'The Figma check failed.');
  process.exitCode = 1;
}
