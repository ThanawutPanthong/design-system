import { parseDesignSystem } from '../packages/schema/src/index.ts';
import { readDesignSystem } from './read-design-system.ts';

const requested = process.argv.slice(2);
const files = requested.length ? requested : [
  'configs/design-system.json', 'configs/design-system.template.json', 'configs/design-system.retro.json',
  'configs/design-system.bbl.json',
];

for (const file of files) {
  try {
    const result = parseDesignSystem(await readDesignSystem(file));
    if (result.ok) {
      console.log(`${file} valid`);
      continue;
    }
    process.exitCode = 1;
    for (const item of result.diagnostics) {
      const context = [item.mode, item.platform].filter(Boolean).join('/');
      console.error(`${file} ${item.sourcePath || '/'} [${item.code}]${context ? ` (${context})` : ''} ${item.message}`);
    }
  } catch (error) {
    process.exitCode = 1;
    console.error(`${file} [READ_CONFIG_FAILED] ${error instanceof Error ? error.message : 'Cannot read configuration.'}`);
  }
}
