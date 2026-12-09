import assert from "node:assert/strict";
import { test } from "node:test";
import { formatSnapshot, reduceComponentSet } from "../scripts/components.mjs";

const meta = {
  variableCollections: {
    c: { name: "semanticColor" },
    k: { name: "componentColor" },
    p: { name: "bblPrimative" },
    r: { remote: true, name: "Semantic" },
  },
  variables: {
    surface: { name: "surface/action/actionPrimary", variableCollectionId: "c" },
    overlay: { name: "overlaySurface/action/actionPrimaryHovered", variableCollectionId: "c" },
    special: { name: "content/action/actionTertiarySpecial", variableCollectionId: "k" },
    blue: { name: "color/corporate/blue/80", variableCollectionId: "p" },
    remote: { name: "sizing/generic/4xl", variableCollectionId: "r", remote: true },
  },
};
const solid = (r, g, b, a = 1, id, extra) => ({
  type: "SOLID", blendMode: "NORMAL", color: { r, g, b, a }, ...extra,
  ...(id && { boundVariables: { color: { type: "VARIABLE_ALIAS", id } } }),
});

// Shaped like GET /v1/files/:key/nodes?ids=<component set>.
function response(children) {
  return {
    nodes: {
      "1:1": {
        document: { id: "1:1", name: "MainButton", type: "COMPONENT_SET", children },
        styles: { "10:17": { name: "Label/Medium (M)", styleType: "TEXT" } },
      },
    },
  };
}
const label = {
  type: "TEXT", name: "Label", styles: { text: "10:17" }, fills: [solid(1, 1, 1, 1, "special")],
  style: { fontSize: 16, fontWeight: 500, lineHeightPx: 22, letterSpacing: 0, lineHeightUnit: "PIXELS" },
};
const variant = {
  id: "1:2", type: "COMPONENT", name: "style=filled, state=hovered",
  absoluteBoundingBox: { width: 142, height: 44 }, minHeight: 44, cornerRadius: 10,
  paddingLeft: 16, paddingRight: 16, paddingTop: 10, paddingBottom: 10, itemSpacing: 6,
  fills: [solid(0, 0.392, 1, 1, "surface"), solid(0, 0.282, 0.718, 0.06, "overlay"), solid(1, 0, 0, 1, undefined, { visible: false })],
  strokes: [], strokeWeight: 1, strokeAlign: "INSIDE",
  children: [{ type: "FRAME", name: "hidden icon", visible: false, children: [{ ...label, name: "Hidden" }] }, label],
};

test("reduces each variant to the values a recipe can match", () => {
  const [reduced] = reduceComponentSet(response([variant]), "1:1", meta);
  assert.deepEqual(reduced, {
    id: "1:2",
    props: { style: "filled", state: "hovered" },
    height: 44,
    minHeight: 44,
    radius: 10,
    padding: [10, 16, 10, 16],
    gap: 6,
    opacity: 1,
    fills: [
      { token: "semantic.semanticColor.surface.action.actionPrimary", color: "#0064ff" },
      { token: "semantic.semanticColor.overlaySurface.action.actionPrimaryHovered", color: "#0048b70f" },
    ],
    strokes: [],
    effects: [],
    label: {
      textStyle: "Label/Medium (M)", fontSize: 16, fontWeight: 500, lineHeight: 22, letterSpacing: 0,
      textDecoration: "NONE", textCase: "ORIGINAL",
      fills: [{ token: "component.componentColor.content.action.actionTertiarySpecial", color: "#ffffff" }],
    },
  });
});

test("keeps the color of a paint whose variable is not a token", () => {
  const plain = {
    type: "COMPONENT", name: "state=enable", absoluteBoundingBox: { width: 20, height: 20 },
    rectangleCornerRadii: [4, 4, 0, 0], opacity: 0.5,
    fills: [solid(0, 0.282, 0.718, 1, "blue"), solid(0, 0, 0, 1, undefined, { opacity: 0.5 })],
    strokes: [solid(0, 0, 0, 1, "remote")], strokeWeight: 1.5, strokeAlign: "CENTER",
    effects: [{ type: "DROP_SHADOW", visible: true, color: { r: 0, g: 0, b: 0, a: 0.1 }, offset: { x: 0, y: 2 }, radius: 4 }],
    children: [],
  };
  const [reduced] = reduceComponentSet(response([plain]), "1:1", meta);
  assert.deepEqual(reduced.fills, [{ color: "#0048b7" }, { color: "#00000080" }]);
  assert.deepEqual(reduced.strokes, [{ color: "#000000" }]);
  assert.equal(reduced.strokeWeight, 1.5);
  assert.equal(reduced.strokeAlign, "CENTER");
  assert.deepEqual(reduced.radius, [4, 4, 0, 0]);
  assert.equal(reduced.minHeight, undefined);
  assert.deepEqual(reduced.padding, [0, 0, 0, 0]);
  assert.equal(reduced.opacity, 0.5);
  assert.deepEqual(reduced.effects, [{ type: "DROP_SHADOW", color: "#0000001a", x: 0, y: 2, blur: 4, spread: 0 }]);
  assert.equal(reduced.label, undefined);
});

test("records the color of the first visible icon shape", () => {
  const icon = {
    type: "INSTANCE", name: "Icon", fills: [], children: [
      { type: "INSTANCE", name: "icon", fills: [solid(0, 0, 0, 1, undefined, { visible: false })], children: [
        { type: "BOOLEAN_OPERATION", name: "Union", fills: [solid(1, 1, 1, 1, "special")], children: [{ type: "VECTOR", fills: [] }] },
      ] },
    ],
  };
  const hidden = { ...icon, name: "hidden", visible: false, children: [{ type: "VECTOR", fills: [solid(1, 0, 0, 1)] }] };
  const [reduced] = reduceComponentSet(response([{ ...variant, children: [hidden, icon] }]), "1:1", meta);
  assert.deepEqual(reduced.icon, { fills: [{ token: "component.componentColor.content.action.actionTertiarySpecial", color: "#ffffff" }] });
  assert.equal(reduceComponentSet(response([variant]), "1:1", meta)[0].icon, undefined);
});

test("records a paint it cannot compare instead of dropping it", () => {
  const gradient = { ...variant, fills: [{ type: "GRADIENT_LINEAR", gradientStops: [] }] };
  assert.deepEqual(reduceComponentSet(response([gradient]), "1:1", meta)[0].fills, [{ type: "GRADIENT_LINEAR" }]);
});

test("names the component set Figma did not return", () => {
  assert.throws(() => reduceComponentSet({ nodes: { "1:1": null } }, "1:1", meta), /1:1/);
});

test("writes one variant per line in a stable order", () => {
  const second = { ...variant, name: "style=filled, state=enable" };
  const snapshot = { MainButton: { id: "1:1", variants: reduceComponentSet(response([variant, second]), "1:1", meta) } };
  const text = formatSnapshot(snapshot);
  assert.deepEqual(JSON.parse(text), {
    MainButton: { id: "1:1", variants: [snapshot.MainButton.variants[1], snapshot.MainButton.variants[0]] },
  });
  assert.equal(text.split("\n").filter((line) => line.includes('"props"')).length, 2);
  assert.equal(formatSnapshot(snapshot), text);
});
