// Read-only probe of the Figma REST API for ticket 10 (verify Figma API).
// Run: FIGMA_TOKEN=<your token> node check.mjs
// Saves raw responses to ./out so you can open them and see the real data shape.

import { mkdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const FILE_KEY = "HbX8NJjFtlulHkEbhGz1km"; // Design-System file
const API = "https://api.figma.com/v1";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "out");

const token = process.env.FIGMA_TOKEN;
if (!token) {
  console.error("Missing FIGMA_TOKEN. Run: FIGMA_TOKEN=<your token> node check.mjs");
  process.exit(1);
}

async function get(path, saveAs) {
  const res = await fetch(API + path, { headers: { "X-Figma-Token": token } });
  const body = await res.json().catch(() => ({}));
  console.log(`  GET ${path.split("?")[0]} -> ${res.status}`);
  if (!res.ok) {
    console.error("  Error body:", JSON.stringify(body));
    process.exit(1);
  }
  await writeFile(join(OUT, saveAs), JSON.stringify(body, null, 2));
  console.log(`  saved out/${saveAs}`);
  return body;
}

await mkdir(OUT, { recursive: true });

console.log("\n[1] Variables (colors, spacing, radius...)");
const vars = await get(`/files/${FILE_KEY}/variables/local`, "variables-local.json");
const collections = Object.values(vars.meta.variableCollections);
const variables = Object.values(vars.meta.variables);
for (const c of collections) {
  const count = variables.filter((v) => v.variableCollectionId === c.id).length;
  const modes = c.modes.map((m) => m.name).join("/");
  console.log(`  - ${c.name}: ${count} variables, modes ${modes}${c.hiddenFromPublishing ? " (hidden)" : ""}`);
}
const sample = variables.find((v) => v.resolvedType === "COLOR") ?? variables[0];
console.log("  sample variable:", JSON.stringify({ name: sample.name, type: sample.resolvedType, valuesByMode: sample.valuesByMode }));

console.log("\n[2] Styles list (only published styles show up here)");
const styles = await get(`/files/${FILE_KEY}/styles`, "styles.json");
const byType = {};
for (const s of styles.meta.styles) byType[s.style_type] = (byType[s.style_type] ?? 0) + 1;
console.log("  count by type:", JSON.stringify(byType), "(Figma file has 43 TEXT + 5 EFFECT)");

console.log("\n[2b] Published variables (is the library published at all?)");
const published = await get(`/files/${FILE_KEY}/variables/published`, "variables-published.json");
console.log(`  ${Object.keys(published.meta.variables).length} published variables`);

let wanted = styles.meta.styles.filter((s) => s.style_type === "TEXT" || s.style_type === "EFFECT");
if (wanted.length === 0) {
  // /styles only lists published styles, so fall back to the file's own style map (includes unpublished ones).
  console.log("\n[2c] No published styles, reading the style map from GET /files (depth=1)");
  const file = await get(`/files/${FILE_KEY}?depth=1`, "file-depth1.json");
  const local = Object.entries(file.styles ?? {}).filter(([, s]) => !s.remote);
  const count = {};
  for (const [, s] of local) count[s.styleType] = (count[s.styleType] ?? 0) + 1;
  console.log("  local styles by type:", JSON.stringify(count));
  wanted = local
    .filter(([, s]) => s.styleType === "TEXT" || s.styleType === "EFFECT")
    .map(([id, s]) => ({ node_id: id, name: s.name, style_type: s.styleType }));
}
if (wanted.length === 0) {
  // depth=1 only returns pages, so its style map is empty. Pages that use the styles list them in their own style map.
  // One page at a time, smallest first, and only the style map is kept: whole pages can be too big to save.
  console.log("\n[2d] Reading the style map page by page (Badge, Handbook)");
  const found = new Map();
  for (const pageId of ["4033:152", "4026:2"]) {
    const res = await fetch(`${API}/files/${FILE_KEY}/nodes?ids=${pageId}`, { headers: { "X-Figma-Token": token } });
    console.log(`  GET /nodes?ids=${pageId} -> ${res.status}, ${res.headers.get("content-length") ?? "?"} bytes`);
    if (!res.ok) continue;
    const body = await res.json();
    const page = body.nodes[pageId];
    for (const [id, s] of Object.entries(page?.styles ?? {})) {
      if (!s.remote && (s.styleType === "TEXT" || s.styleType === "EFFECT")) found.set(id, s);
    }
    console.log(`  styles so far: ${found.size}`);
  }
  await writeFile(join(OUT, "page-styles.json"), JSON.stringify(Object.fromEntries(found), null, 2));
  wanted = [...found].map(([id, s]) => ({ node_id: id, name: s.name, style_type: s.styleType }));
  const count = {};
  for (const s of wanted) count[s.style_type] = (count[s.style_type] ?? 0) + 1;
  console.log("  local TEXT/EFFECT styles used on these pages:", JSON.stringify(count));
}

console.log("\n[3] Style values via /nodes");
if (wanted.length === 0) {
  console.log("  no TEXT/EFFECT styles found, skipping");
  process.exit(0);
}
const ids = wanted.map((s) => s.node_id).join(",");
const nodes = await get(`/files/${FILE_KEY}/nodes?ids=${encodeURIComponent(ids)}`, "style-nodes.json");

let withValues = 0;
let withBound = 0;
for (const s of wanted) {
  const doc = nodes.nodes[s.node_id]?.document;
  if (!doc) continue;
  const hasValues = s.style_type === "TEXT" ? Boolean(doc.style?.fontSize) : Boolean(doc.effects?.length);
  if (hasValues) withValues++;
  if (doc.boundVariables && Object.keys(doc.boundVariables).length > 0) withBound++;
}
console.log(`  ${withValues}/${wanted.length} styles came back with real values`);
console.log(`  ${withBound}/${wanted.length} styles have boundVariables`);

const firstText = wanted.find((s) => s.style_type === "TEXT");
if (firstText) {
  const doc = nodes.nodes[firstText.node_id].document;
  const { fontFamily, fontSize, fontWeight, lineHeightPx, letterSpacing } = doc.style ?? {};
  console.log(`  sample text style "${firstText.name}":`, JSON.stringify({ fontFamily, fontSize, fontWeight, lineHeightPx, letterSpacing }));
  console.log("    boundVariables:", JSON.stringify(doc.boundVariables ?? null));
}
const firstEffect = wanted.find((s) => s.style_type === "EFFECT");
if (firstEffect) {
  const doc = nodes.nodes[firstEffect.node_id].document;
  console.log(`  sample effect style "${firstEffect.name}":`, JSON.stringify(doc.effects));
}

console.log("\nDone. Open the files in out/ to see the full data.");
