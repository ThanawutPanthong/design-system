// Run after `pnpm build`: checks the files in dist/ that other teams will consume.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { light, dark } from "../dist/js/index.js";
import * as native from "../dist/rn/index.js";
import { createDsTheme } from "../src/mui.js";

const PRIMITIVE = ["bblPrimative", "attaPalette", "eecPalette", "_typeScale", "_fontTheme"];
const css = { light: readFileSync("dist/css/light.css", "utf8"), dark: readFileSync("dist/css/dark.css", "utf8") };

function leaves(obj, path = []) {
  return Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" ? leaves(v, [...path, k]) : [[[...path, k].join("."), v]]));
}

describe("dist", () => {
  test("no Primitive Token is exposed", () => {
    for (const name of PRIMITIVE) {
      expect(Object.keys(light)).not.toContain(name);
      const kebab = name.replace(/^_/, "").replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
      expect(css.light + css.dark).not.toContain(`--${kebab}-`);
    }
  });

  test("light and dark have the same token names", () => {
    expect(leaves(dark).map(([path]) => path)).toEqual(leaves(light).map(([path]) => path));
  });

  test("every color is a hex value", () => {
    const colors = leaves(light.semanticColor).concat(leaves(dark.semanticColor), leaves(light.componentColor));
    for (const [path, value] of colors) expect(value, path).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
  });

  test("dark CSS only applies under data-theme=dark", () => {
    expect(css.light).toContain(':root, [data-theme="light"] {');
    expect(css.dark).toContain('[data-theme="dark"] {');
  });

  test("React Native values are unitless numbers", () => {
    expect(native.light.radius.radius2).toBe(8);
    expect(native.light.typography.labelMedium).toEqual({ fontFamily: "BBL Sans", fontSize: 16, fontWeight: "400", lineHeight: 22, letterSpacing: 0 });
  });
});

describe("MUI adapter", () => {
  test("uses token colors for both color schemes", () => {
    const theme = createDsTheme();
    expect(theme.colorSchemes.light.palette.primary.main).toBe(light.semanticColor.surface.action.actionPrimary);
    expect(theme.colorSchemes.dark.palette.primary.main).toBe(dark.semanticColor.surface.action.actionPrimary);
  });

  test("extra options are merged on top", () => {
    const theme = createDsTheme({ shape: { borderRadius: 2 } });
    expect(theme.shape.borderRadius).toBe(2);
    expect(theme.typography.button.textTransform).toBe("none");
  });
});
