import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../scripts/figma-to-dtcg.mjs", import.meta.url));

// The script reads and writes next to itself, so it runs from a copy with one Figma number variable.
function convertNumber(t, scopes) {
  const dir = mkdtempSync(join(tmpdir(), "figma-to-dtcg-"));
  t.after(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, "scripts"));
  mkdirSync(join(dir, "figma"));
  cpSync(SCRIPT, join(dir, "scripts/figma-to-dtcg.mjs"));
  const meta = {
    variableCollections: { c: { name: "border", modes: [{ modeId: "m", name: "Mode" }], defaultModeId: "m", variableIds: ["v"] } },
    variables: { v: { name: "width/thin", variableCollectionId: "c", resolvedType: "FLOAT", scopes, valuesByMode: { m: 0.5 } } },
  };
  writeFileSync(join(dir, "figma/variables.json"), JSON.stringify({ meta }));
  const { status, stderr } = spawnSync(process.execPath, [join(dir, "scripts/figma-to-dtcg.mjs")], { encoding: "utf8" });
  return { status, stderr, read: () => JSON.parse(readFileSync(join(dir, "dtcg/border.json"), "utf8")) };
}

test("a number scoped to a length becomes px", (t) => {
  const result = convertNumber(t, ["STROKE_FLOAT"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.read().border.width.thin, { $type: "dimension", $value: "0.5px" });
});

test("a number that may not be a length is rejected by name", (t) => {
  for (const scopes of [["OPACITY"], ["GAP", "OPACITY"], ["ALL_SCOPES"], []]) {
    const { status, stderr } = convertNumber(t, scopes);
    assert.equal(status, 1, scopes.join());
    assert.match(stderr, /border\/width\/thin/);
  }
});
