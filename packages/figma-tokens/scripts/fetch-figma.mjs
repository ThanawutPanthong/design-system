// Pull the variables, styles, listed components and their variant images of the Design-System file into figma/.
// Run: FIGMA_TOKEN=<token> pnpm fetch:figma
// --skip-images leaves out the variant images, which only the local showcase page uses, and deletes saved ones.
// Token scopes: file_variables:read, file_content:read, library_content:read.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { API, FILE_KEY } from "./figma-file.mjs";

const SKIP_IMAGES = process.argv.includes("--skip-images");
// /nodes and /images allow 20 requests a minute, so those requests are spaced out.
const SLOW = /^\/(files\/[^/]+\/nodes|images\/)/;
const SLOW_GAP_MS = 3200;
let lastSlow = 0;
const OUT = new URL("../figma/", import.meta.url);

const token = process.env.FIGMA_TOKEN;
if (!token) fail("Missing FIGMA_TOKEN. Run: FIGMA_TOKEN=<token> pnpm fetch:figma");

function fail(message) {
  console.error(message);
  process.exit(1);
}

// Returns the raw body, because a whole component set can be too big to parse and stringify again.
async function request(path, options = {}) {
  if (SLOW.test(path)) {
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, lastSlow + SLOW_GAP_MS - Date.now())));
    lastSlow = Date.now();
  }
  return fetch(API + path, { headers: { "X-Figma-Token": token }, ...options });
}

async function get(path) {
  const res = await request(path);
  if (res.status === 429) fail(`Figma rate limit on ${path}. Wait ${res.headers.get("retry-after") ?? "a minute"} seconds and run again.`);
  if (!res.ok) fail(`Figma API ${res.status} on ${path}: ${await res.text()}`);
  return res.text();
}

// Everything is fetched before figma/ is replaced, so a failed run keeps the previous files.
const FILE = `/files/${FILE_KEY}`;
const files = { "variables.json": await get(`${FILE}/variables/local`) };

// /styles lists published styles only. Their values come from the style nodes. Without them, pnpm tokens still builds
// typography from the variables and leaves the elevations in the base config.
const styles = JSON.parse(await get(`${FILE}/styles`)).meta.styles.filter((s) => s.style_type === "TEXT" || s.style_type === "EFFECT");
if (styles.length > 0) {
  const ids = encodeURIComponent(styles.map((s) => s.node_id).join(","));
  const { nodes } = JSON.parse(await get(`${FILE}/nodes?ids=${ids}`));
  files["styles.json"] = JSON.stringify({ styles, nodes });
} else {
  console.warn("WARN The Design-System library is not published, so Figma returned no text or effect styles. Skipping them.");
}

// One request per component set, because the Button sets are large.
const components = JSON.parse(await readFile(new URL("../figma-components.json", import.meta.url), "utf8"));
const variantIds = [];
for (const [name, { id }] of Object.entries(components)) {
  const body = await get(`${FILE}/nodes?ids=${encodeURIComponent(id)}`);
  files[`components/${name}.json`] = body;
  variantIds.push(...JSON.parse(body).nodes[id].document.children.map((variant) => variant.id));
  console.log(`Fetched ${name}`);
}

// A PNG of every variant for the showcase page. Large variants can make Figma's render time out, so images come in
// small batches, and a failed batch is skipped with a warning: the images are only for viewing.
const IMAGE_BATCH = 20;
const imageIds = SKIP_IMAGES ? [] : variantIds;
let missingImages = 0;
for (let start = 0; start < imageIds.length; start += IMAGE_BATCH) {
  const ids = imageIds.slice(start, start + IMAGE_BATCH);
  const res = await request(`/images/${FILE_KEY}?format=png&scale=2&ids=${encodeURIComponent(ids.join(","))}`, { signal: AbortSignal.timeout(90_000) })
    .catch((error) => ({ ok: false, status: error.name, text: async () => error.message }));
  if (!res.ok) {
    console.warn(`WARN Figma did not render images ${start + 1}-${start + ids.length} (${res.status}): ${(await res.text()).slice(0, 200)}`);
    missingImages += ids.length;
    continue;
  }
  const { images } = await res.json();
  await Promise.all(ids.map(async (id) => {
    const image = images[id] && await fetch(images[id], { signal: AbortSignal.timeout(60_000) }).catch(() => undefined);
    if (!image?.ok) { missingImages++; return; }
    files[`images/${id.replace(":", "-")}.png`] = Buffer.from(await image.arrayBuffer());
  }));
  console.log(`Images ${start + ids.length}/${imageIds.length}`);
}
if (missingImages > 0) console.warn(`WARN ${missingImages} variant images are missing. Run again later to fill them in.`);

await rm(OUT, { recursive: true, force: true });
for (const folder of ["components/", "images/"]) await mkdir(new URL(folder, OUT), { recursive: true });
for (const [name, body] of Object.entries(files)) await writeFile(new URL(name, OUT), body);
const sets = Object.keys(files).filter((name) => name.startsWith("components/")).length;
const pictures = Object.keys(files).filter((name) => name.startsWith("images/")).length;
console.log(`Saved the variables, ${styles.length} styles, ${sets} component sets and ${pictures} images. Next: pnpm tokens && pnpm build`);
