// figma/variables.json + figma/styles.json (Figma REST responses) -> dtcg/*.json (DTCG token files, one per collection + mode,
// typography from the type scale variables, and elevation from effect styles).
// figma/components/*.json -> snapshot/components.json, the Figma side of `pnpm check:figma`.
// The dtcg/ and snapshot/ files are committed, so a Figma change shows up as a reviewable diff.

import { access, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { formatSnapshot, reduceComponentSet } from "./components.mjs";

const INPUT = new URL("../figma/variables.json", import.meta.url);
const STYLES = new URL("../figma/styles.json", import.meta.url);
const OUT = new URL("../dtcg/", import.meta.url);
const COMPONENTS = new URL("../figma-components.json", import.meta.url);
const SNAPSHOT = new URL("../snapshot/components.json", import.meta.url);

const { meta } = JSON.parse(await readFile(INPUT, "utf8"));
// The REST API lists styles only after the library is published, so fetch:figma may have saved none.
const hasStyles = await access(STYLES).then(() => true, () => false);
const { styles, nodes } = hasStyles ? JSON.parse(await readFile(STYLES, "utf8")) : { styles: [], nodes: {} };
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

// "Label/Medium (M)" -> labelMediumEmphasize, "OnCard/TitleLarge" -> onCardTitleLarge.
function textStyleName(name) {
  const match = name.match(/^([A-Za-z]+)\/([A-Za-z]+(?: [A-Za-z]+)*)( \(M\))?$/);
  if (!match) throw new Error(`Text style ${name} does not follow the "Group/Name (M)" naming`);
  const [, group, words, emphasize] = match;
  const pascal = words.split(" ").map((word) => word[0].toUpperCase() + word.slice(1)).join("");
  return group[0].toLowerCase() + group.slice(1) + pascal + (emphasize ? "Emphasize" : "");
}

// A bound text property refers to its variable. The REST API wraps text bindings in an array.
function boundRef(style, field) {
  const bound = style.boundVariables?.[field];
  const alias = Array.isArray(bound) ? bound[0] : bound;
  if (!alias) return undefined;
  const target = variables[alias.id];
  if (!target || target.remote) throw new Error(`${style.name} binds ${field} to a variable outside this file`);
  return "{" + tokenPath(target).join(".") + "}";
}

// The token comes from the variables. The style can still carry what a token cannot, or a value it does not bind.
function checkTextStyle(name, node) {
  const style = node.style;
  for (const [field, plain] of [["textDecoration", "NONE"], ["textCase", "ORIGINAL"]]) {
    if (style[field] && style[field] !== plain) warnings.push(`Text style ${name} has ${field} ${style[field]}, which a typography token cannot carry`);
  }
  for (const field of ["fontFamily", "fontSize", "fontStyle", "lineHeight", "letterSpacing"]) {
    if (!boundRef({ ...node, name }, field)) warnings.push(`Text style ${name} does not bind ${field} to a variable, so its token may differ`);
  }
}

function shadowLayer(name, effect) {
  if (effect.type !== "DROP_SHADOW" && effect.type !== "INNER_SHADOW") throw new Error(`Effect style ${name} has a ${effect.type}, which is not a shadow`);
  const color = boundRef({ ...effect, name }, "color") ?? toHex(effect.color);
  const layer = { color, offsetX: `${effect.offset.x}px`, offsetY: `${effect.offset.y}px`, blur: `${effect.radius}px`, spread: `${effect.spread ?? 0}px` };
  return effect.type === "INNER_SHADOW" ? { ...layer, inset: true } : layer;
}

// Every text style is bound to _typeScale + _fontTheme variables, so typography tokens are built from those variables.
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

const elevation = {};
if (!hasStyles) warnings.push("figma/styles.json is missing because the library is not published. The elevations stay in the base config.");
for (const { node_id, name, style_type } of styles) {
  const node = nodes[node_id]?.document;
  if (!node) throw new Error(`Figma returned no node for style ${name}`);
  if (style_type === "TEXT") {
    if (!typography[textStyleName(name)]) throw new Error(`Text style ${name} has no type scale variables to build its token`);
    checkTextStyle(name, node);
  } else {
    const level = name.match(/^elevation\/elevation0*([1-9][0-9]*)$/)?.[1];
    if (!level) throw new Error(`Effect style ${name} is not an elevation level`);
    elevation[level] = { $type: "shadow", $value: node.effects.filter((e) => e.visible !== false).map((e) => shadowLayer(name, e)) };
  }
}
files["typography.json"] = { typography };
if (hasStyles) files["elevation.json"] = { elevation };

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const [name, tree] of Object.entries(files)) {
  await writeFile(new URL(name, OUT), JSON.stringify(tree, null, 2) + "\n");
}
console.log(`Wrote ${Object.keys(files).length} files to dtcg/`);

const snapshot = {};
// Every listed set, so the showcase page also lists the Figma components the SDK lacks.
for (const [name, { id }] of Object.entries(JSON.parse(await readFile(COMPONENTS, "utf8")))) {
  const response = JSON.parse(await readFile(new URL(`../figma/components/${name}.json`, import.meta.url), "utf8"));
  snapshot[name] = { id, variants: reduceComponentSet(response, id, meta) };
}
await mkdir(new URL(".", SNAPSHOT), { recursive: true });
await writeFile(SNAPSHOT, formatSnapshot(snapshot));
console.log(`Wrote ${Object.keys(snapshot).length} component sets to snapshot/components.json`);
for (const w of warnings) console.warn("WARN", w);
