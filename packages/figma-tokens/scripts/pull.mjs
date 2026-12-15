// figma/ -> the committed token files, then tells whether they differ from the current commit (main in the Figma pull
// workflow). When they differ it sets the next Design Version. Run after pnpm fetch:figma. In GitHub Actions it also
// writes changed=true|false and design-version=N to GITHUB_OUTPUT.

import { execFileSync } from "node:child_process";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";

const OUTPUTS = ["dtcg", "snapshot", "../../configs/design-system.bbl.json"];

for (const script of ["figma-to-dtcg.mjs", "build.mjs", "build-config.mjs"]) {
  execFileSync(process.execPath, [`scripts/${script}`], { stdio: "inherit" });
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const root = git("rev-parse", "--show-toplevel").trim();
// Paths come relative to the repository root.
const entries = git("status", "--porcelain", "-z", "--untracked-files=all", "--", ...OUTPUTS).split("\0").filter(Boolean);

// Figma sometimes returns the same variables in another order, which reorders the JSON keys without changing a value.
async function changed(entry) {
  const [status, path] = [entry.slice(0, 2), entry.slice(3)];
  if (status !== " M") return true;
  const before = JSON.parse(git("show", `HEAD:${path}`));
  const after = JSON.parse(await readFile(`${root}/${path}`, "utf8"));
  return !isDeepStrictEqual(before, after);
}

const files = [];
for (const entry of entries) if (await changed(entry)) files.push(entry.slice(3));

if (files.length === 0) console.log("No change from Figma.");
else console.log(`Figma changed ${files.length} files:\n${files.map((file) => `  ${file}`).join("\n")}`);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${files.length > 0}\n`);

// Counting from the current commit's value, not the file on disk, gives the Figma pull request the same next Design
// Version however many times it is pulled again, so merging it increases the counter by exactly one.
if (files.length > 0) {
  const current = JSON.parse(git("show", "HEAD:./design-version.json")).designVersion;
  if (!Number.isInteger(current) || current < 0) throw new Error(`design-version.json must hold a whole number, not ${JSON.stringify(current)}.`);
  const designVersion = current + 1;
  await writeFile("design-version.json", `${JSON.stringify({ designVersion }, null, 2)}\n`);
  console.log(`Design Version ${designVersion}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `design-version=${designVersion}\n`);
}
