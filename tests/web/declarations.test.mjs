import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../../', import.meta.url));

test('the emitted Web declarations retain the generated MUI augmentation', async () => {
  const output = await mkdtemp(join(tmpdir(), 'design-web-declarations-'));
  try {
    await run(process.execPath, [
      join(root, 'node_modules/typescript/bin/tsc'), '-p', 'packages/web/tsconfig.json',
      '--declaration', '--emitDeclarationOnly', '--noEmit', 'false', '--rootDir', 'packages/web', '--outDir', output,
    ], { cwd: root });
    const theme = await readFile(join(output, 'src/theme.d.ts'), 'utf8');
    assert.match(theme, /import ['"]\.\.\/generated\/web\/augmentation['"]/);
    const augmentation = await readFile(join(output, 'generated/web/augmentation.d.ts'), 'utf8');
    assert.match(augmentation, /interface BreakpointOverrides/);
    assert.match(augmentation, /"tablet": true/);
    assert.match(augmentation, /interface TypographyPropsVariantOverrides/);
    assert.match(augmentation, /"eyebrow": true/);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});
