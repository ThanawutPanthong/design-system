// figma/ -> the committed token files, then tells whether they differ from the current commit (main in the Figma pull
// workflow). Run after pnpm fetch:figma. In GitHub Actions it also writes changed=true|false to GITHUB_OUTPUT.

import { execFileSync } from "node:child_process";
import { appendFile, readFile } from "node:fs/promises";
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
