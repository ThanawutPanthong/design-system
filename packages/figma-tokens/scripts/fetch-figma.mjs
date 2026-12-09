// Pull the variables, styles and SDK-related components of the Design-System file into figma/.
// Run: FIGMA_TOKEN=<token> pnpm fetch:figma
// Token scopes: file_variables:read, file_content:read, library_content:read.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";

const FILE_KEY = "HbX8NJjFtlulHkEbhGz1km";
const API = `https://api.figma.com/v1/files/${FILE_KEY}`;
const OUT = new URL("../figma/", import.meta.url);

const token = process.env.FIGMA_TOKEN;
if (!token) fail("Missing FIGMA_TOKEN. Run: FIGMA_TOKEN=<token> pnpm fetch:figma");

function fail(message) {
  console.error(message);
  process.exit(1);
}

// Returns the raw body, because a whole component set can be too big to parse and stringify again.
async function get(path) {
  const res = await fetch(API + path, { headers: { "X-Figma-Token": token } });
  if (res.status === 429) fail(`Figma rate limit on ${path}. Wait ${res.headers.get("retry-after") ?? "a minute"} seconds and run again.`);
  if (!res.ok) fail(`Figma API ${res.status} on ${path}: ${await res.text()}`);
  return res.text();
}

// Everything is fetched before figma/ is replaced, so a failed run keeps the previous files.
const files = { "variables.json": await get("/variables/local") };

// /styles lists published styles only. Their values come from the style nodes. Without them, pnpm tokens still builds
// typography from the variables and leaves the elevations in the base config.
const styles = JSON.parse(await get("/styles")).meta.styles.filter((s) => s.style_type === "TEXT" || s.style_type === "EFFECT");
if (styles.length > 0) {
  const ids = encodeURIComponent(styles.map((s) => s.node_id).join(","));
  const { nodes } = JSON.parse(await get(`/nodes?ids=${ids}`));
  files["styles.json"] = JSON.stringify({ styles, nodes });
} else {
  console.warn("WARN The Design-System library is not published, so Figma returned no text or effect styles. Skipping them.");
}

// One request per component set: the Button sets are large, and /nodes allows 20 requests a minute.
const components = JSON.parse(await readFile(new URL("../figma-components.json", import.meta.url), "utf8"));
for (const [name, { id, recipe }] of Object.entries(components)) {
  if (recipe) files[`components/${name}.json`] = await get(`/nodes?ids=${encodeURIComponent(id)}`);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(new URL("components/", OUT), { recursive: true });
for (const [name, body] of Object.entries(files)) await writeFile(new URL(name, OUT), body);
const sets = Object.keys(files).filter((name) => name.startsWith("components/")).length;
console.log(`Saved the variables, ${styles.length} styles and ${sets} component sets. Next: pnpm tokens && pnpm build`);
