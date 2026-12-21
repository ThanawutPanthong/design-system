import nx from '@nx/eslint-plugin';
import tseslint from 'typescript-eslint';

const native = ['react-native', 'react-native/*', 'expo', 'expo/*', 'expo-*', '@expo/*', '@react-native/*', 'metro', 'metro-*'];
const web = ['react-dom', 'react-dom/*', '@mui/*', '@emotion/*', 'next', 'next/*'];
const framework = ['react', 'react/*', ...web, ...native];
const noBrowserGlobals = [
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'HTMLElement',
].map((name) => ({ name, message: 'Use the platform integration for browser APIs.' }));

const constraints = [
  ['layer:schema', [], framework],
  ['layer:core', ['layer:schema'], framework],
  ['layer:compiler', ['layer:schema', 'layer:core'], framework],
  ['layer:mui-adapter', ['layer:core', 'layer:compiler'], native],
  ['layer:native-adapter', ['layer:core', 'layer:compiler'], web],
  ['layer:build', ['layer:compiler', 'layer:mui-adapter', 'layer:native-adapter'], []],
  ['layer:native-components', ['layer:native-adapter'], web],
  ['layer:sdk-shared', ['layer:schema', 'layer:core'], framework],
  ['layer:sdk-web', ['layer:mui-adapter', 'layer:sdk-shared'], native],
  ['layer:sdk-native', ['layer:native-components', 'layer:native-adapter', 'layer:sdk-shared'], web],
  ['layer:figma-tokens', [], framework],
  ['layer:playground-fixtures', [], framework],
  ['layer:app-web', ['layer:sdk-web', 'layer:sdk-shared', 'layer:playground-fixtures'], native],
  // The Figma showcase and Storybook read the Figma snapshot and images (ADR 0014, ADR 0020). The SDK never does.
  ['layer:app-figma', ['layer:sdk-web', 'layer:sdk-shared', 'layer:figma-tokens'], native],
  ['layer:app-native', ['layer:sdk-native', 'layer:sdk-shared', 'layer:playground-fixtures'], web],
].map(([sourceTag, onlyDependOnLibsWithTags, bannedExternalImports]) => ({
  sourceTag,
  onlyDependOnLibsWithTags,
  bannedExternalImports,
}));

const boundaryOptions = { banTransitiveDependencies: true, depConstraints: constraints };

export default [
  { ignores: ['.scratch/**', '**/.next/**', '**/.expo/**', '**/.nx/**', '**/dist/**', '**/coverage/**', '**/next-env.d.ts', 'generated/**', 'packages/{web,native}/generated/**'] },
  ...tseslint.configs.recommended,
  {
    files: ['apps/**/*.{ts,tsx,js,jsx,mjs,cjs}', 'packages/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': ['error', boundaryOptions],
    },
  },
  {
    files: ['packages/schema/src/index.ts'],
    rules: {
      '@nx/enforce-module-boundaries': ['error', {
        ...boundaryOptions,
        // The canonical schema lives in configs so the shipped examples can reference it locally.
        allow: ['../../../configs/design-system.schema.json'],
      }],
    },
  },
  {
    files: ['packages/{schema,core,compiler,native-adapter,native-components,native}/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: { 'no-restricted-globals': ['error', ...noBrowserGlobals] },
  },
];
