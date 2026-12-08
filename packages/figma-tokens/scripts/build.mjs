// dtcg/*.json -> dist/: CSS variables, JS/TS objects and a React Native object, for light and dark.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import StyleDictionary from "style-dictionary";

// Primitive Tokens stay internal (ticket 07): they resolve aliases but are never written to dist/.
const PRIMITIVE = ["bblPrimative", "attaPalette", "eecPalette", "_typeScale", "_fontTheme"];
const isPublic = (token) => !PRIMITIVE.includes(token.path[0]);

const THEMES = {
  light: { mode: "Light", selector: ':root, [data-theme="light"]' },
  dark: { mode: "Dark", selector: '[data-theme="dark"]' },
};

for (const [theme, { mode, selector }] of Object.entries(THEMES)) {
  const sd = new StyleDictionary({
    // Single-mode files plus only this theme's Light/Dark files, so the two modes never collide.
    source: ["dtcg/!(*.Light|*.Dark).json", `dtcg/*.${mode}.json`],
    log: { verbosity: "silent" },
    platforms: {
      css: {
        // CSS `font` shorthand can't carry letter-spacing, so typography is split into one variable per property.
        expand: { include: ["typography"] },
        transforms: ["name/kebab", "fontFamily/css"],
        buildPath: "dist/css/",
        files: [{ destination: `${theme}.css`, format: "css/variables", filter: isPublic, options: { selector } }],
      },
      json: {
        transforms: ["name/camel", "fontFamily/css"],
        buildPath: "dist/json/",
        files: [{ destination: `${theme}.json`, format: "json/nested", filter: isPublic }],
      },
    },
  });
  await sd.buildAllPlatforms();
}

const light = JSON.parse(await readFile("dist/json/light.json", "utf8"));
const dark = JSON.parse(await readFile("dist/json/dark.json", "utf8"));

// TS type of a token tree: every leaf is a string or number.
function toType(value, indent = "") {
  if (typeof value !== "object") return typeof value;
  const inner = indent + "  ";
  const lines = Object.entries(value).map(([k, v]) => `${inner}readonly ${JSON.stringify(k)}: ${toType(v, inner)};`);
  return `{\n${lines.join("\n")}\n${indent}}`;
}

async function writeModule(dir, values) {
  await mkdir(dir, { recursive: true });
  const js = Object.entries(values).map(([name, v]) => `export const ${name} = ${JSON.stringify(v, null, 2)};\n`);
  const dts = Object.entries(values).map(([name, v]) => `export declare const ${name}: ${toType(v)};\n`);
  await writeFile(`${dir}/index.js`, js.join("\n"));
  await writeFile(`${dir}/index.d.ts`, dts.join("\n"));
}

// React Native wants unitless numbers, a single font family name and fontWeight as a string.
function toNative(value, key) {
  if (typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toNative(v, k)]));
  if (key === "fontFamily") return value.split(",")[0].replace(/['"]/g, "").trim();
  if (key === "fontWeight") return String(value);
  if (typeof value === "string" && /^-?[\d.]+px$/.test(value)) return parseFloat(value);
  return value;
}

await writeModule("dist/js", { light, dark });
await writeModule("dist/rn", { light: toNative(light), dark: toNative(dark) });
console.log("Built dist/css, dist/json, dist/js, dist/rn");
