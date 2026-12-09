// figma/variables.json (Figma Variables API response) -> dtcg/*.json (DTCG token files, one per collection + mode).
// The dtcg/ files are committed, so a Figma change shows up as a reviewable diff.

import { readFile, writeFile, mkdir, rm } from "node:fs/promises";

const INPUT = new URL("../figma/variables.json", import.meta.url);
const OUT = new URL("../dtcg/", import.meta.url);

const { meta } = JSON.parse(await readFile(INPUT, "utf8"));
const collections = meta.variableCollections;
const variables = meta.variables;

const FONT_WEIGHTS = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800, Black: 900 };
// Figma numbers have no unit. Only these scopes are lengths, so anything else must not become px.
const LENGTH_SCOPES = ["WIDTH_HEIGHT", "GAP", "CORNER_RADIUS", "STROKE_FLOAT", "FONT_SIZE", "LINE_HEIGHT", "LETTER_SPACING"];
const warnings = [];

const hex = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
const toHex = ({ r, g, b, a }) => "#" + hex(r) + hex(g) + hex(b) + (a < 1 ? hex(a) : "");

const collectionName = (v) => collections[v.variableCollectionId].name;
const tokenPath = (v) => [collectionName(v), ...v.name.split("/")];

function aliasToken(v, aliasId) {
  const target = variables[aliasId];
  if (!target) throw new Error(`${collectionName(v)}/${v.name} points to unknown variable ${aliasId}`);
  // Variables from another library file can't be referenced, so their value is copied in.
  // Only single-mode remote collections exist in the file today.
  if (target.remote) {
    warnings.push(`${collectionName(v)}/${v.name} uses ${collectionName(target)}/${target.name} from another library file, value copied in`);
    return toToken(v, Object.values(target.valuesByMode)[0]);
  }
  return { $type: dtcgType(v), $value: "{" + tokenPath(target).join(".") + "}" };
}

function dtcgType(v) {
  if (v.resolvedType === "COLOR") return "color";
  if (v.resolvedType === "FLOAT") {
    if (v.scopes.length === 0 || !v.scopes.every((scope) => LENGTH_SCOPES.includes(scope))) {
      throw new Error(`${collectionName(v)}/${v.name} is a number that may not be a length (scopes: ${v.scopes.join(", ") || "none"})`);
    }
    return "dimension";
  }
  if (/fontWeight/.test(v.name)) return "fontWeight";
  if (v.name.startsWith("fontFamily/")) return "fontFamily";
  return undefined;
}

function toToken(v, value) {
  if (value?.type === "VARIABLE_ALIAS") return aliasToken(v, value.id);
  // Figma "alias + opacity" color. DTCG can't express it, so it becomes a literal color.
  if (value?.color?.type === "VARIABLE_ALIAS") {
    const base = Object.values(variables[value.color.id].valuesByMode)[0];
    return { $type: "color", $value: toHex({ ...base, a: value.opacity / 100 }) };
  }
  const $type = dtcgType(v);
  if ($type === "color") return { $type, $value: toHex(value) };
  if ($type === "dimension") return { $type, $value: `${value}px` };
  if ($type === "fontWeight") return { $type, $value: FONT_WEIGHTS[value] ?? value };
  // Fallback font for machines without BBL Sans.
  if ($type === "fontFamily") return { $type, $value: [value, "sans-serif"] };
  return { $value: value };
}

function setDeep(obj, path, token) {
  let node = obj;
  for (const key of path.slice(0, -1)) node = node[key] ??= {};
  node[path.at(-1)] = token;
}

const files = {};
for (const c of Object.values(collections)) {
  if (c.remote || c.variableIds.length === 0) continue;
  const vars = c.variableIds.map((id) => variables[id]);

  // spacing modes sm/md/lg are breakpoints, not densities (ticket 03): space values come from one mode,
  // DeviceWidth becomes breakpoint tokens.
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
    files[c.modes.length > 1 ? `${c.name}.${m.name}.json` : `${c.name}.json`] = tree;
  }
}

// Text styles aren't published, but every one is bound to _typeScale + _fontTheme variables,
// so typography tokens are built from those variables directly.
// A size with fontWeightEmphasize has a second text style in Figma, e.g. "Label/Medium (M)".
const typography = {};
const WEIGHT_SUFFIX = { fontWeight: "", fontWeightEmphasize: "Emphasize" };
for (const v of Object.values(variables)) {
  if (v.remote || collectionName(v) !== "_typeScale") continue;
  const [group, style, property] = v.name.split("/");
  if (!Object.hasOwn(WEIGHT_SUFFIX, property)) continue;
  const base = `{_typeScale.${group}.${style}`;
  // onCard reuses style names from other groups (titleSmall, labelLarge), so it keeps its group as a prefix.
  const name = (group === "onCard" ? `onCard${style[0].toUpperCase()}${style.slice(1)}` : style) + WEIGHT_SUFFIX[property];
  if (typography[name]) throw new Error(`Two text styles are named ${name}`);
  typography[name] = {
    $type: "typography",
    $value: {
      fontFamily: `{_fontTheme.fontFamily.${group}}`,
      fontSize: `${base}.fontSize}`,
      fontWeight: `${base}.${property}}`,
      lineHeight: `${base}.lineHeight}`,
      letterSpacing: `${base}.letterSpacing}`,
    },
  };
}
files["typography.json"] = { typography };

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const [name, tree] of Object.entries(files)) {
  await writeFile(new URL(name, OUT), JSON.stringify(tree, null, 2) + "\n");
}
console.log(`Wrote ${Object.keys(files).length} files to dtcg/`);
for (const w of warnings) console.warn("WARN", w);
