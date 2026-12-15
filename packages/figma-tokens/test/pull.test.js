import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
const CONFIGS = fileURLToPath(new URL("../../../configs/", import.meta.url));
// Variables as Figma returned them on 2026-12-09.
const RECORDED = JSON.parse(readFileSync(new URL("fixtures/figma-variables.json", import.meta.url), "utf8"));

// A git repository shaped like this one, whose committed files were built from the recorded variables, like main.
function repoFromRecording(t) {
  const root = mkdtempSync(join(tmpdir(), "figma-pull-"));
  t.after(() => rmSync(root, { recursive: true }));
  const pkg = join(root, "packages/figma-tokens");
  mkdirSync(join(pkg, "figma/components"), { recursive: true });
  mkdirSync(join(root, "configs"));
  cpSync(join(PACKAGE, "scripts"), join(pkg, "scripts"), { recursive: true });
  symlinkSync(join(PACKAGE, "node_modules"), join(pkg, "node_modules"));
  cpSync(join(CONFIGS, "design-system.bbl.base.json"), join(root, "configs/design-system.bbl.base.json"));
  // Component sets are too large to record here; their files are still built, as an empty snapshot.
  writeFileSync(join(pkg, "figma-components.json"), "{}");
  writeFileSync(join(root, ".gitignore"), "node_modules\npackages/figma-tokens/figma/\npackages/figma-tokens/dist/\n");
  saveFigma(pkg, RECORDED);
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  git("init", "-q");
  pull(pkg);
  git("add", ".");
  git("-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "-qm", "main");
  return { pkg, git };
}

const saveFigma = (pkg, variables) => writeFileSync(join(pkg, "figma/variables.json"), JSON.stringify(variables));

function pull(pkg) {
  const dir = mkdtempSync(join(tmpdir(), "github-output-"));
  const output = join(dir, "output");
  writeFileSync(output, "");
  const { status, stdout, stderr } = spawnSync(process.execPath, ["scripts/pull.mjs"], { cwd: pkg, encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: output } });
  const githubOutput = readFileSync(output, "utf8");
  rmSync(dir, { recursive: true });
  return { status, stdout, stderr, githubOutput };
}

test("the same Figma values change nothing", (t) => {
  const { pkg, git } = repoFromRecording(t);
  const result = pull(pkg);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.githubOutput, "changed=false\n");
  assert.match(result.stdout, /No change from Figma/);
  assert.equal(git("status", "--porcelain"), "");
});

test("a changed Figma value is reported with the files it changes", (t) => {
  const { pkg, git } = repoFromRecording(t);
  const variables = structuredClone(RECORDED);
  variables.meta.variables["VariableID:4053:1683"].valuesByMode["4053:21"] = { r: 0.1, g: 0, b: 0, a: 1 };
  saveFigma(pkg, variables);
  const result = pull(pkg);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.githubOutput, "changed=true\n");
  assert.match(result.stdout, /packages\/figma-tokens\/dtcg\/bblPrimative\.json/);
  assert.match(git("status", "--porcelain"), /bblPrimative\.json/);
});

test("values Figma only returned in another order are not a change", (t) => {
  const { pkg, git } = repoFromRecording(t);
  const variables = structuredClone(RECORDED);
  for (const collection of Object.values(variables.meta.variableCollections)) collection.variableIds.reverse();
  saveFigma(pkg, variables);
  const result = pull(pkg);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.githubOutput, "changed=false\n");
  assert.match(git("status", "--porcelain"), /semanticColor\.Light\.json/, "the files are reordered on disk");
});
