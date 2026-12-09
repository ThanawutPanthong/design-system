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

// /styles lists published styles only. Until the library is published, figma-styles.json lists them instead.
// Their values come from the style nodes either way.
const isTokenStyle = (s) => s.style_type === "TEXT" || s.style_type === "EFFECT";
let styles = JSON.parse(await get("/styles")).meta.styles.filter(isTokenStyle);
if (styles.length === 0) {
  styles = JSON.parse(await readFile(new URL("../figma-styles.json", import.meta.url), "utf8")).filter(isTokenStyle);
  if (styles.length === 0) fail("No published text or effect styles, and figma-styles.json lists none. Publish the Design-System library in Figma.");
  console.warn(`WARN The library is not published, so the ${styles.length} styles in figma-styles.json are used. A style added in Figma since then is missed.`);
}
const ids = encodeURIComponent(styles.map((s) => s.node_id).join(","));
const { nodes } = JSON.parse(await get(`/nodes?ids=${ids}`));
files["styles.json"] = JSON.stringify({ styles, nodes });

// One request per component set: the Button sets are large, and /nodes allows 20 requests a minute.
const components = JSON.parse(await readFile(new URL("../figma-components.json", import.meta.url), "utf8"));
for (const [name, { id, recipe }] of Object.entries(components)) {
  if (recipe) files[`components/${name}.json`] = await get(`/nodes?ids=${encodeURIComponent(id)}`);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(new URL("components/", OUT), { recursive: true });
for (const [name, body] of Object.entries(files)) await writeFile(new URL(name, OUT), body);
console.log(`Saved ${styles.length} styles and ${Object.keys(files).length - 2} component sets. Next: pnpm tokens && pnpm build`);
