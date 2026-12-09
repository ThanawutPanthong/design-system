import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPTS = fileURLToPath(new URL("../scripts/", import.meta.url));

// The script reads and writes next to itself, so it runs from a copy with the given Figma responses.
function convert(t, meta, styles = { styles: [], nodes: {} }, components = {}, componentResponses = {}) {
  const dir = mkdtempSync(join(tmpdir(), "figma-to-dtcg-"));
  t.after(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, "scripts"));
  mkdirSync(join(dir, "figma"));
  for (const script of ["figma-to-dtcg.mjs", "components.mjs", "primitive.mjs"]) cpSync(join(SCRIPTS, script), join(dir, "scripts", script));
  writeFileSync(join(dir, "figma-components.json"), JSON.stringify(components));
  mkdirSync(join(dir, "figma/components"));
  for (const [name, body] of Object.entries(componentResponses)) writeFileSync(join(dir, `figma/components/${name}.json`), JSON.stringify(body));
  writeFileSync(join(dir, "figma/variables.json"), JSON.stringify({ meta }));
  writeFileSync(join(dir, "figma/styles.json"), JSON.stringify(styles));
  const { status, stderr } = spawnSync(process.execPath, [join(dir, "scripts/figma-to-dtcg.mjs")], { encoding: "utf8" });
  return { status, stderr, read: (name) => JSON.parse(readFileSync(join(dir, name.includes("/") ? name : `dtcg/${name}`), "utf8")) };
}

function convertNumber(t, scopes) {
  const meta = {
    variableCollections: { c: { name: "border", modes: [{ modeId: "m", name: "Mode" }], defaultModeId: "m", variableIds: ["v"] } },
    variables: { v: { name: "width/thin", variableCollectionId: "c", resolvedType: "FLOAT", scopes, valuesByMode: { m: 0.5 } } },
  };
  const result = convert(t, meta);
  return { ...result, read: () => result.read("border.json") };
}

// Variables and style nodes shaped like the Figma REST responses.
const mode = [{ modeId: "m", name: "Mode 1" }];
const variable = (id, collection, name, resolvedType, scopes, value) =>
  [id, { id, name, variableCollectionId: collection, resolvedType, scopes, valuesByMode: { m: value } }];
const styleMeta = {
  variableCollections: {
    type: { name: "_typeScale", modes: mode, defaultModeId: "m", variableIds: ["size", "line", "spacing", "weight", "smallSize", "smallWeight"] },
    font: { name: "_fontTheme", modes: mode, defaultModeId: "m", variableIds: ["family"] },
    color: { name: "semanticColor", modes: mode, defaultModeId: "m", variableIds: ["shadow"] },
  },
  variables: Object.fromEntries([
    variable("size", "type", "label/labelMedium/fontSize", "FLOAT", ["FONT_SIZE"], 16),
    variable("line", "type", "label/labelMedium/lineHeight", "FLOAT", ["LINE_HEIGHT"], 22),
    variable("spacing", "type", "label/labelMedium/letterSpacing", "FLOAT", ["LETTER_SPACING"], 0),
    variable("weight", "type", "label/labelMedium/fontWeightEmphasize", "STRING", ["FONT_STYLE"], "Medium"),
    // A size without a text style must not become a typography token.
    variable("smallSize", "type", "label/labelSmall/fontSize", "FLOAT", ["FONT_SIZE"], 14),
    variable("smallWeight", "type", "label/labelSmall/fontWeight", "STRING", ["FONT_STYLE"], "Regular"),
    variable("family", "font", "fontFamily/label", "STRING", ["FONT_FAMILY"], "BBL Sans"),
    variable("shadow", "color", "utilities/shadow/shadow", "COLOR", ["EFFECT_COLOR"], { r: 0.09, g: 0.09, b: 0.1, a: 0.05 }),
  ]),
};
const alias = (id) => [{ type: "VARIABLE_ALIAS", id }];
const textNode = (style, boundVariables) => ({ document: { type: "TEXT", boundVariables, style: { lineHeightUnit: "PIXELS", ...style } } });
const styles = (...list) => ({
  styles: list.map(([node_id, name, style_type]) => ({ node_id, name, style_type })),
  nodes: Object.fromEntries(list.map(([id, , , node]) => [id, node])),
});
const labelMediumBold = ["1:1", "Label/Medium (M)", "TEXT", textNode(
  { fontFamily: "BBL Sans", fontWeight: 500, fontSize: 16, letterSpacing: 0, lineHeightPx: 22 },
  { fontFamily: alias("family"), fontSize: alias("size"), fontStyle: alias("weight"), lineHeight: alias("line"), letterSpacing: alias("spacing") },
)];

test("a text style becomes a typography token bound to its variables", (t) => {
  const result = convert(t, styleMeta, styles(labelMediumBold));
  assert.equal(result.status, 0, result.stderr);
  const { typography } = result.read("typography.json");
  assert.deepEqual(Object.keys(typography), ["labelMediumEmphasize"]);
  assert.deepEqual(typography.labelMediumEmphasize, {
    $type: "typography",
    $value: {
      fontFamily: "{_fontTheme.fontFamily.label}",
      fontSize: "{_typeScale.label.labelMedium.fontSize}",
      fontWeight: "{_typeScale.label.labelMedium.fontWeightEmphasize}",
      lineHeight: "{_typeScale.label.labelMedium.lineHeight}",
      letterSpacing: "{_typeScale.label.labelMedium.letterSpacing}",
    },
  });
});

test("an unbound text style keeps its own values and reports what typography cannot carry", (t) => {
  const link = ["1:2", "Hyperlink/Extra Large", "TEXT", textNode(
    { fontFamily: "BBL Sans", fontWeight: 400, fontSize: 18, letterSpacing: 0.5, lineHeightPx: 24, textDecoration: "UNDERLINE" },
  )];
  const result = convert(t, styleMeta, styles(link));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.read("typography.json").typography.hyperlinkExtraLarge.$value, {
    fontFamily: ["BBL Sans", "sans-serif"], fontSize: "18px", fontWeight: 400, lineHeight: "24px", letterSpacing: "0.5px",
  });
  assert.match(result.stderr, /Hyperlink\/Extra Large.*UNDERLINE/);
});

test("an effect style becomes an elevation shadow bound to its color variable", (t) => {
  const shadow = { type: "DROP_SHADOW", visible: true, color: { r: 0.09, g: 0.09, b: 0.1, a: 0.05 }, offset: { x: 0, y: 8 }, radius: 14,
    spread: 0, boundVariables: { color: { type: "VARIABLE_ALIAS", id: "shadow" } } };
  const result = convert(t, styleMeta, styles(["2:1", "elevation/elevation04", "EFFECT", { document: { type: "RECTANGLE", effects: [shadow] } }]));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.read("elevation.json").elevation["4"], {
    $type: "shadow",
    $value: [{ color: "{semanticColor.utilities.shadow.shadow}", offsetX: "0px", offsetY: "8px", blur: "14px", spread: "0px" }],
  });
});

test("a style the converter does not understand is rejected by name", (t) => {
  for (const unknown of [
    ["1:3", "Label Medium", "TEXT", labelMediumBold[3]],
    ["2:2", "glow/strong", "EFFECT", { document: { effects: [] } }],
    ["2:3", "elevation/elevation09", "EFFECT", { document: { effects: [{ type: "LAYER_BLUR", radius: 4 }] } }],
  ]) {
    const { status, stderr } = convert(t, styleMeta, styles(unknown));
    assert.equal(status, 1, unknown[1]);
    assert.match(stderr, new RegExp(unknown[1]));
  }
});

test("a number scoped to a length becomes px", (t) => {
  const result = convertNumber(t, ["STROKE_FLOAT"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.read().border.width.thin, { $type: "dimension", $value: "0.5px" });
});

test("a number that may not be a length is rejected by name", (t) => {
  for (const scopes of [["OPACITY"], ["GAP", "OPACITY"], ["ALL_SCOPES"], []]) {
    const { status, stderr } = convertNumber(t, scopes);
    assert.equal(status, 1, scopes.join());
    assert.match(stderr, /border\/width\/thin/);
  }
});

test("component sets with a recipe are written to the snapshot", (t) => {
  const set = { nodes: { "4:4": { document: { type: "COMPONENT_SET", children: [
    { type: "COMPONENT", name: "size=md", absoluteBoundingBox: { height: 44 }, children: [] },
  ] } } } };
  const components = { MainButton: { id: "4:4", recipe: "button" }, StatusBadge: { id: "5:5" } };
  const result = convert(t, styleMeta, undefined, components, { MainButton: set });
  assert.equal(result.status, 0, result.stderr);
  const snapshot = result.read("snapshot/components.json");
  assert.deepEqual(Object.keys(snapshot), ["MainButton"]);
  assert.deepEqual(snapshot.MainButton.variants.map((variant) => variant.props), [{ size: "md" }]);
});

test("a listed component set that was not fetched is reported by name", (t) => {
  const { status, stderr } = convert(t, styleMeta, undefined, { MainButton: { id: "4:4", recipe: "button" } });
  assert.equal(status, 1);
  assert.match(stderr, /MainButton/);
});

test("a component that uses a text style missing from the style list is rejected by name", (t) => {
  const label = { type: "TEXT", styles: { text: "9:9" }, fills: [], style: { fontSize: 12, fontWeight: 400, lineHeightPx: 16, letterSpacing: 0 } };
  const set = { nodes: { "4:4": {
    styles: { "9:9": { name: "Caption/Tiny", styleType: "TEXT" } },
    document: { type: "COMPONENT_SET", children: [
      { type: "COMPONENT", name: "size=md", absoluteBoundingBox: { height: 44 }, children: [label] },
    ] },
  } } };
  const { status, stderr } = convert(t, styleMeta, styles(labelMediumBold), { MainButton: { id: "4:4", recipe: "button" } }, { MainButton: set });
  assert.equal(status, 1);
  assert.match(stderr, /MainButton.*Caption\/Tiny/);
});
