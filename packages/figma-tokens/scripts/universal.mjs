// Resolved tokens (dist/json/light.json, dark.json) -> token format of the SDK's Universal JSON.

import { isDeepStrictEqual } from "node:util";

// Button state colors: [generated name, filled button color, Figma state overlay].
const STATE_COLORS = ["Hovered", "Pressed", "Focused"].flatMap((state) => [
  [`color.action${state}`, "semanticColor.surface.action.actionPrimary", `semanticColor.overlaySurface.action.actionPrimary${state}`],
  [`color.secondary${state}`, "semanticColor.surface.action.actionSecondary", `semanticColor.overlaySurface.action.actionSecondary${state}`],
  [`color.negative${state}`, "semanticColor.surface.negative.negativePrimary", `semanticColor.overlaySurface.negative.negativePrimary${state}`],
  // Figma spells the inverse overlays "Inverese".
  [`color.actionInverse${state}`, "semanticColor.surface.action.actionPrimaryInverse", `semanticColor.overlaySurface.action.actionPrimaryInverese${state}`],
  [`color.secondaryInverse${state}`, "semanticColor.surface.action.actionSecondaryInverse", `semanticColor.overlaySurface.action.actionSecondaryInverese${state}`],
]);

const round = (n) => Number(n.toFixed(4));
const channels = (hex) => hex.slice(1).match(/../g).map((part) => parseInt(part, 16));
const isTypography = (value) => typeof value === "object" && "fontSize" in value;
// Shadow tokens are written as a list of layers, the only token value that is an array.
const isShadow = (value) => Array.isArray(value);
const isComposite = (value) => isTypography(value) || isShadow(value);
const isToken = (node) => Object.hasOwn(node, "$value");

function toDimension(value, path) {
  if (!/^-?[\d.]+px$/.test(value)) throw new Error(`Cannot convert ${path}: ${JSON.stringify(value)}`);
  return { value: parseFloat(value), unit: "px" };
}

function shadowLayer(layer, path) {
  const color = toToken(layer.color, `${path}.color`);
  if (color.$type !== "color") throw new Error(`Cannot convert ${path}.color: ${JSON.stringify(layer.color)}`);
  return {
    color: color.$value,
    ...Object.fromEntries(["offsetX", "offsetY", "blur", "spread"].map((field) => [field, toDimension(layer[field], `${path}.${field}`)])),
    ...(layer.inset && { inset: true }),
  };
}

export function toToken(value, path) {
  if (isShadow(value)) return { $type: "shadow", $value: value.map((layer, index) => shadowLayer(layer, `${path}.${index}`)) };
  if (isTypography(value)) {
    const fontSize = toDimension(value.fontSize, `${path}.fontSize`);
    const lineHeight = toDimension(value.lineHeight, `${path}.lineHeight`);
    return {
      $type: "typography",
      $value: {
        fontFamily: value.fontFamily.split(",").map((name) => name.replace(/['"]/g, "").trim()),
        fontSize,
        fontWeight: value.fontWeight,
        lineHeight: round(lineHeight.value / fontSize.value),
        letterSpacing: toDimension(value.letterSpacing, `${path}.letterSpacing`),
      },
    };
  }
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(value)) {
    const [r, g, b, a = 255] = channels(value).map((n) => round(n / 255));
    return { $type: "color", $value: { colorSpace: "srgb", components: [r, g, b], ...(a < 1 && { alpha: a }) } };
  }
  return { $type: "dimension", $value: toDimension(value, path) };
}

export function blend(base, overlay) {
  const [r, g, b, a = 255] = channels(overlay);
  const alpha = a / 255;
  const mixed = channels(base).map((n, i) => Math.round(n * (1 - alpha) + [r, g, b][i] * alpha));
  return "#" + mixed.map((n) => n.toString(16).padStart(2, "0")).join("");
}

function flatten(tree, path = []) {
  return Object.entries(tree).flatMap(([key, value]) => {
    const next = [...path, key];
    return typeof value === "object" && !isComposite(value) ? flatten(value, next) : [[next.join("."), value]];
  });
}

function readMode(tree) {
  const values = new Map(flatten(tree));
  // Figma lays a see-through color over a filled button, but the SDK replaces the whole background,
  // so using the overlay directly would make the button almost transparent.
  for (const [name, base, overlay] of STATE_COLORS) {
    for (const path of [base, overlay]) {
      if (!values.has(path)) throw new Error(`Missing ${path}, needed for the button state color ${name}`);
    }
    if (values.get(base).length !== 7) throw new Error(`${base} must be opaque to build the button state color ${name}`);
    values.set(name, blend(values.get(base), values.get(overlay)));
  }
  return values;
}

function setDeep(obj, path, token) {
  let node = obj;
  for (const key of path.slice(0, -1)) node = node[key] ??= {};
  node[path.at(-1)] = token;
}

export function toUniversal(light, dark) {
  const lightValues = readMode(light);
  const darkValues = readMode(dark);
  for (const path of new Set([...lightValues.keys(), ...darkValues.keys()])) {
    if (!lightValues.has(path) || !darkValues.has(path)) throw new Error(`${path} must exist in both light and dark`);
  }

  const tokens = { semantic: {}, component: {} };
  const darkOverrides = {};
  for (const [path, value] of lightValues) {
    const fullPath = `${path.startsWith("componentColor.") ? "component" : "semantic"}.${path}`;
    setDeep(tokens, fullPath.split("."), toToken(value, path));
    if (!isDeepStrictEqual(value, darkValues.get(path))) {
      darkOverrides[fullPath] = { $value: toToken(darkValues.get(path), path).$value };
    }
  }
  return { tokens, darkOverrides };
}

function mergeTokens(base, figma, path = []) {
  const merged = { ...base };
  for (const [key, node] of Object.entries(figma)) {
    const next = [...path, key];
    if (!Object.hasOwn(base, key)) {
      merged[key] = node;
    } else if (isToken(node) || isToken(base[key])) {
      throw new Error(`${next.join(".")} is already defined in the base config`);
    } else {
      merged[key] = mergeTokens(base[key], node, next);
    }
  }
  return merged;
}

export function mergeConfig(base, { tokens, darkOverrides }) {
  const { modes } = base.themes;
  for (const path of Object.keys(modes.dark.overrides)) {
    if (path.split(".").reduce((node, key) => node?.[key], tokens)) {
      throw new Error(`${path} comes from Figma, so the base config cannot override it in dark`);
    }
  }
  const dark = { ...modes.dark, overrides: { ...modes.dark.overrides, ...darkOverrides } };
  return {
    ...base,
    tokens: mergeTokens(base.tokens, tokens),
    themes: { ...base.themes, modes: { ...modes, dark } },
  };
}
