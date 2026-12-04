// PROTOTYPE: run Style Dictionary on tokens/*.json once per theme (light, dark).
// Output: build/css/<theme>.css (CSS variables) and build/json/<theme>.json (nested object for the MUI theme).

import StyleDictionary from "style-dictionary";

// Primitive Tokens stay internal (ticket 07): they're used to resolve aliases but never written to the output.
const PRIMITIVE = ["bblPrimative", "attaPalette", "eecPalette", "_typeScale", "_fontTheme"];
const isPublic = (token) => !PRIMITIVE.includes(token.path[0]);

const themes = {
  light: { mode: "Light", selector: ':root, [data-theme="light"]' },
  dark: { mode: "Dark", selector: '[data-theme="dark"]' },
};

for (const [theme, { mode, selector }] of Object.entries(themes)) {
  const sd = new StyleDictionary({
    // Single-mode files plus only this theme's Light/Dark files, so the two modes never collide.
    source: ["tokens/!(*.Light|*.Dark).json", `tokens/*.${mode}.json`],
    log: { verbosity: "verbose" },
    platforms: {
      css: {
        transforms: ["name/kebab", "fontFamily/css", "typography/css/shorthand"],
        buildPath: "build/css/",
        files: [{ destination: `${theme}.css`, format: "css/variables", filter: isPublic, options: { selector } }],
      },
      json: {
        transforms: ["name/camel"],
        buildPath: "build/json/",
        files: [{ destination: `${theme}.json`, format: "json/nested", filter: isPublic }],
      },
    },
  });
  await sd.buildAllPlatforms();
}
