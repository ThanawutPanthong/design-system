// Run after `pnpm build`: checks the files in dist/ that other teams will consume.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { light, dark } from "../dist/js/index.js";
import * as native from "../dist/rn/index.js";
import { createDsTheme } from "../src/mui.js";

const PRIMITIVE = ["bblPrimative", "attaPalette", "eecPalette", "_typeScale", "_fontTheme"];
const readCss = (theme) => readFileSync(new URL(`../dist/css/${theme}.css`, import.meta.url), "utf8");
const css = { light: readCss("light"), dark: readCss("dark") };

function leaves(obj, path = []) {
  return Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" ? leaves(v, [...path, k]) : [[[...path, k].join("."), v]]));
}

test("no Primitive Token is exposed", () => {
  for (const name of PRIMITIVE) {
    assert.equal(Object.hasOwn(light, name), false, name);
    const kebab = name.replace(/^_/, "").replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
    assert.equal((css.light + css.dark).includes(`--${kebab}-`), false, name);
  }
});

test("light and dark have the same token names", () => {
  assert.deepEqual(leaves(dark).map(([path]) => path), leaves(light).map(([path]) => path));
});

test("every color is a hex value", () => {
  const colors = leaves(light.semanticColor).concat(leaves(dark.semanticColor), leaves(light.componentColor));
  for (const [path, value] of colors) assert.match(value, /^#[0-9a-f]{6}([0-9a-f]{2})?$/, path);
});

test("dark CSS only applies under data-theme=dark", () => {
  assert.ok(css.light.includes(':root, [data-theme="light"] {'));
  assert.ok(css.dark.includes('[data-theme="dark"] {'));
});

test("React Native values are unitless numbers", () => {
  assert.equal(native.light.radius.radius2, 8);
  assert.deepEqual(native.light.typography.labelMedium, { fontFamily: "BBL Sans", fontSize: 16, fontWeight: "400", lineHeight: 22, letterSpacing: 0 });
});

test("the MUI theme uses token colors for both color schemes", () => {
  const theme = createDsTheme();
  assert.equal(theme.colorSchemes.light.palette.primary.main, light.semanticColor.surface.action.actionPrimary);
  assert.equal(theme.colorSchemes.dark.palette.primary.main, dark.semanticColor.surface.action.actionPrimary);
});

test("extra MUI options are merged on top", () => {
  const theme = createDsTheme({ shape: { borderRadius: 2 } });
  assert.equal(theme.shape.borderRadius, 2);
  assert.equal(theme.typography.button.textTransform, "none");
});

test("text styles from different groups keep their own size", () => {
  assert.equal(Object.keys(light.typography).length, 31);
  assert.equal(light.typography.titleSmall.fontSize, "16px");
  assert.equal(light.typography.onCardTitleSmall.fontSize, "8px");
  assert.equal(light.typography.labelLarge.fontSize, "18px");
  assert.equal(light.typography.onCardLabelLarge.fontSize, "6px");
  assert.equal(light.typography.onCardTitleLarge.fontSize, "12px");
});
