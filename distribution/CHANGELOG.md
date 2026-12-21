# Changelog

## 1.5.0-rc.3

- Web: a loading Button hides its label under the centered spinner again, and a loading IconButton hides its icon. The recipe's text color had kept them visible.
- Web: the IconButton spinner takes the recipe's icon color instead of MUI's disabled color.
- Web: a TextField with `variant="standard"` shows its label while it is empty. The recipe's background had covered it.

## 1.5.0-rc.2

- Native: a Button or IconButton focused by a keyboard or remote now shows the recipe's `focusVisible` style. React Native does not report that focus on iOS by default, so this mainly affects Android.

## 1.5.0-rc.1

- The package is now `@thanawutpanthong/design-system`, published to GitHub Packages under a proprietary license, and bundles the BBL design. Replace `@company/design-system` imports and add the `.npmrc` from the README.
- Web: Button and other token-based text no longer turn uppercase, because a typography token has no letter case.
- Web: Button no longer adds MUI's elevation shadow by default. Pass `disableElevation={false}` to restore it.
- Web: the recipe color of the Button loading indicator now applies. It previously kept MUI's disabled color.
- Web: the `iconButton` recipe now styles MUI IconButton. Set `data-appearance="solid"` or `"outline"` for those styles; without it an IconButton is a ghost button.
- Native: a Button shorter than 44 keeps its height and gets a `hitSlop` that brings its touch area to 44. A `hitSlop` prop replaces it.
- Native: IconButton passes its appearance and intent to the `iconButton` recipe. Recipes that declare only size are unaffected.
- Universal JSON: style rules accept `textDecoration` with `none` or `underline`. Web writes CSS `text-decoration`; Native writes `textDecorationLine` on text slots. Existing configurations stay valid.
- Button: a recipe can style a `link` appearance. Web maps it to the custom MUI variant `variant="link"`, which the generated augmentation adds only when the recipe styles it; Native accepts `appearance="link"`. The BBL design uses the Figma linkText style: no padding, the Hyperlink text styles and an underline.
- Button and IconButton: a recipe can style `primaryInverse` and `neutralInverse` intents for buttons on dark surfaces. Web maps them to the custom MUI colors `color="primaryInverse"` and `"neutralInverse"`, which the generated augmentation adds only when the recipe styles them. The BBL design uses the Figma inverse colors.
- Button and IconButton: a recipe can style an `xsmall` size. Web maps it to MUI `size="xsmall"`, and the generated augmentation adds that value only when the recipe styles it. The BBL design uses the Figma xs size (28).
- Native: a Button narrower than 44, such as an xsmall IconButton, also gets a sideways `hitSlop` that brings its touch area to 44.
- Button and IconButton: a recipe can style a `negative` intent for destructive actions. Web maps it to MUI `color="error"`; Native accepts `intent="negative"`. The BBL design uses the Figma negative colors.

## 1.4.0

- Adds Native IconButton, Switch, Checkbox, Radio and SearchInput with Universal JSON recipes.
- Preserves native Switch props and TextInput refs. Checkbox and Radio expose controlled selection and native accessibility semantics.

## 1.2.0

- Adds the Native foundation tier: View, Text, Pressable, Image, ScrollView, Stack, HorizontalStack, VerticalStack, Spacer, and Divider.
- Adds optional Native foundation recipes to the reference configuration. Earlier Button and TextInput designs are still supported by the package builder.

## 1.0.0

- First local distribution of the MUI theme, Native Button and TextInput, universal design tokens, and configuration validation.
- Ships the blue reference design with an 8-unit Button radius and 44-unit default minimum height.

## Design upgrade verification

The 1.1.0 verification build changes the primary action to purple, the Button radius to 12 and its default minimum height to 48. Review the resulting layout change against consumer constraints before using this version for a release.
