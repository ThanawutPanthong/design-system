import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESLint } from 'eslint';

const eslint = new ESLint();

for (const { filePath, allowed, forbidden } of [
  {
    filePath: 'apps/playground-web/main.tsx',
    allowed: '@mui/material',
    forbidden: 'react-native',
  },
  {
    filePath: 'apps/playground-native/index.ts',
    allowed: 'expo',
    forbidden: '@mui/material',
  },
  {
    filePath: 'packages/native/src/index.tsx',
    allowed: 'react-native',
    forbidden: '@mui/material',
  },
]) {
  test(`Nx rejects cross-platform imports from ${filePath}`, async () => {
    const [result] = await eslint.lintText(
      `import '${allowed}';\nimport '${forbidden}';\n`,
      { filePath },
    );

    const diagnostics = result.messages.filter(({ ruleId }) => ruleId === '@nx/enforce-module-boundaries');
    assert.ok(diagnostics.every(({ line }) => line === 2), JSON.stringify(result.messages));
    const bannedImportLines = diagnostics
      .filter(({ messageId }) => messageId === 'bannedExternalImportsViolation')
      .map(({ line }) => line);
    assert.deepEqual(bannedImportLines, [2], JSON.stringify(result.messages));
  });
}

test('the core layer rejects a platform framework import', async () => {
  const [result] = await eslint.lintText(
    "import '@design-system/schema';\nimport 'react-native';\n",
    { filePath: 'packages/core/src/index.ts' },
  );
  const diagnostics = result.messages.filter(({ ruleId }) => ruleId === '@nx/enforce-module-boundaries');
  assert.ok(diagnostics.every(({ line }) => line === 2), JSON.stringify(result.messages));
  assert.ok(diagnostics.some(({ messageId }) => messageId === 'bannedExternalImportsViolation'), JSON.stringify(result.messages));
});
