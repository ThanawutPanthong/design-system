import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, cp, link, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import ts from 'typescript';
import { compileDesignSystem, formatDiagnostics } from '../packages/compiler/src/index.ts';
import { writeArtifacts } from '../packages/compiler/src/artifacts.ts';
import { optionsFor } from './design-system-targets.ts';
import { readDesignSystem } from './read-design-system.ts';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const distribution = join(workspace, 'distribution');
const { values } = parseArgs({
  options: {
    config: { type: 'string', default: join(workspace, 'configs/design-system.json') },
    version: { type: 'string' },
    'out-dir': { type: 'string', default: join(workspace, 'artifacts') },
  },
});
const out = resolve(values['out-dir']);
const manifest = JSON.parse(await readFile(join(distribution, 'package.json'), 'utf8'));
manifest.version = values.version ?? manifest.version;
const version = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.exec(manifest.version);
assert.ok(version && !version[4]?.split('.').some((part) => /^0\d+$/.test(part)),
  'Expected a Semantic Version.');

const source = await readDesignSystem(resolve(values.config));
const compiled = compileDesignSystem(source, await optionsFor('all'));
if (!compiled.ok) throw new Error(formatDiagnostics(compiled.diagnostics));
const staging = await mkdtemp(join(tmpdir(), 'design-sdk-pack-'));
const packageRoot = join(staging, 'package');
const dist = join(packageRoot, 'dist');
const configRoot = join(staging, 'configs');
const tsc = join(workspace, 'node_modules/typescript/bin/tsc');
const emit = ['--declaration', '--emitDeclarationOnly', '--noEmit', 'false', '--noEmitOnError'];
const standalone = ['--target', 'ES2022', '--module', 'ESNext', '--moduleResolution', 'Bundler',
  '--lib', 'ES2022', '--strict', '--skipLibCheck'];

function tscEmit(args) {
  execFileSync(process.execPath, [tsc, ...args, ...emit], { cwd: staging, stdio: 'inherit' });
}

async function cloneProject(name) {
  const original = join(workspace, 'packages', name);
  const clone = join(staging, 'packages', name);
  await mkdir(clone, { recursive: true });
  await Promise.all([
    ...['src', 'package.json', 'tsconfig.json'].map((file) => cp(join(original, file), join(clone, file), { recursive: true })),
    symlink(join(original, 'node_modules'), join(clone, 'node_modules'), 'junction'),
  ]);
  return clone;
}

async function bundle(name, sourcePath, { external = [], forbidden } = {}) {
  const result = await build({
    absWorkingDir: staging,
    entryPoints: [sourcePath],
    outfile: join(dist, name, 'index.js'),
    jsx: 'automatic',
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    bundle: true,
    metafile: true,
    external,
  });
  const inputs = Object.keys(result.metafile.inputs);
  assert.ok(!inputs.some((path) => forbidden?.test(path)), `${name} bundled a forbidden module`);
  const runtimeImports = Object.values(result.metafile.outputs).flatMap(({ imports }) => imports.map(({ path }) => path));
  const declared = { ...manifest.dependencies, ...manifest.peerDependencies };
  for (const dependency of runtimeImports) {
    const name = dependency.split('/').slice(0, dependency.startsWith('@') ? 2 : 1).join('/');
    assert.ok(Object.hasOwn(declared, name), `Undeclared runtime import "${dependency}"`);
  }
}

async function normalizeDeclarations(folder) {
  const names = await readdir(folder, { recursive: true });
  for (const name of names.filter((name) => name.endsWith('.d.ts'))) {
    const file = join(folder, name);
    const contents = await readFile(file, 'utf8');
    const ast = ts.createSourceFile(file, contents, ts.ScriptTarget.Latest, true);
    const replacements = [];
    function visit(node) {
      let specifier;
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier;
      if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) specifier = node.argument.literal;
      if (specifier && ts.isStringLiteral(specifier)) {
        let next = specifier.text;
        if (next === '@design-system/native-adapter/runtime') {
          const path = relative(dirname(file), join(folder, 'runtime/runtime.js')).replaceAll('\\', '/');
          next = path.startsWith('.') ? path : `./${path}`;
        } else if (next.startsWith('.')) {
          next = next.replace(/\.(tsx?|mts)$/, '');
          if (!next.endsWith('.js')) next += '.js';
        }
        assert.ok(!next.startsWith('@design-system/'), `Internal package leaked in ${name}: ${next}`);
        if (next !== specifier.text) replacements.push({ start: specifier.getStart(ast), end: specifier.end, next });
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
    if (replacements.length) {
      let output = contents;
      for (const { start, end, next } of replacements.reverse()) {
        output = output.slice(0, start) + JSON.stringify(next) + output.slice(end);
      }
      await writeFile(file, output);
    }
  }
}

const framework = ['react', 'react/*'];
const buildOnly = /(?:^|\/)packages\/(?:compiler|core|schema)\//;

async function retainArchive(packed, filename) {
  await mkdir(out, { recursive: true });
  const tarball = join(out, filename);
  // Link only after the bytes are on the destination filesystem, so parallel builds see complete archives.
  const pending = await mkdtemp(join(out, '.pack-'));
  try {
    const copy = join(pending, filename);
    await copyFile(packed, copy);
    try {
      await link(copy, tarball);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      assert.ok((await readFile(copy)).equals(await readFile(tarball)),
        `${tarball} already exists with different contents. Use a new version or output directory.`);
    }
    return tarball;
  } finally {
    await rm(pending, { force: true, recursive: true });
  }
}

try {
  await mkdir(configRoot, { recursive: true });
  await cp(join(workspace, 'tsconfig.base.json'), join(staging, 'tsconfig.base.json'));
  await symlink(join(workspace, 'node_modules'), join(staging, 'node_modules'), 'junction');
  await Promise.all([
    writeFile(join(configRoot, 'design-system.json'), source),
    ...['design-system.schema.json', 'design-system.template.json'].map((name) =>
      cp(join(workspace, 'configs', name), join(configRoot, name))),
    writeArtifacts(join(dist, 'generated'), compiled.files),
  ]);
  await cp(configRoot, join(dist, 'config'), { recursive: true });
  const tokensDirectory = join(dist, 'tokens');
  await mkdir(tokensDirectory);
  const tokensEntry = join(tokensDirectory, 'index.ts');
  const [web, native, schema] = await Promise.all(['web', 'native', 'schema'].map(cloneProject));
  await Promise.all([
    cp(join(dist, 'generated/web'), join(web, 'generated/web'), { recursive: true }),
    cp(join(dist, 'generated/native'), join(native, 'generated/native'), { recursive: true }),
    cp(join(distribution, 'tokens.ts'), tokensEntry),
  ]);
  await Promise.all([
    bundle('web', join(web, 'src/index.tsx'), {
      external: [...framework, '@mui/material', '@mui/material/*'],
      forbidden: new RegExp(`${buildOnly.source}|packages/native(?:/|-adapter/)`),
    }),
    bundle('native', join(native, 'src/index.tsx'), {
      external: [...framework, 'react-native', 'react-native/*'],
      forbidden: new RegExp(`${buildOnly.source}|packages/(?:web|mui-adapter)/`),
    }),
    bundle('tokens', tokensEntry, { forbidden: /(?:^|\/)node_modules\// }),
    bundle('schema', join(schema, 'src/index.ts'), { external: ['ajv', 'ajv/*', 'jsonc-parser'] }),
  ]);
  assert.match(await readFile(join(dist, 'web/index.js'), 'utf8'), /^["']use client["'];/);
  for (const [name, clone] of [['web', web], ['native', native], ['schema', schema]]) {
    tscEmit(['-p', join(clone, 'tsconfig.json'), '--rootDir', clone, '--outDir', join(dist, name)]);
  }
  tscEmit([join(workspace, 'packages/native-adapter/src/runtime.ts'), ...standalone, '--outDir', join(dist, 'native/runtime')]);
  tscEmit([tokensEntry, ...standalone, '--resolveJsonModule', '--rootDir', tokensDirectory, '--outDir', tokensDirectory]);
  await rm(tokensEntry);
  await Promise.all(['web', 'native', 'schema'].map((name) => normalizeDeclarations(join(dist, name))));
  await Promise.all([
    writeFile(join(packageRoot, 'package.json'), JSON.stringify(manifest, null, 2) + '\n'),
    ...['README.md', 'CHANGELOG.md', 'LICENSE'].map((name) => cp(join(distribution, name), join(packageRoot, name))),
  ]);
  const [archive] = JSON.parse(execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', staging], {
    cwd: packageRoot,
    encoding: 'utf8',
  }));
  const names = new Set(archive.files.map(({ path }) => path));
  for (const name of ['README.md', 'CHANGELOG.md', 'LICENSE', 'dist/generated/manifest.json', 'dist/config/design-system.json']) {
    assert.ok(names.has(name), `Missing package file ${name}`);
  }
  for (const { types, default: javascript } of Object.values(manifest.exports)) {
    assert.ok(names.has(types.slice(2)), `Missing declaration ${types}`);
    assert.ok(names.has(javascript.slice(2)), `Missing runtime entry ${javascript}`);
  }
  for (const path of names) {
    assert.ok(/^(?:package\.json|README\.md|CHANGELOG\.md|LICENSE|dist\/(?:web|native|tokens|schema|config|generated)\/.+)$/.test(path), path);
    assert.ok(!/\.tsx?$/.test(path) || path.endsWith('.d.ts') || path.startsWith('dist/generated/'), path);
  }
  const tarball = await retainArchive(join(staging, archive.filename), archive.filename);
  console.log(`${tarball} · ${archive.entryCount} files · ${archive.size} bytes · ${archive.integrity}`);
} finally {
  await rm(staging, { force: true, recursive: true });
}
