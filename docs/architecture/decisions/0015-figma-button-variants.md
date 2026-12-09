---
status: accepted
---

# Button variants from Figma and the textDecoration property

The Figma MainButton and IconButton have variants the SDK lacked: isNegative, isInverse, the xs size, the linkText style on Button and the inLine style on IconButton. On 2026-12-09 the owner approved these public names for the `button` and `iconButton` recipes:

| Figma | Recipe option | Web (MUI) |
| --- | --- | --- |
| isNegative | `intent: negative` | `color="error"` |
| isInverse | `intent: primaryInverse`, `neutralInverse` | custom colors `primaryInverse`, `neutralInverse` |
| xs | `size: xsmall` | custom size `xsmall` |
| linkText | `appearance: link` | custom Button variant `link` |
| inLine | `appearance: inline` on IconButton | `data-appearance="inline"` |

Inverse and negative are intents because Figma never combines them, and each only changes colors. That keeps one `intent` prop and maps to MUI's own `color` prop. The custom MUI colors, size and variant are added to MUI's types by the generated augmentation, and only when the configuration's recipe styles them, so other configurations do not offer options that draw nothing.

Small buttons keep the Figma look and get a larger invisible touch area: 44 on Native through `hitSlop`, and 24 on Web, the WCAG 2.2 AA target size.

The link underline needs a style property, so Universal JSON gains `textDecoration` with the keywords `none` and `underline`. It is a keyword like `textAlign`, not a token, because DTCG typography has no text decoration and Figma keeps it outside its type scale variables. Web writes CSS `text-decoration`. Native writes `textDecorationLine` on text slots. Other decorations, such as line-through, wait for a real need.

The change only adds an optional property, so every existing configuration stays valid and `schemaVersion` stays `1.0.0`. A configuration that uses `textDecoration` needs an SDK release that includes it, which is a minor version.
