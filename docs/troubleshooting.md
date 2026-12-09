# Troubleshooting

| Symptom | Check |
| --- | --- |
| The compiler rejects a configuration | Run `pnpm validate:config` with the file path and follow the diagnostic's JSON path. Check token types, references and the configured mode names. |
| A recipe is missing after an edit | Run the relevant generation command again, then restart the consumer build. Verify that the intended configuration and target were used. |
| An SDK hook throws on render | Ensure the screen is a descendant of the platform's `DesignSystemProvider`. In Next.js, call hooks from client components. |
| Next.js first paint has missing or late styles | Check that the App Router cache provider wraps the theme provider and that the CSS initialization uses the desired default mode. |
| Chromium fails to launch | Install the pinned Playwright Chromium and host dependencies using the command in [installation](installation.md). |
| Native style is absent | Check the slot category and iOS or Android capability diagnostics. Use a device check to confirm the resulting style when available. |
| A package works locally but fails outside the workspace | Verify the declaration graph and peer dependencies with the tarball in an independent project. Use the platform-specific entry. |

See [compiler diagnostics](compiler-diagnostics.md), [Next.js integration](nextjs-integration.md) and [Native integration](native-integration.md).
