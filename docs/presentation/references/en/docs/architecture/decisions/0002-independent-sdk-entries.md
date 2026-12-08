---
status: accepted for local distribution
---

# Independent SDK entry points

Use one ESM tarball with explicit Web, Native, tokens and schema subpaths. Each has its own JavaScript entry and a declaration graph. Declarations use explicit relative JavaScript specifiers that NodeNext and bundler resolution can map to emitted types. Native resolver types ship with the Native declarations and the MUI augmentation is reachable from Web declarations.

The packer keeps React and platform frameworks external. All framework peers are optional at the package level, so Node schema and token users can install without React and each UI app can provide only its platform's peers. Ajv and jsonc-parser are runtime dependencies of the schema entry. The build uses the existing compiler once for Web, iOS and Android with one configuration identity.

The SDK binaries omit source maps from the archive. The packer checks dependency inputs and release verification inspects the installed package through consumer-produced maps. The manifest omits a global `sideEffects` override. The Web entry retains its Next.js client boundary, and generated metadata, compatibility reports and configuration ship in the archive for inspection.

Registry name and access, licensing and publishing approval remain separate release decisions. [Release guide](../../releasing.md)
