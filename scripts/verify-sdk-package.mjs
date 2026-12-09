import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { glob, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { chromium } from 'playwright';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const { values } = parseArgs({ options: { 'out-dir': { type: 'string' } } });
const env = { ...process.env, CI: 'true', NEXT_TELEMETRY_DISABLED: '1', EXPO_NO_TELEMETRY: '1' };
const sdk = '@thanawutpanthong/design-system';
const { version } = JSON.parse(await readFile(join(workspace, 'distribution/package.json'), 'utf8'));
const [major, minor] = version.split('.').map(Number);
const base = { version, channels: [27, 66, 166], radius: 8, height: 44 };
const upgrade = { version: `${major}.${minor + 1}.0`, channels: [84, 46, 163], radius: 12, height: 48 };
const shell = promisify(execFile);
const nextMap = '.next/static/**/*.map';
const platformPeers = ['react', 'react-dom', 'react-native', '@mui/material', '@emotion/react', '@emotion/styled'];
const artifact = (version, directory = out) => join(directory, `thanawutpanthong-design-system-${version}.tgz`);
const sdkRoot = (cwd) => join(cwd, 'node_modules', sdk);
const rgb = ({ channels }) => `rgb(${channels.join(', ')})`;
const sha = (contents) => createHash('sha256').update(contents).digest('hex');
const temp = await mkdtemp(join(tmpdir(), 'design-sdk-consumers-'));
const out = values['out-dir'] ? resolve(values['out-dir']) : join(temp, 'artifacts');
let browser;

async function run(cwd, command, ...args) {
  try {
    const { stdout } = await shell(command, args, { cwd, env, timeout: 240_000, maxBuffer: 16 * 1024 * 1024 });
    return stdout;
  } catch (error) {
    throw new Error(`${command} ${args.join(' ')} failed in ${cwd}\n${error.stdout ?? ''}\n${error.stderr ?? ''}`, { cause: error });
  }
}

const filesFor = {
  web: ['*.tsx', '*.html', 'vite.config.mjs', 'tsconfig.json', 'public/**/*'],
  next: ['app/layout.tsx', 'app/page.tsx', 'app/demo.tsx', 'tsconfig.json'],
  native: ['App.tsx', 'index.ts', 'app.json', 'tsconfig.json'],
};

async function write(cwd, file, content) {
  await mkdir(dirname(join(cwd, file)), { recursive: true });
  await writeFile(join(cwd, file), content);
}

async function consumer(name) {
  const cwd = join(temp, name);
  const app = join(workspace, 'apps', `playground-${name}`);
  const read = (file) => readFile(join(app, file), 'utf8');
  const { dependencies, devDependencies, main } = JSON.parse(await read('package.json'));
  const require = createRequire(join(app, 'package.json'));
  const lock = (entries) => Object.fromEntries(Object.keys(entries).filter((key) => !key.startsWith('@design-system/')).map((key) =>
    [key, require(`${key}/package.json`).version]));
  const typeScript = createRequire(import.meta.url)('typescript/package.json').version;
  await write(cwd, 'package.json', JSON.stringify({
    name: `independent-${name}-consumer`, private: true, type: 'module', ...(main && { main }),
    dependencies: lock(dependencies), devDependencies: { ...lock(devDependencies), typescript: typeScript },
  }));
  await write(cwd, 'tsconfig.base.json', await readFile(join(workspace, 'tsconfig.base.json')));
  const files = [];
  for await (const entry of glob(filesFor[name], { cwd: app, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = relative(app, join(entry.parentPath, entry.name)).replaceAll('\\', '/');
    files.push(file);
    if (file.startsWith('public/')) {
      await write(cwd, file, await readFile(join(app, file)));
      continue;
    }
    const content = (await read(file))
      .replaceAll(`@design-system/${name === 'native' ? 'native' : 'web'}`, `${sdk}/${name === 'native' ? 'native' : 'web'}`)
      .replaceAll('@design-system/visual-fixtures', file.startsWith('app/') ? '../visual-fixtures.json' : './visual-fixtures.json')
      .replaceAll('../../tsconfig.base.json', './tsconfig.base.json');
    await write(cwd, file, content);
  }
  await write(cwd, 'visual-fixtures.json', await readFile(join(workspace, 'packages/visual-fixtures/fixtures.json')));
  files.push('tsconfig.base.json', 'visual-fixtures.json');
  if (name === 'next') {
    await write(cwd, 'next.config.mjs', 'export default { productionBrowserSourceMaps: true };\n');
    files.push('next.config.mjs');
  }

  return { cwd, files: files.sort(), name };
}

async function install(cwd, tarball, absent) {
  await run(cwd, 'npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund', tarball);
  const listing = JSON.parse(await run(cwd, 'npm', 'ls', '--all', '--omit=dev', '--json'));
  const names = new Set();
  function visit({ dependencies = {} }) {
    for (const [name, dependency] of Object.entries(dependencies)) {
      if (!dependency.version) continue;
      names.add(name);
      visit(dependency);
    }
  }
  visit(listing);
  for (const name of absent) assert.ok(!names.has(name), `${cwd} installed an unrelated peer ${name}`);
}

async function auditMaps(cwd, pattern, required, forbidden) {
  let entry;
  let sourceCount = 0;
  for await (const path of glob(pattern, { cwd })) {
    const map = JSON.parse(await readFile(join(cwd, path), 'utf8'));
    for (const [index, source] of map.sources.entries()) {
      if (!source) continue;
      const path = source.replaceAll('\\', '/');
      sourceCount += 1;
      assert.doesNotMatch(path, forbidden);
      if (path === entry?.path || (!entry && required.test(path))) {
        entry = { path, content: map.sourcesContent?.[index] };
      }
    }
  }
  assert.ok(sourceCount > 0, `No source map inputs for ${cwd}/${pattern}`);
  assert.ok(entry, `Missing packed SDK entry in ${cwd}/${pattern}`);
  return entry.content;
}

async function webBehavior(project, design) {
  const isNext = project.name === 'next';
  const listener = createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const port = String(listener.address().port);
  await new Promise((done) => listener.close(done));
  const url = `http://127.0.0.1:${port}`;
  const command = isNext ? ['next', 'start', '--hostname'] : ['vite', 'preview', '--host'];
  const child = spawn(join(project.cwd, 'node_modules/.bin', command[0]),
    [...command.slice(1), '127.0.0.1', '--port', port, ...(isNext ? [] : ['--strictPort'])],
    { cwd: project.cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  child.stdout.on('data', (chunk) => { log = (log + chunk).slice(-4096); });
  child.stderr.on('data', (chunk) => { log = (log + chunk).slice(-4096); });
  const finished = once(child, 'close');
  // Handle launch failures until the same promise is awaited in cleanup.
  void finished.catch(() => {});
  let context;
  try {
    context = await browser.newContext({ colorScheme: 'light' });
    let ready = false;
    for (let attempt = 0; attempt < 80 && child.exitCode === null; attempt++) {
      ready = await fetch(url, { signal: AbortSignal.timeout(1000) }).then((response) => response.ok, () => false);
      if (ready) break;
      await delay(150);
    }
    assert.ok(ready, log);
    if (isNext) {
      const dark = await browser.newContext({ colorScheme: 'dark', javaScriptEnabled: false });
      try {
        const firstPaint = await dark.newPage();
        await firstPaint.goto(url);
        assert.ok(await firstPaint.locator('head style[data-emotion]').count());
        assert.equal(await firstPaint.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor), 'rgb(18, 23, 41)');
      } finally {
        await dark.close();
      }
    }
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && /hydrat|server render/i.test(message.text())) errors.push(message.text());
    });
    await page.goto(url);
    const button = page.getByRole('button', { name: 'Save', exact: true });
    await button.click();
    await page.waitForFunction(() => document.querySelector('[aria-label="Save count"]')?.textContent === '1');
    assert.deepEqual(await button.evaluate((element) => {
      const css = getComputedStyle(element);
      return [css.backgroundColor, css.borderTopLeftRadius, css.minHeight];
    }), [rgb(design), `${design.radius}px`, `${design.height}px`]);
    if (!isNext) {
      await page.goto(new URL('/retro.html', url).href);
      await page.getByRole('heading', { name: 'Ember Arcade', exact: true }).waitFor();
      await page.getByRole('tab', { name: 'Game library' }).waitFor();
      const artwork = await page.request.get(new URL('/arcade/ember.svg', url).href);
      assert.match(artwork.headers()['content-type'] ?? '', /image\/svg\+xml/);
    }
    assert.deepEqual(errors, []);
  } finally {
    try {
      await context?.close();
    } finally {
      child.kill();
      const forceStop = setTimeout(() => child.kill('SIGKILL'), 5_000);
      try {
        await finished;
      } finally {
        clearTimeout(forceStop);
      }
    }
  }
}

const bin = (cwd, name) => join(cwd, 'node_modules/.bin', name);
const sdkEntry = (name) => new RegExp(`@thanawutpanthong/design-system/dist/${name}/index\\.js`);
const webForbidden = /node_modules\/(?:react-native(?:\/|$)|expo(?:\/|$))|packages\/(?:native|native-adapter|compiler|core)\//;
const nativeForbidden = /node_modules\/(?:@mui\/|@emotion\/|react-dom\/|react-native-web\/)|packages\/(?:web|mui-adapter|compiler|core)\//;

async function verifyApplication(project, design, phase) {
  const { cwd, name } = project;
  await install(cwd, artifact(design.version), name === 'native' ? ['react-dom', '@mui/material', '@emotion/react', '@emotion/styled'] : ['react-native']);
  const requireApp = createRequire(join(cwd, 'package.json'));
  const requireEntry = createRequire(join(sdkRoot(cwd), `dist/${name === 'native' ? 'native' : 'web'}/index.js`));
  assert.equal(requireEntry.resolve('react/package.json'), requireApp.resolve('react/package.json'));
  if (name === 'next') {
    await run(cwd, bin(cwd, 'next'), 'build');
    await run(cwd, bin(cwd, 'tsc'), '-p', 'tsconfig.json');
    await auditMaps(cwd, nextMap, sdkEntry('web'), webForbidden);
  } else {
    await run(cwd, bin(cwd, 'tsc'), '-p', 'tsconfig.json');
    if (name === 'web') {
      await run(cwd, bin(cwd, 'vite'), 'build', '--sourcemap');
      await auditMaps(cwd, 'dist/**/*.map', sdkEntry('web'), webForbidden);
    } else {
      return verifyNative(cwd, design, phase);
    }
  }
  await webBehavior(project, design);
  console.log(`${name} ${phase}: declarations, production build, platform isolation and rendered styles passed`);
}

async function verifyNative(cwd, design, phase) {
  const output = `export-${phase}`;
  await run(cwd, bin(cwd, 'expo'), 'export', '--platform', 'ios', '--platform', 'android', '--source-maps', '--output-dir', output);
  const entries = [];
  for (const platform of ['ios', 'android']) {
    const content = await auditMaps(cwd, `${output}/_expo/static/js/${platform}/*.map`, sdkEntry('native'), nativeForbidden);
    assert.ok(content, `Metro map lacks the packed entry content on ${platform}`);
    const source = await readFile(join(sdkRoot(cwd), `dist/generated/native/${platform}/preset.ts`), 'utf8');
    const data = JSON.parse(source.split('export const nativePreset = ')[1].replace(/ as const satisfies NativePreset;\s*$/, ''));
    const light = data.modes.light;
    const action = light.tokens['semantic.color.action'].value;
    const radius = light.tokens['component.button.radius'].value;
    const height = light.tokens['component.button.minHeight'].value;
    assert.deepEqual([action, radius, height], [rgb(design), design.radius, design.height]);
    assert.match(content, new RegExp(`"component\\.button\\.radius": \\{[^}]*"?value"?: ${design.radius}\\b`));
    assert.match(content, new RegExp(`"component\\.button\\.minHeight": \\{[^}]*"?value"?: ${design.height}\\b`));
    entries.push(sha(content));
  }
  console.log(`native ${phase}: declarations and packed iOS/Android Metro recipes passed`);
  return entries;
}

async function verifyNeutral() {
  const cwd = join(temp, 'neutral');
  await write(cwd, 'package.json', '{"name":"independent-node-consumer","private":true,"type":"module"}\n');
  await write(cwd, 'types.ts', `
import { getDesignTokens, type DesignTokens } from '${sdk}/tokens';
import { parseDesignSystem, type ValidationResult } from '${sdk}/schema';
const tokens: DesignTokens = getDesignTokens('light');
const parsed: ValidationResult = parseDesignSystem('{}');
export { tokens, parsed };
`);
  await write(cwd, 'check.mjs', `
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getDesignTokens, defaultMode, availableModes } from '${sdk}/tokens';
import { validateDesignSystem, parseDesignSystem } from '${sdk}/schema';
const design = readFileSync('./node_modules/${sdk}/dist/config/design-system.json', 'utf8');
const config = parseDesignSystem(design);
assert.ok(config.ok);
assert.ok(validateDesignSystem(config.config).ok);
assert.ok(!parseDesignSystem('{"a":1,"a":2}').ok);
assert.ok(availableModes.includes(defaultMode));
assert.throws(() => getDesignTokens('toString'), RangeError);
const tokens = getDesignTokens();
assert.ok(Object.isFrozen(tokens));
assert.ok(Object.isFrozen(tokens['component.button.radius'].value));
assert.deepEqual([tokens['component.button.radius'].value.value, tokens['component.button.minHeight'].value.value],
  process.argv.slice(2).map(Number));
console.log('neutral ESM and validation passed');
`);
  for (const design of [base, upgrade, base]) {
    await install(cwd, artifact(design.version), platformPeers);
    await run(cwd, process.execPath, join(workspace, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict',
      '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--lib', 'ES2022', 'types.ts');
    await run(cwd, process.execPath, 'check.mjs', String(design.radius), String(design.height));
  }
  console.log('tokens and schema passed framework-free Node ESM, NodeNext types and design updates');
}

async function pack(design, input, directory = out) {
  console.log((await run(workspace, process.execPath, 'scripts/package-sdk.mjs', '--config', input,
    '--version', design.version, '--out-dir', directory)).trim());
}

try {
  browser = await chromium.launch();
  const input = join(workspace, 'configs/design-system.json');
  const purple = JSON.parse(await readFile(input, 'utf8'));
  purple.metadata.version = upgrade.version;
  purple.tokens.semantic.color.action.$value = '{primitive.color.purple}';
  purple.tokens.primitive.radius.$value.value = upgrade.radius;
  purple.tokens.component.button.minHeight.$value.value = upgrade.height;
  const upgradeInput = join(temp, 'upgrade.json');
  await writeFile(upgradeInput, JSON.stringify(purple, null, 2) + '\n');
  await pack(base, input);
  await pack(upgrade, upgradeInput);
  const second = join(temp, 'reproducibility');
  await pack(base, input, second);
  const fingerprint = sha(await readFile(artifact(base.version)));
  assert.equal(fingerprint, sha(await readFile(artifact(base.version, second))));
  await assert.rejects(pack(base, upgradeInput), /already exists with different contents/);
  assert.equal(fingerprint, sha(await readFile(artifact(base.version))));
  console.log('Reference tarball is reproducible and rejects conflicting same-version content');
  await verifyNeutral();
  const projects = await Promise.all(['web', 'next', 'native'].map(consumer));
  for (const project of projects) {
    const before = await Promise.all(project.files.map(async (file) => sha(await readFile(join(project.cwd, file)))));
    const initial = await verifyApplication(project, base, 'baseline');
    const updated = await verifyApplication(project, upgrade, 'upgrade');
    const restored = await verifyApplication(project, base, 'rollback');
    if (project.name === 'native') {
      assert.notDeepEqual(initial, updated);
      assert.deepEqual(initial, restored);
    }
    const after = await Promise.all(project.files.map(async (file) => sha(await readFile(join(project.cwd, file)))));
    assert.deepEqual(before, after, `${project.name} consumer source changed`);
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
