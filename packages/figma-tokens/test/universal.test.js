import assert from "node:assert/strict";
import { test } from "node:test";
import { blend, mergeConfig, toToken, toUniversal } from "../scripts/universal.mjs";

// Every tree needs the button colors and the state overlays that are blended into them.
const tree = (extra) => ({
  semanticColor: {
    surface: {
      action: { actionPrimary: "#0064ff", actionSecondary: "#e3e3e5", actionPrimaryInverse: "#357ef8", actionSecondaryInverse: "#46464d" },
      negative: { negativePrimary: "#e21056" },
    },
    overlaySurface: {
      action: {
        actionPrimaryHovered: "#0048b70f", actionPrimaryPressed: "#0048b71a", actionPrimaryFocused: "#0048b70f",
        actionSecondaryHovered: "#a9a9aa1f", actionSecondaryPressed: "#a9a9aa29", actionSecondaryFocused: "#a9a9aa1f",
        // Figma spells these "Inverese".
        actionPrimaryInvereseHovered: "#0048b71f", actionPrimaryInveresePressed: "#0048b729", actionPrimaryInvereseFocused: "#0048b71f",
        actionSecondaryInvereseHovered: "#3232381f", actionSecondaryInveresePressed: "#32323829", actionSecondaryInvereseFocused: "#3232381f",
      },
      negative: { negativePrimaryHovered: "#a30c420f", negativePrimaryPressed: "#a30c421f", negativePrimaryFocused: "#a30c420f" },
    },
  },
  ...extra,
});

test("converts colors, dimensions and typography", () => {
  assert.deepEqual(toToken("#0064ff", "a"), { $type: "color", $value: { colorSpace: "srgb", components: [0, 0.3922, 1] } });
  assert.deepEqual(toToken("#0064ff33", "a").$value, { colorSpace: "srgb", components: [0, 0.3922, 1], alpha: 0.2 });
  assert.deepEqual(toToken("8px", "a"), { $type: "dimension", $value: { value: 8, unit: "px" } });
  assert.deepEqual(
    toToken({ fontFamily: "'BBL Sans', sans-serif", fontSize: "14px", fontWeight: 400, lineHeight: "20px", letterSpacing: "-0.5px" }, "a"),
    {
      $type: "typography",
      $value: {
        fontFamily: ["BBL Sans", "sans-serif"],
        fontSize: { value: 14, unit: "px" },
        fontWeight: 400,
        lineHeight: 1.4286,
        letterSpacing: { value: -0.5, unit: "px" },
      },
    },
  );
});

test("converts shadow layers from the resolved token files", () => {
  const layer = { color: "#17171a0d", offsetX: "0px", offsetY: "8px", blur: "14px", spread: "0px" };
  assert.deepEqual(toToken([layer, { ...layer, inset: true }], "elevation.4"), {
    $type: "shadow",
    $value: [0, 1].map((index) => ({
      color: { colorSpace: "srgb", components: [0.0902, 0.0902, 0.102], alpha: 0.051 },
      offsetX: { value: 0, unit: "px" },
      offsetY: { value: 8, unit: "px" },
      blur: { value: 14, unit: "px" },
      spread: { value: 0, unit: "px" },
      ...(index === 1 && { inset: true }),
    })),
  });
});

test("keeps a shadow as one token and puts its dark color in the overrides", () => {
  const layer = (color) => [{ color, offsetX: "0px", offsetY: "0px", blur: "2px", spread: "0px" }];
  const { tokens, darkOverrides } = toUniversal(tree({ elevation: { 1: layer("#17171a0d") } }), tree({ elevation: { 1: layer("#17171a4d") } }));
  assert.equal(tokens.semantic.elevation["1"].$type, "shadow");
  assert.deepEqual(darkOverrides["semantic.elevation.1"].$value[0].color.alpha, 0.302);
});

test("rejects values it cannot convert", () => {
  assert.throws(() => toToken("auto", "spacing.general.fill"), /spacing\.general\.fill/);
});

test("blends the pressed overlay into an opaque color", () => {
  assert.equal(blend("#0064ff", "#0048b71a"), "#0061f8");
  assert.equal(blend("#357ef8", "#0048b729"), "#2c75ee");
});

test("blends every state overlay into the filled button color it covers", () => {
  const { tokens } = toUniversal(tree({}), tree({}));
  const hex = (name) => "#" + tokens.semantic.color[name].$value.components.map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");
  assert.deepEqual(
    ["actionHovered", "actionPressed", "actionFocused", "secondaryHovered", "secondaryPressed", "secondaryFocused",
      "negativeHovered", "negativePressed", "negativeFocused", "actionInverseHovered", "actionInversePressed", "actionInverseFocused",
      "secondaryInverseHovered", "secondaryInversePressed", "secondaryInverseFocused"].map(hex),
    ["#0062fb", "#0061f8", "#0062fb", "#dcdcde", "#dadadc", "#dcdcde", "#de1055", "#da1054", "#de1055",
      "#2f77f0", "#2c75ee", "#2f77f0", "#44444a", "#43434a", "#44444a"],
  );
});

test("an opaque pressed color replaces the button color", () => {
  assert.equal(blend("#0064ff", "#0048b7"), "#0048b7");
});

test("rejects a see-through button color by name", () => {
  const broken = tree({});
  broken.semanticColor.surface.action.actionPrimary = "#0064ff80";
  assert.throws(() => toUniversal(broken, broken), /surface\.action\.actionPrimary must be opaque/);
});

test("places collections by tier and keeps only dark differences", () => {
  const { tokens, darkOverrides } = toUniversal(
    tree({ radius: { radius2: "8px" }, componentColor: { x: "#ffffff" } }),
    tree({ radius: { radius2: "8px" }, componentColor: { x: "#000000" } }),
  );
  assert.equal(tokens.semantic.radius.radius2.$value.value, 8);
  assert.ok(tokens.component.componentColor.x);
  assert.ok(tokens.semantic.color.actionPressed);
  assert.deepEqual(darkOverrides, { "component.componentColor.x": { $value: { colorSpace: "srgb", components: [0, 0, 0] } } });
});

test("rejects a token that exists in one mode only", () => {
  assert.throws(() => toUniversal(tree({ radius: { a: "1px" } }), tree({})), /radius\.a/);
  assert.throws(() => toUniversal(tree({}), tree({ radius: { a: "1px" } })), /radius\.a/);
});

test("names the missing token when a state color cannot be built", () => {
  for (const overlay of ["actionPrimaryPressed", "actionSecondaryFocused"]) {
    const broken = tree({});
    delete broken.semanticColor.overlaySurface.action[overlay];
    assert.throws(() => toUniversal(broken, broken), new RegExp(overlay));
  }
});

const number = { $type: "number", $value: 1 };
const baseWith = (semantic) => ({
  tokens: { primitive: { one: number }, semantic, component: {} },
  themes: { modes: { light: { overrides: {} }, dark: { overrides: {} } } },
});

test("merges Figma tokens and dark overrides without changing the base", () => {
  const base = baseWith({ radius: { default: number } });
  const merged = mergeConfig(base, toUniversal(tree({ radius: { a: "1px" } }), tree({ radius: { a: "2px" } })));
  assert.deepEqual(Object.keys(merged.tokens.semantic.radius), ["default", "a"]);
  assert.deepEqual(merged.themes.modes.dark.overrides, { "semantic.radius.a": { $value: { value: 2, unit: "px" } } });
  assert.deepEqual(base, baseWith({ radius: { default: number } }));
});

test("rejects a base token that a Figma token would overwrite", () => {
  const universal = toUniversal(tree({ radius: { radius2: "8px" } }), tree({ radius: { radius2: "8px" } }));
  assert.throws(() => mergeConfig(baseWith({ radius: { radius2: number } }), universal), /semantic\.radius\.radius2/);
  assert.throws(() => mergeConfig(baseWith({ radius: number }), universal), /semantic\.radius/);
  assert.throws(() => mergeConfig(baseWith({ radius: { radius2: { nested: number } } }), universal), /semantic\.radius\.radius2/);
});

test("rejects a base dark override for a Figma token", () => {
  const base = baseWith({});
  base.themes.modes.dark.overrides["semantic.radius.a"] = { $value: { value: 9, unit: "px" } };
  const same = toUniversal(tree({ radius: { a: "1px" } }), tree({ radius: { a: "1px" } }));
  const different = toUniversal(tree({ radius: { a: "1px" } }), tree({ radius: { a: "2px" } }));
  assert.throws(() => mergeConfig(base, same), /semantic\.radius\.a/);
  assert.throws(() => mergeConfig(base, different), /semantic\.radius\.a/);
});
