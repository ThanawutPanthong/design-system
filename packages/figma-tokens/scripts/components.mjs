// A Figma component set (GET /nodes response) -> the values of each variant that a recipe can match.
// The result is committed as snapshot/components.json and compared with the recipes by `pnpm check:figma`.

import { PRIMITIVE } from "./primitive.mjs";

const hex = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
const toHex = ({ r, g, b, a }) => "#" + hex(r) + hex(g) + hex(b) + (a < 1 ? hex(a) : "");
const visible = (item) => item.visible !== false;

// The config path of a variable, or undefined when the SDK has no such token (another file, or a primitive the
// check cannot see). The check then compares the color Figma resolved.
function tokenPath(meta, alias) {
  const variable = alias && meta.variables[alias.id];
  if (!variable || variable.remote) return undefined;
  const collection = meta.variableCollections[variable.variableCollectionId];
  if (!collection || collection.remote || PRIMITIVE.includes(collection.name)) return undefined;
  const tier = collection.name === "componentColor" ? "component" : "semantic";
  return [tier, collection.name, ...variable.name.split("/")].join(".");
}

function paint(meta, item) {
  if (item.type !== "SOLID") return { type: item.type };
  const token = tokenPath(meta, item.boundVariables?.color);
  const color = toHex({ ...item.color, a: item.color.a * (item.opacity ?? 1) });
  return token ? { token, color } : { color };
}

function effect(item) {
  return { type: item.type, color: toHex(item.color), x: item.offset.x, y: item.offset.y, blur: item.radius, spread: item.spread ?? 0 };
}

// Depth-first search of the visible layers.
function find(node, match) {
  for (const child of node.children ?? []) {
    if (!visible(child)) continue;
    if (match(child)) return child;
    const found = find(child, match);
    if (found) return found;
  }
  return undefined;
}

const isText = (node) => node.type === "TEXT";
// An icon is drawn by a vector shape. Its instance frames carry no visible fill.
const isIconShape = (node) => (node.type === "BOOLEAN_OPERATION" || node.type === "VECTOR") && (node.fills ?? []).some(visible);

function variantProps(name) {
  return Object.fromEntries(name.split(", ").map((pair) => pair.split("=")));
}

function reduceVariant(meta, styles, node) {
  const strokes = (node.strokes ?? []).filter(visible).map((item) => paint(meta, item));
  const text = find(node, isText);
  const icon = find(node, isIconShape);
  return {
    id: node.id,
    props: variantProps(node.name),
    height: node.absoluteBoundingBox.height,
    ...(node.minHeight !== undefined && { minHeight: node.minHeight }),
    radius: node.rectangleCornerRadii ?? node.cornerRadius ?? 0,
    padding: [node.paddingTop ?? 0, node.paddingRight ?? 0, node.paddingBottom ?? 0, node.paddingLeft ?? 0],
    gap: node.itemSpacing ?? 0,
    opacity: node.opacity ?? 1,
    fills: (node.fills ?? []).filter(visible).map((item) => paint(meta, item)),
    strokes,
    ...(strokes.length > 0 && { strokeWeight: node.strokeWeight, strokeAlign: node.strokeAlign }),
    effects: (node.effects ?? []).filter(visible).map(effect),
    ...(text && {
      label: {
        textStyle: styles[text.styles?.text]?.name,
        fontSize: text.style.fontSize,
        fontWeight: text.style.fontWeight,
        lineHeight: text.style.lineHeightPx,
        letterSpacing: text.style.letterSpacing,
        textDecoration: text.style.textDecoration ?? "NONE",
        textCase: text.style.textCase ?? "ORIGINAL",
        fills: (text.fills ?? []).filter(visible).map((item) => paint(meta, item)),
      },
    }),
    ...(icon && { icon: { fills: icon.fills.filter(visible).map((item) => paint(meta, item)) } }),
  };
}

export function reduceComponentSet(response, id, meta) {
  const entry = response.nodes[id];
  if (!entry || entry.document.type !== "COMPONENT_SET") throw new Error(`Figma returned no component set ${id}`);
  return entry.document.children.map((node) => reduceVariant(meta, entry.styles ?? {}, node));
}

// One variant per line, sorted by its props, so a Figma change shows as a small diff.
export function formatSnapshot(snapshot) {
  const sets = Object.entries(snapshot).map(([name, { id, variants }]) => {
    const lines = variants.map((variant) => JSON.stringify(variant)).sort((a, b) => {
      const [left, right] = [a, b].map((line) => JSON.stringify(JSON.parse(line).props));
      return left < right ? -1 : left > right ? 1 : 0;
    });
    return `  ${JSON.stringify(name)}: {\n    "id": ${JSON.stringify(id)},\n    "variants": [\n      ${lines.join(",\n      ")}\n    ]\n  }`;
  });
  return `{\n${sets.join(",\n")}\n}\n`;
}
