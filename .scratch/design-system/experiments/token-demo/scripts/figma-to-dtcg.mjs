// PROTOTYPE: turn the saved Figma Variables API response into DTCG token files, one per collection + mode.
// Input: ../figma-api/out/variables-local.json (no Figma call here). Output: tokens/*.json

import { readFile, writeFile, mkdir, rm } from "node:fs/promises";

const INPUT = new URL("../../figma-api/out/variables-local.json", import.meta.url);
const OUT = new URL("../tokens/", import.meta.url);

const { meta } = JSON.parse(await readFile(INPUT, "utf8"));
const collections = meta.variableCollections;
const variables = meta.variables;

const FONT_WEIGHTS = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800, Black: 900 };
const warnings = [];

const hex = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
function toHex({ r, g, b, a }) {
  return "#" + hex(r) + hex(g) + hex(b) + (a < 1 ? hex(a) : "");
}

const tokenPath = (v) => [collections[v.variableCollectionId].name, ...v.name.split("/")];
const ref = (v) => "{" + tokenPath(v).join(".") + "}";

// Remote (other library file) variables can't be referenced, so inline their value. Only single-mode remotes exist here.
function inlineRemote(target, from) {
  warnings.push(`${from} points to another library file (${collections[target.variableCollectionId].name}/${target.name}), value inlined`);
  return Object.values(target.valuesByMode)[0];
}

function toToken(v, value) {
  if (value?.type === "VARIABLE_ALIAS") {
    const target = variables[value.id];
    if (target.remote) return toToken(v, inlineRemote(target, v.name));
    return { $type: dtcgType(v), $value: ref(target) };
  }
  // Figma "alias + opacity" color (seen in componentColor). DTCG can't express this, so resolve it to a literal color.
  if (value?.color?.type === "VARIABLE_ALIAS") {
    const base = Object.values(variables[value.color.id].valuesByMode)[0];
    return { $type: "color", $value: toHex({ ...base, a: value.opacity / 100 }) };
  }
  if (v.resolvedType === "COLOR") return { $type: "color", $value: toHex(value) };
  if (v.resolvedType === "FLOAT") return { $type: "dimension", $value: `${value}px` };
  if (v.name.endsWith("fontWeight") || v.name.endsWith("fontWeightEmphasize")) return { $type: "fontWeight", $value: FONT_WEIGHTS[value] ?? value };
  if (v.name.startsWith("fontFamily/")) return { $type: "fontFamily", $value: value };
  return { $value: value };
}

function dtcgType(v) {
  if (v.resolvedType === "COLOR") return "color";
  if (v.resolvedType === "FLOAT") return "dimension";
  return undefined;
}

function setDeep(obj, path, token) {
  let node = obj;
  for (const key of path.slice(0, -1)) node = node[key] ??= {};
  node[path.at(-1)] = token;
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const files = {};
for (const c of Object.values(collections)) {
  if (c.remote) continue;
  const vars = c.variableIds.map((id) => variables[id]);
  if (vars.length === 0) continue;

  // spacing modes sm/md/lg are breakpoints (ticket 03): take spacing from one mode, DeviceWidth becomes breakpoint tokens.
  if (c.name === "spacing") {
    const spacing = {};
    const breakpoint = {};
    for (const v of vars) {
      if (v.name === "breakPoint/DeviceWidth") {
        for (const m of c.modes) breakpoint[m.name] = { $type: "dimension", $value: `${v.valuesByMode[m.modeId]}px` };
      } else {
        setDeep(spacing, tokenPath(v), toToken(v, v.valuesByMode[c.defaultModeId]));
      }
    }
    files["spacing.json"] = spacing;
    files["breakpoint.json"] = { breakpoint };
    continue;
  }

  for (const m of c.modes) {
    const tree = {};
    for (const v of vars) setDeep(tree, tokenPath(v), toToken(v, v.valuesByMode[m.modeId]));
    const name = c.modes.length > 1 ? `${c.name}.${m.name}.json` : `${c.name}.json`;
    files[name] = tree;
  }
}

// Typography composites built from _typeScale + _fontTheme (no text styles needed, see ticket 10 comment #3).
const typography = {};
for (const v of Object.values(variables)) {
  if (v.remote || collections[v.variableCollectionId].name !== "_typeScale" || !v.name.endsWith("/fontSize")) continue;
  const [group, style] = v.name.split("/");
  const base = `{_typeScale.${group}.${style}`;
  typography[style] = {
    $type: "typography",
    $value: {
      fontFamily: `{_fontTheme.fontFamily.${group}}`,
      fontSize: `${base}.fontSize}`,
      fontWeight: `${base}.fontWeight}`,
      lineHeight: `${base}.lineHeight}`,
      letterSpacing: `${base}.letterSpacing}`,
    },
  };
}
files["typography.json"] = { typography };

for (const [name, tree] of Object.entries(files)) {
  await writeFile(new URL(name, OUT), JSON.stringify(tree, null, 2));
}
console.log(`Wrote ${Object.keys(files).length} DTCG files to tokens/: ${Object.keys(files).join(", ")}`);
for (const w of warnings) console.warn("WARN", w);
