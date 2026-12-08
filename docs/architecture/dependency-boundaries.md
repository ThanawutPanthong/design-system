# Dependency boundaries

Arrows in this table are imports from the module to the listed dependencies. Module names are responsibility groupings. Create workspace projects as their interfaces become useful.

| Module | Permitted project dependencies |
| --- | --- |
| Schema | None |
| Core | Schema |
| Compiler orchestration | Schema, Core |
| MUI adapter | Core and framework-neutral compiler contracts |
| Native adapter | Core and framework-neutral compiler contracts |
| Build composition | Compiler, explicitly selected adapters |
| Native components | Native runtime and generated Native theme/recipes |
| SDK Web entry | Generated Web artifacts, Web provider, MUI and Web peers |
| SDK Native entry | Generated Native artifacts, Native components/provider and React Native peers |
| SDK tokens and schema entries | Relevant universal artifacts or schema modules only |
| Consumer playgrounds | Relevant SDK entry points, app-local platform dependencies and the private visual fixtures |
| Visual fixtures | None |
| Figma tokens | None. It writes `configs/design-system.bbl.json` for the compiler. |

Put adapter selection in a build composition module so the adapter contract does not pull concrete adapters back through compiler orchestration. Use separate target tasks and a common normalized input. Node filesystem operations stay in build tooling. Type-only imports are checked as well because declaration files can otherwise require unrelated packages.

## Distribution proposal

Publish one SDK with explicit `/web`, `/native`, `/tokens`, and `/schema` exports. Start by evaluating independent ESM entry points with matching declarations. Add a separate module format only if a supported consumer requires it. Preserve the Next.js client directive at the correct boundary. Externalize React and platform frameworks. Evaluate platform-specific optional peers and verify install behavior with npm and pnpm. Keep config and generated artifacts in the pack allowlist alongside documentation and licensing.

## Enforcement

Use Nx tags and lint import constraints, including cycle checks. Add negative dependency fixtures and inspect runtime graphs, declaration graphs and actual Vite, Next.js and Metro bundles. Install the packed artifact outside the workspace with only the target platform's dependencies. Also test framework-free token and schema consumption, duplicate React detection, SDK entry resolution, and absence of build-time modules from runtime bundles. [npm package metadata](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) · [Metro package exports](https://metrobundler.dev/docs/package-exports/) · [Node package exports](https://nodejs.org/api/packages.html)
