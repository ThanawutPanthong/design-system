import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../scripts/check-figma-token.mjs", import.meta.url));

// GitHub Actions passes an unset secret as an empty string.
test("a missing token fails with renewal instructions", () => {
  const { status, stderr } = spawnSync(process.execPath, [SCRIPT], { encoding: "utf8", env: { ...process.env, FIGMA_TOKEN: "" } });
  assert.equal(status, 1);
  assert.match(stderr, /FIGMA_TOKEN is missing/);
  assert.match(stderr, /file_variables:read, file_content:read, library_content:read/);
  assert.match(stderr, /Secrets and variables > Actions/);
});
