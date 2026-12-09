// Pull the current variables of the Design-System file into figma/variables.json.
// Run: FIGMA_TOKEN=<token with file_variables:read> pnpm fetch:figma

import { mkdir, writeFile } from "node:fs/promises";

const FILE_KEY = "HbX8NJjFtlulHkEbhGz1km";
const OUT = new URL("../figma/variables.json", import.meta.url);

const token = process.env.FIGMA_TOKEN;
if (!token) {
  console.error("Missing FIGMA_TOKEN. Run: FIGMA_TOKEN=<token> pnpm fetch:figma");
  process.exit(1);
}

const res = await fetch(`https://api.figma.com/v1/files/${FILE_KEY}/variables/local`, {
  headers: { "X-Figma-Token": token },
});
if (!res.ok) {
  console.error(`Figma API ${res.status}: ${await res.text()}`);
  process.exit(1);
}

await mkdir(new URL(".", OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(await res.json(), null, 2));
console.log("Saved figma/variables.json. Next: pnpm tokens && pnpm build");
