import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PACKAGE = join(ROOT, 'packages/figma-tokens');
// Variables as Figma returned them on 2026-12-09.
const RECORDED = JSON.parse(readFileSync(join(PACKAGE, 'test/fixtures/figma-variables.json'), 'utf8'));

// A repository shaped like this one, whose committed files were built from the recorded variables, like main.
function repoFromRecording(t) {
  const root = mkdtempSync(join(tmpdir(), 'figma-pull-report-'));
  t.after(() => rmSync(root, { recursive: true }));
  const pkg = join(root, 'packages/figma-tokens');
  mkdirSync(join(pkg, 'figma/components'), { recursive: true });
  mkdirSync(join(root, 'configs'));
  cpSync(join(PACKAGE, 'scripts'), join(pkg, 'scripts'), { recursive: true });
  symlinkSync(join(PACKAGE, 'node_modules'), join(pkg, 'node_modules'));
  cpSync(join(ROOT, 'configs/design-system.bbl.base.json'), join(root, 'configs/design-system.bbl.base.json'));
  writeFileSync(join(pkg, 'figma-components.json'), '{}');
  writeFileSync(join(pkg, 'design-version.json'), '{ "designVersion": 4 }\n');
  writeFileSync(join(root, '.gitignore'), 'node_modules\npackages/figma-tokens/figma/\npackages/figma-tokens/dist/\n');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '-q');
  writeFileSync(join(pkg, 'figma/variables.json'), JSON.stringify(RECORDED));
  for (const script of ['figma-to-dtcg.mjs', 'build.mjs', 'build-config.mjs']) execFileSync(process.execPath, [`scripts/${script}`], { cwd: pkg, stdio: 'ignore' });
  git('add', '.');
  git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'main');
  writeFileSync(join(root, 'main.json'), git('show', 'HEAD:configs/design-system.bbl.json'));
  return root;
}

// Runs the steps the Figma pull workflow runs after the fetch, and returns their GitHub outputs.
function pullFigma(root, variables) {
  const pkg = join(root, 'packages/figma-tokens');
  writeFileSync(join(pkg, 'figma/variables.json'), JSON.stringify(variables));
  const output = join(root, 'github-output');
  writeFileSync(output, '');
  const env = { ...process.env, GITHUB_OUTPUT: output };
  const pull = spawnSync(process.execPath, ['scripts/pull.mjs'], { cwd: pkg, encoding: 'utf8', env });
  assert.equal(pull.status, 0, pull.stderr);
  const report = spawnSync(process.execPath, [join(ROOT, 'scripts/report-design-changes.ts'), join(root, 'main.json'), join(root, 'configs/design-system.bbl.json')], { encoding: 'utf8', env });
  const outputs = readFileSync(output, 'utf8');
  rmSync(output);
  return { report, outputs };
}

function withoutVariable(name) {
  const variables = structuredClone(RECORDED);
  const variable = Object.values(variables.meta.variables).find((candidate) => candidate.name === name);
  const collection = variables.meta.variableCollections[variable.variableCollectionId];
  collection.variableIds = collection.variableIds.filter((id) => id !== variable.id);
  delete variables.meta.variables[variable.id];
  return variables;
}

test('a Figma variable the base configuration needs gives a changed and invalid outcome with the diagnostics', (t) => {
  const root = repoFromRecording(t);
  const { report, outputs } = pullFigma(root, withoutVariable('content/action/onActionPrimary'));
  assert.equal(outputs, 'changed=true\ndesign-version=5\nvalid=false\n');
  assert.equal(report.status, 0, report.stderr);
  assert.match(report.stdout, /^The values from Figma do not pass validation\. Fix them in Figma and pull again\.\n/);
  assert.match(report.stdout, /\n- `TOKEN_REFERENCE_NOT_FOUND` at `\/tokens\/semantic\/color\/inverse\/\$value`: `Reference \{semantic\.semanticColor\.content\.action\.onActionPrimary\} must name an existing token\.` \(base, dark, dark\/android/);
  assert.equal(report.stdout.match(/\/tokens\/semantic\/color\/inverse\/\$value/g)?.length, 1, 'one line per diagnostic, whatever the modes');
});

test('a valid Figma change gives a changed and valid outcome with the change list', (t) => {
  const root = repoFromRecording(t);
  const variables = structuredClone(RECORDED);
  variables.meta.variables['VariableID:4053:1684'].valuesByMode['4053:21'] = { r: 0.9, g: 0.9, b: 0.9, a: 1 };
  const { report, outputs } = pullFigma(root, variables);
  assert.equal(outputs, 'changed=true\ndesign-version=5\nvalid=true\n');
  assert.equal(report.status, 0, report.stderr);
  assert.match(report.stdout, /^### Tokens\n/);
});
