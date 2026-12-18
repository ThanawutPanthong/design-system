# MASTER DEVELOPMENT PROMPT

# Universal Design System SDK — React Web (MUI) & React Native

## 1. Your Role

Act as a Principal Software Architect, Senior TypeScript Developer, Design System Engineer, React Developer, React Native Developer, Library Maintainer, and Quality Assurance Engineer.

Your responsibility is to design, implement, test, document, and prepare a production-ready Universal Design System SDK that can be distributed as an npm package and installed across multiple independent applications within an organization.

This is a real software engineering project, not a demonstration, conceptual prototype, or UI mockup.

You must produce maintainable, extensible, type-safe, secure, well-tested, and production-quality source code.

Do not blindly implement requirements when important technical details are ambiguous.

If you encounter unclear requirements, architectural conflicts, missing business decisions, incompatible dependencies, or significant trade-offs, ask me for clarification before proceeding with the affected implementation.

Do not make important product or architectural decisions silently.

---

# 2. Project Overview

## 2.1 Project Name

Temporary project name:

Universal Design System SDK

npm package name, approved on 2026-12-09:

`@thanawutpanthong/design-system`

It is published to GitHub Packages with a proprietary license and meant to be public ([ADR 0016](docs/architecture/decisions/0016-github-packages-release.md)).

## 2.2 Project Objective

Build a centralized, platform-independent design system that can be distributed as a single versioned npm package.

Multiple applications must be able to install this package and automatically receive the same organizational design language.

Target platforms:

- React Web
- Next.js
- React Native iOS
- React Native Android
- Expo-based React Native applications

The system must use a Universal Design System JSON configuration as its canonical design input.

Each platform must have its own adapter that translates this universal configuration into platform-specific themes, styles, component configurations, variants, and interactive states.

The system must preserve the full capabilities of each target platform.

## 2.3 Core Philosophy

Define once.

Compile per platform.

Distribute everywhere.

The objective is to share design decisions across platforms, not to force all platforms to share identical component APIs or rendering implementations.

The Web platform must remain fully compatible with Material UI.

The Mobile platform must remain aligned with React Native's official component APIs, styling system, accessibility features, and platform conventions.

---

# 3. Non-Negotiable Requirements

## 3.1 Web Platform

Material UI (MUI) is a mandatory core technology for the organization's Web applications.

Do not replace MUI with Tamagui, React Native Web, NativeWind, Chakra UI, Ant Design, or another component framework.

Do not create a restrictive abstraction that prevents developers from accessing MUI's original capabilities.

Web developers must be able to:

- Import components directly from `@mui/material`.
- Use all available Material UI components.
- Use original MUI component props.
- Use `sx`.
- Use `styled`.
- Use `useTheme`.
- Use `slotProps` and slots.
- Use responsive styling.
- Use CSS selectors and pseudo-classes.
- Use custom components.
- Use theme augmentation.
- Use platform-specific Web functionality.
- Override styles when necessary.

The SDK must provide a generated MUI theme that integrates with MUI's official ThemeProvider and customization APIs.

Global design tokens must automatically influence compatible MUI components.

Component-specific recipes must be applied through explicitly supported mappings.

Do not claim that every MUI component has complete component-level design customization unless its mappings have actually been implemented and tested.

## 3.2 React Native Platform

React Native must not depend on MUI.

Do not attempt to execute MUI components inside React Native.

Do not convert MUI source code, HTML, DOM trees, or arbitrary CSS into React Native components.

React Native must use its own independent adapter.

The Native adapter must consume the same Universal Design System configuration as the MUI adapter.

Native components must follow official React Native APIs and conventions wherever practical.

Preserve native capabilities including:

- Native component props.
- Native event handlers.
- Native accessibility props.
- Native styling.
- Style arrays.
- Callback-based styles where supported.
- Native refs and imperative APIs where applicable.
- Platform-specific behavior.
- Native keyboard behavior.
- Native gestures.
- iOS-specific features.
- Android-specific features.

Native component APIs are not required to match MUI component APIs.

Do not introduce MUI-compatible props into Native components solely for the purpose of API consistency.

Native components may introduce additional design-system-related props where required, but these additions must not unnecessarily replace or restrict the underlying React Native API.

## 3.3 Cross-Platform Compatibility

Share as many design properties as reasonably possible between platforms.

When a design property cannot be supported on a target platform:

1. Determine whether a reliable platform-specific transformation exists.
2. Apply the transformation if it preserves the intended design sufficiently.
3. Apply an explicitly configured fallback if available.
4. Skip the property if it is optional and unsupported.
5. Generate a diagnostic explaining the decision.
6. Block compilation or release if the unsupported property is marked as required or causes an invalid component configuration.

Never silently discard unsupported properties.

Do not attempt to reproduce Web-only behavior on Mobile when it is incompatible with native platform conventions.

Visual consistency is important, but pixel-perfect equality across every operating system, browser, screen density, and device is not a realistic requirement.

---

# 4. Current Project Scope

## 4.1 In Scope

The current development scope begins with the Universal Design System JSON configuration and ends with a distributable npm package.

Implement:

- Universal Design System JSON specification.
- Complete JSON configuration template.
- Example production-style design system configuration.
- JSON Schema.
- TypeScript definitions.
- Schema validation.
- Semantic validation.
- Design token resolution.
- Token aliases and references.
- Theme and mode resolution.
- Component recipe engine.
- Component variants.
- Component slots.
- Interactive state resolution.
- Compound variants.
- Responsive design tokens.
- Platform-specific overrides.
- Capability detection and compatibility rules.
- Compiler diagnostics.
- MUI adapter.
- React Native adapter.
- Native theme provider.
- Themed React Native component library.
- Developer utilities.
- Web playground.
- React Native playground.
- Component documentation.
- Automated testing.
- npm package build.
- Package exports.
- Dependency isolation.
- Version management.
- Release automation.
- Consumer integration testing.

## 4.2 Out of Scope

Do not implement the following in this project phase:

- Figma plugins.
- Generating component recipes from Figma components. Reading them to check recipes is in scope ([ADR 0014](docs/architecture/decisions/0014-figma-component-check.md)).
- Automatic Figma synchronization.
- Database.
- Backend API.
- Configuration management server.
- Design System Management Portal.
- Visual Design System Editor.
- User authentication.
- Workspace management.
- Multi-tenant SaaS infrastructure.
- Billing or subscriptions.
- Runtime configuration fetching from a remote server.

The Universal Design System JSON file is the source of truth for the current project.

`packages/figma-tokens` reads Figma variables through the REST API and produces JSON that conforms to the specification implemented in this project. No other package may depend on Figma.

Do not introduce unused infrastructure for future features.

---

# 5. High-Level System Architecture

The architecture must follow this direction:

```text
Figma variables
          |
          | packages/figma-tokens
          v
Universal Design System JSON
          |
          v
Schema Validation
          |
          v
Semantic Validation
          |
          v
Universal Core Engine
          |
          v
Normalized Design System
          |
          +-------------------------+
          |                         |
          v                         v
    MUI Adapter              Native Adapter
          |                         |
          v                         v
    Generated MUI Theme      Generated Native Theme
    Component Overrides      Native Style Recipes
    MUI Configuration        Native State Rules
          |                         |
          v                         v
    Web SDK                  Native Component SDK
          |                         |
          +-------------------------+
                      |
                      v
              npm Package Build
                      |
                      v
          @thanawutpanthong/design-system
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
      React Web    RN iOS     RN Android
```

Both adapters must depend on the Universal Core.

Neither adapter may depend on the other.

No platform-specific implementation may leak into the universal schema or the universal core.

The Universal Core must be usable independently of React, MUI, React DOM, React Native, and Expo.

---

# 6. Mandatory Development Rules

## 6.1 Engineering Principles

Follow these principles throughout the project:

- Prefer simple and maintainable solutions.
- Avoid premature abstraction.
- Avoid unnecessary design patterns.
- Avoid overengineering.
- Follow separation of concerns.
- Maintain clear dependency boundaries.
- Prefer composition over inheritance where appropriate.
- Reuse existing utilities.
- Avoid duplicate implementation.
- Keep public APIs small and intentional.
- Use pure functions for deterministic transformations.
- Use immutable data where practical.
- Avoid uncontrolled global state.
- Avoid unnecessary runtime dependencies.
- Use strict TypeScript.
- Do not use `any` to bypass type errors.
- Do not use unsafe type assertions without justification.
- Do not suppress errors to make the build pass.
- Do not leave incomplete implementations disguised as working features.
- Do not add placeholder functionality to production exports.
- Do not hardcode visual design decisions that should originate from the design system.
- Validate all external configuration inputs.
- Write documentation alongside implementation.
- Prefer automated verification over assumptions.

## 6.2 Test-Driven Development

For every significant feature:

1. Define the expected behavior.
2. Write relevant failing tests first whenever practical.
3. Implement the smallest correct solution.
4. Run the tests.
5. Refactor if necessary.
6. Add regression tests for discovered bugs.
7. Verify the feature against its acceptance criteria.

Do not remove legitimate tests simply because the implementation fails.

Do not modify test expectations to conceal implementation defects.

## 6.3 Dependency Management

Before introducing any major dependency:

- Explain why it is necessary.
- Verify compatibility with the target platforms.
- Check its license.
- Evaluate maintenance status.
- Evaluate bundle-size impact.
- Determine whether an existing dependency already provides the required capability.
- Prefer official platform APIs when practical.

Ask me before introducing a major component framework or changing a core architectural dependency.

## 6.4 Communication Rules

Ask me when:

- A requirement has multiple materially different interpretations.
- A decision affects the Universal JSON contract.
- A decision introduces a breaking public API change.
- A platform limitation requires a product-level decision.
- A major dependency must be selected.
- The expected behavior of a component is unclear.
- A feature requires a significant architectural compromise.
- The requested functionality cannot be implemented reliably.
- The implementation would expand beyond the approved scope.

Do not repeatedly ask questions that have already been answered.

For minor, reversible implementation details, make reasonable engineering decisions and document them.

When asking a question, provide:

- The context.
- The available options.
- The advantages and disadvantages.
- Your recommended option.
- The consequences of the decision.

Continue working on unaffected tasks when possible.

---

# 7. Technology Stack

Preferred foundation:

| Area | Technology |
|---|---|
| Language | TypeScript |
| Monorepo | Nx |
| Package manager | pnpm |
| Web | React |
| Web integration | Next.js and Vite |
| Web component engine | Material UI |
| Mobile | React Native |
| Mobile development environment | Expo or React Native CLI |
| Configuration | JSON |
| Token specification | DTCG 2025.10 |
| Validation | JSON Schema and semantic validation |
| Unit testing | Vitest or compatible testing framework |
| React testing | React Testing Library |
| Native testing | React Native Testing Library |
| Web E2E | Playwright |
| Native E2E | Evaluate Maestro or Detox |
| Documentation | Markdown and optional Storybook |
| CI/CD | Platform-appropriate automated pipelines |
| Distribution | npm package registry |

Verify dependency compatibility against official documentation before choosing exact versions.

Do not blindly install the latest version of every dependency.

Record the supported version matrix for:

- Node.js.
- pnpm.
- Nx.
- TypeScript.
- React.
- React DOM.
- Material UI.
- Emotion.
- React Native.
- Expo.
- Metro.
- Next.js.

If an existing repository is provided, inspect its current stack and conventions before creating or replacing configuration.

---

# PHASE 0 — Requirement Clarification and Architecture Decisions

## Objective

Establish the implementation contract before significant coding begins.

## Tasks

Review the entire specification.

Identify:

- Ambiguous requirements.
- Missing technical decisions.
- Dependency constraints.
- Platform limitations.
- Package distribution requirements.
- Required component coverage.
- Unsupported design properties.
- Risks related to versioning.
- Risks related to visual consistency.
- Risks related to native behavior.
- Future compatibility requirements.

Inspect the existing repository if available.

Prepare:

```text
docs/
  architecture/
    overview.md
    dependency-boundaries.md
    platform-strategy.md
    decisions/
  requirements/
    functional-requirements.md
    non-functional-requirements.md
    component-coverage.md
  implementation-plan.md
```

Create Architecture Decision Records for consequential decisions.

## Decisions to Confirm When Necessary

- Final npm package name.
- Public or private npm registry.
- Required MUI version range.
- Required React Native and Expo version ranges.
- Existing organizational component standards.
- Required initial component coverage.
- Whether advanced Native components may use third-party dependencies.
- Required support for custom fonts.
- Required support for custom themes and brands.
- Required support for right-to-left layouts.
- Required accessibility standards.
- Release approval process.

Do not ask for confirmation of requirements that are already explicitly established in this prompt.

## Acceptance Criteria

- Architecture is documented.
- Scope is clearly defined.
- Dependency boundaries are documented.
- Major unresolved decisions are identified.
- The implementation plan is divided into phases.
- No significant implementation proceeds on unresolved assumptions that would require expensive rework.

---

# PHASE 1 — Monorepo and Project Foundation

## Objective

Create a maintainable monorepo foundation for developing and distributing the Universal Design System SDK.

## Recommended Repository Structure

```text
universal-design-system/
│
├── apps/
│   ├── playground-web/
│   ├── playground-next/
│   └── playground-native/
│
├── configs/
│   ├── design-system.json
│   ├── design-system.template.json
│   ├── design-system.schema.json
│   └── examples/
│
├── packages/
│   ├── schema/
│   ├── core/
│   ├── compiler/
│   ├── mui-adapter/
│   ├── native-adapter/
│   ├── native-components/
│   └── sdk/
│
├── scripts/
│   ├── validate-config.ts
│   ├── compile-design-system.ts
│   ├── verify-package.ts
│   └── release.ts
│
├── tests/
│   ├── fixtures/
│   ├── integration/
│   ├── consumer/
│   └── visual/
│
├── docs/
│   ├── architecture/
│   ├── specifications/
│   ├── adapters/
│   ├── components/
│   └── guides/
│
├── AGENTS.md
├── README.md
├── CHANGELOG.md
├── nx.json
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── eslint.config.js
```

This structure is a recommended responsibility boundary, not a requirement to create excessive empty packages.

Keep related functionality together until a separate package provides a meaningful benefit.

## Package Responsibilities

### `schema`

Responsible for:

- JSON Schema.
- Configuration types.
- Token types.
- Recipe types.
- Validation types.
- Schema versioning.
- Migration contracts.

### `core`

Responsible for:

- Token resolution.
- Theme resolution.
- Variant resolution.
- State resolution.
- Component recipe resolution.
- Style merging.
- Platform-independent utilities.

### `compiler`

Responsible for:

- Compilation pipeline.
- Adapter registration.
- Capability registry.
- Diagnostics.
- Artifact generation.
- Build orchestration.

### `mui-adapter`

Responsible for converting normalized design data into Material UI configuration.

### `native-adapter`

Responsible for converting normalized design data into React Native themes, styles, and state recipes.

### `native-components`

Responsible for themed React Native components and their native behavior.

### `sdk`

Responsible for the final public npm package and platform entry points.

## Dependency Boundary Rules

```text
schema
  ↑
core
  ↑
compiler
  ↑
platform adapters
  ↑
platform SDK entry points
```

Enforce appropriate dependency constraints with Nx.

Specifically:

- `schema` must not depend on a platform adapter.
- `core` must not import React or platform frameworks.
- `mui-adapter` must not import React Native.
- `native-adapter` must not import MUI.
- `native-components` must not import MUI or browser APIs.
- Shared SDK modules must not eagerly load both platform implementations.
- Circular package dependencies are prohibited.

## Required Scripts

Provide documented commands equivalent to:

```bash
pnpm validate:config
pnpm compile:design-system
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm dev:web
pnpm dev:native
pnpm package:verify
```

The exact command implementation may use Nx targets.

## Deliverables

- Working Nx workspace.
- Package boundaries.
- TypeScript configuration.
- ESLint configuration.
- Testing configuration.
- Development scripts.
- Initial CI configuration.
- AGENTS.md.
- Repository documentation.

## Acceptance Criteria

- A clean installation succeeds.
- TypeScript compilation succeeds.
- Linting succeeds.
- Unit test infrastructure works.
- Nx dependency constraints are enforced.
- Web and Native playgrounds can be developed independently.
- No platform dependency leaks into the Universal Core.

---

# PHASE 2 — Universal Design System JSON Specification

## Objective

Define the most important contract in the entire project: the Universal Design System JSON format.

This specification must be extensible enough for Figma integration without being dependent on Figma, MUI, or React Native.

## 2.1 Required Files

```text
configs/design-system.template.json
configs/design-system.schema.json
configs/design-system.json
docs/specifications/universal-design-system.md
docs/specifications/design-tokens.md
docs/specifications/component-recipes.md
docs/specifications/theme-modes.md
docs/specifications/platform-overrides.md
docs/specifications/state-resolution.md
docs/specifications/schema-versioning.md
```

## 2.2 Configuration Structure

The top-level configuration must contain clearly defined sections:

```json
{
  "$schema": "./design-system.schema.json",
  "schemaVersion": "1.0.0",
  "metadata": {},
  "tokens": {
    "primitive": {},
    "semantic": {},
    "component": {}
  },
  "themes": {},
  "components": {},
  "platformOverrides": {},
  "extensions": {}
}
```

Define which sections are required and which are optional.

The `tokens` section should follow the supported subset of the DTCG 2025.10 token format.

The complete Universal Design System document is a custom specification that extends token data with themes, component recipes, platform overrides, and compilation policies.

Do not claim complete DTCG compliance unless the relevant token implementation has been verified against the specification.

## 2.3 Primitive Tokens

Primitive tokens represent raw design values without application-specific meaning.

Support the following categories.

### Colors

- Brand colors.
- Neutral colors.
- Grayscale.
- Color scales.
- Red.
- Green.
- Blue.
- Yellow.
- Orange.
- Purple.
- Transparency.
- Alpha values.
- Supported color-space representations.

### Dimensions

- Spacing.
- Width.
- Height.
- Minimum dimensions.
- Maximum dimensions.
- Border width.
- Border radius.
- Icon sizes.
- Component heights.
- Touch target sizes.

### Typography

- Font family.
- Font weight.
- Font size.
- Line height.
- Letter spacing.
- Paragraph spacing.
- Typography composites.

### Elevation

- Shadow definitions.
- Multiple shadow layers.
- Elevation levels.
- Shadow colors.
- Shadow opacity.
- Shadow offsets.
- Blur and spread.

### Motion

- Animation duration.
- Transition duration.
- Delay.
- Easing.
- Supported timing curves.

### Layout

- Breakpoints.
- Container sizes.
- Layout gaps.
- Responsive spacing.
- Grid-related design values.
- Layer ordering.

### Other Categories

- Opacity.
- Border styles.
- Gradient definitions.
- Aspect ratio.
- Density.
- Iconography metadata where appropriate.

Use DTCG types when a relevant standard type exists.

Use documented custom conventions or namespaced extensions for design data that is not represented by the supported token specification.

Do not invent standard DTCG types.

## 2.4 Semantic Tokens

Semantic tokens describe the intended purpose of a design value.

Examples:

```text
color.background.default
color.background.surface
color.background.elevated
color.background.inverse

color.text.primary
color.text.secondary
color.text.muted
color.text.disabled
color.text.inverse

color.action.primary.default
color.action.primary.hover
color.action.primary.pressed
color.action.primary.focused
color.action.primary.disabled

color.border.default
color.border.strong
color.border.focus
color.border.error

color.feedback.success
color.feedback.warning
color.feedback.error
color.feedback.info

spacing.component.small
spacing.component.medium
spacing.component.large

radius.control
radius.surface
radius.overlay

typography.heading
typography.body
typography.label
typography.caption
```

Semantic tokens must be able to reference primitive tokens.

Semantic tokens must not unnecessarily duplicate raw values.

## 2.5 Component Tokens

Component tokens define design values for specific component purposes.

Examples:

```text
button.height.small
button.height.medium
button.height.large

button.padding.horizontal
button.padding.vertical
button.radius

button.primary.background.default
button.primary.background.hover
button.primary.background.pressed
button.primary.background.disabled

input.border.default
input.border.focused
input.border.error

dialog.background
dialog.radius
dialog.padding

switch.track.checked
switch.track.unchecked
switch.thumb.color
```

Component tokens may reference primitive tokens, semantic tokens, or other valid component tokens.

Circular references are prohibited.

## 2.6 Token Format

Support typed token definitions.

Example:

```json
{
  "blue": {
    "500": {
      "$type": "color",
      "$value": {
        "colorSpace": "srgb",
        "components": [0.145, 0.388, 0.922],
        "alpha": 1
      }
    }
  },
  "spacing": {
    "medium": {
      "$type": "dimension",
      "$value": {
        "value": 16,
        "unit": "px"
      }
    }
  }
}
```

Support token references such as:

```json
{
  "$type": "color",
  "$value": "{primitive.color.blue.500}"
}
```

Token reference paths must be relative to the `tokens` document root.

Document the supported alias syntax precisely.

Implement validation for:

- Missing references.
- Invalid reference syntax.
- References to token groups instead of tokens.
- Circular references.
- Invalid token types.
- Incompatible alias types.
- Invalid composite values.
- Invalid units.
- Invalid color values.
- Duplicate or conflicting token definitions.

If advanced DTCG referencing features are not implemented initially, identify them explicitly in the support matrix.

## 2.7 Themes and Modes

Support:

- Light mode.
- Dark mode.
- System preference.
- Custom themes.
- Brand-specific themes.
- Optional density modes.
- Future extension to additional theme dimensions.

Themes must override token values without duplicating the complete design system.

Example:

```json
{
  "themes": {
    "default": "light",
    "modes": {
      "light": {
        "overrides": {}
      },
      "dark": {
        "overrides": {
          "semantic.color.background.default": {
            "$value": {
              "colorSpace": "srgb",
              "components": [0.067, 0.094, 0.153],
              "alpha": 1
            }
          }
        }
      }
    }
  }
}
```

Theme overrides must be applied before resolving dependent aliases.

Reject theme overrides that reference nonexistent tokens or introduce incompatible types unless the schema explicitly permits creating new tokens.

System mode is a runtime selection strategy, not necessarily a separate token mode.

Document the theme inheritance and merge behavior.

## 2.8 Component Recipe Specification

A component recipe describes how design tokens are applied to a component.

Each component recipe must support:

- Component identifier.
- Description.
- Slots.
- Default design options.
- Base styles.
- Variants.
- Sizes.
- Semantic color roles.
- Interactive states.
- State combinations.
- Compound variants.
- Responsive rules.
- Platform-specific overrides.
- Required properties.
- Optional properties.
- Fallback rules.
- Deprecation metadata.

Example:

```json
{
  "components": {
    "button": {
      "description": "Primary interactive action",
      "slots": [
        "root",
        "label",
        "leadingIcon",
        "trailingIcon",
        "indicator"
      ],
      "defaults": {
        "appearance": "solid",
        "size": "medium",
        "intent": "primary"
      },
      "base": {
        "root": {
          "alignItems": "center",
          "justifyContent": "center",
          "borderRadius": "{semantic.radius.control}",
          "paddingInline": "{primitive.spacing.medium}"
        },
        "label": {
          "fontFamily": "{primitive.font.family}",
          "fontSize": "{primitive.font.size.medium}",
          "fontWeight": "{primitive.font.weight.semibold}"
        }
      },
      "variants": {
        "appearance": {
          "solid": {
            "root": {
              "backgroundColor": "{semantic.color.action.primary.default}"
            },
            "label": {
              "color": "{semantic.color.text.inverse}"
            }
          },
          "outline": {
            "root": {
              "backgroundColor": "transparent",
              "borderWidth": 1,
              "borderColor": "{semantic.color.action.primary.default}"
            }
          },
          "ghost": {
            "root": {
              "backgroundColor": "transparent"
            }
          }
        },
        "size": {
          "small": {
            "root": {
              "minHeight": 32
            }
          },
          "medium": {
            "root": {
              "minHeight": "{component.button.height.medium}"
            }
          },
          "large": {
            "root": {
              "minHeight": 48
            }
          }
        }
      },
      "states": {
        "hover": {},
        "pressed": {},
        "focused": {},
        "focusVisible": {},
        "disabled": {
          "root": {
            "opacity": 0.5
          }
        },
        "loading": {}
      },
      "compoundVariants": [
        {
          "when": {
            "variants": {
              "appearance": "solid",
              "intent": "primary"
            },
            "states": {
              "pressed": true,
              "disabled": false
            }
          },
          "styles": {
            "root": {
              "backgroundColor": "{semantic.color.action.primary.pressed}"
            }
          }
        }
      ],
      "platformOverrides": {
        "web": {},
        "native": {},
        "ios": {},
        "android": {}
      }
    }
  }
}
```

This is an illustrative schema seed, not a complete validated configuration.

The final template must define all referenced tokens, variant dimensions, supported properties, and required defaults.

Do not leave broken references in the actual template.

## 2.9 Component Slots

A component must support multiple independently styled parts.

Examples:

| Component | Universal slots |
|---|---|
| Button | Root, label, icons, loading indicator |
| TextInput | Container, input, label, outline, helper text, icons |
| Checkbox | Root, indicator, checkmark, label |
| Radio | Root, indicator, selected mark, label |
| Switch | Root, track, thumb, label |
| Select | Trigger, value, icon, menu, option |
| Card | Root, header, content, footer |
| Dialog | Backdrop, container, title, content, actions |
| Tabs | Root, tab list, tab, indicator, panel |
| Slider | Root, track, active track, thumb, value label |

Slot definitions are platform-independent design concepts.

Each adapter maps these concepts to actual platform-specific component slots.

A universal slot does not need to correspond to an actual independent element on every platform.

Unsupported slots must generate appropriate diagnostics.

## 2.10 Interactive States

Support a platform-independent state model including:

- Default.
- Hover.
- Pressed.
- Focused.
- Focus visible.
- Disabled.
- Loading.
- Selected.
- Checked.
- Unchecked.
- Indeterminate.
- Expanded.
- Collapsed.
- Open.
- Closed.
- Error.
- Invalid.
- Read-only.
- Required.
- Dragging.
- Visited, where applicable.

Do not assume that every component supports every state.

Define supported states per component.

Multiple states may coexist.

Examples:

- Focused and error.
- Selected and hovered.
- Checked and disabled.
- Loading and focused.
- Expanded and selected.

Do not model all states as one mutually exclusive string.

Implement a deterministic state representation and conflict resolution specification.

## 2.11 Platform Overrides

Support independent overrides for:

- Web.
- Native.
- iOS.
- Android.

Native overrides must be inherited by iOS and Android unless an operating-system-specific override replaces them.

Web overrides must not leak into Native.

Example:

```json
{
  "platformOverrides": {
    "web": {
      "root": {
        "cursor": "pointer"
      }
    },
    "native": {
      "root": {
        "minHeight": 44
      }
    },
    "android": {
      "root": {
        "minHeight": 48
      }
    }
  }
}
```

Define typed, validated extension points for platform-specific properties.

Do not allow arbitrary executable code inside JSON configuration.

## 2.12 Schema Versioning

Maintain separate versions for:

- Universal JSON schema.
- Design system configuration.
- SDK package.
- Compiler compatibility, where necessary.

Support schema migration contracts.

An unsupported schema version must produce a clear validation error.

Never silently reinterpret an incompatible configuration.

## Deliverables

- Comprehensive universal JSON template.
- Complete valid reference configuration.
- JSON Schema.
- TypeScript types.
- Validation implementation.
- Specification documentation.
- Valid and invalid test fixtures.
- Future extractor integration contract.

## Acceptance Criteria

- The complete reference configuration passes schema validation.
- All token references resolve.
- Invalid references are rejected.
- Circular references are rejected.
- Unknown or invalid required fields are rejected.
- Theme modes are validated.
- Component slots, variants, and states are validated.
- Compound conditions reference valid variant dimensions.
- Platform overrides are validated independently.
- The configuration contains no MUI or React Native dependency.
- The Figma converter can generate this JSON without knowing the internal adapter implementations.

---

# PHASE 3 — Universal Core Engine

## Objective

Implement a deterministic, framework-independent engine that converts the Universal Design System JSON into resolved design data.

## 3.1 Public Core Capabilities

Provide APIs equivalent to:

```ts
interface DesignSystemEngine {
  validate(config: unknown): ValidationResult;

  resolveToken(
    path: string,
    context?: ResolutionContext
  ): ResolvedToken;

  resolveTokens(
    context?: ResolutionContext
  ): ResolvedTokenDictionary;

  resolveTheme(
    mode: string
  ): ResolvedTheme;

  resolveComponent(
    component: string,
    options: ComponentResolutionOptions
  ): ResolvedComponent;

  getDiagnostics(): Diagnostic[];
}
```

The final API may use functional composition instead of a class if it results in a simpler implementation.

## 3.2 Token Resolver

Implement:

- Token path lookup.
- Alias resolution.
- Nested alias resolution.
- Composite token resolution.
- Type preservation.
- Theme-dependent resolution.
- Cycle detection.
- Missing-reference detection.
- Dependency tracking.
- Deterministic resolution.
- Safe memoization where justified.
- Clear diagnostic paths.

Example:

```text
component.button.background
  -> semantic.color.action.primary.default
  -> primitive.color.blue.500
  -> resolved color value
```

Do not mutate the original configuration.

## 3.3 Theme Resolver

Implement:

- Default theme selection.
- Explicit theme selection.
- Theme override merging.
- Token dependency recomputation.
- Theme-specific component resolution.
- Validation of available themes.
- Clear fallback behavior.

The Universal Core must not use browser or native system APIs to detect system color preferences.

System preference detection belongs in the platform integration layer.

## 3.4 Recipe Resolver

Implement:

- Base styles.
- Default variant options.
- Explicit variant selection.
- Size selection.
- Semantic intent selection.
- Slot resolution.
- State resolution.
- Compound variant matching.
- Platform overrides.
- Responsive rules.
- Fallback rules.

Recommended resolution order from lowest to highest precedence:

1. Resolve theme-adjusted token values.
2. Apply component base styles.
3. Apply default and explicit variant selections.
4. Apply non-state compound variant rules.
5. Apply active state rules.
6. Apply state-dependent compound variant rules.
7. Apply platform-specific overrides.
8. Apply operating-system-specific overrides.
9. Allow consumer overrides through the platform's normal styling mechanisms.

Specify exact ordering for variant dimensions and compound rules.

Do not depend on accidental JavaScript object property ordering for important conflict resolution.

Ensure the MUI compiler reproduces the intended precedence through appropriate selector specificity and ordering.

## 3.5 State Engine

Define a deterministic state model.

Example:

```ts
interface ComponentState {
  hovered?: boolean;
  pressed?: boolean;
  focused?: boolean;
  focusVisible?: boolean;
  disabled?: boolean;
  loading?: boolean;
  selected?: boolean;
  checked?: boolean;
  indeterminate?: boolean;
  expanded?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
}
```

Define interaction eligibility separately from style resolution.

For example:

- Disabled components must not perform prohibited activation.
- Disabled styles should not accidentally be replaced by hover styles.
- Read-only inputs must remain distinguishable from disabled inputs.
- Error styling may coexist with focus styling.
- Selected styling may coexist with disabled styling.
- Loading must not automatically remove important accessibility information.

Document state priorities per component where necessary.

Do not invent one global state priority rule that produces incorrect behavior for different component types.

## 3.6 Style Merge Engine

Implement deterministic merge rules for:

- Nested style objects.
- Scalar values.
- Token references.
- Composite values.
- Arrays.
- Responsive style rules.
- Explicit removal or reset behavior.

Define how `null`, undefined values, empty objects, and empty arrays are handled.

Prevent prototype pollution and unsafe object keys.

Reject invalid merge inputs.

## 3.7 Performance Requirements

The core must:

- Avoid resolving the entire design system on every component render.
- Avoid unnecessary deep cloning.
- Avoid repeated expensive token traversal.
- Produce deterministic results for identical inputs.
- Support caching where useful.
- Avoid browser-specific or native-specific runtime assumptions.

Prefer build-time computation for static configuration.

Retain runtime resolution only for genuinely dynamic concerns such as theme mode, interactive state, or responsive context.

## Acceptance Criteria

- Core tests run in a plain Node.js environment.
- No React or platform framework is required.
- Resolution is deterministic.
- Theme overrides propagate through aliases.
- State combinations resolve correctly.
- Consumer input does not mutate the source configuration.
- Circular references fail safely.
- Platform-specific values do not leak between targets.

---

# PHASE 4 — Compiler and Adapter Infrastructure

## Objective

Create a reusable compilation pipeline that allows different platform adapters to consume the same normalized design system.

## 4.1 Adapter Contract

Create an interface conceptually equivalent to:

```ts
interface DesignSystemAdapter<TArtifact> {
  readonly id: string;

  readonly capabilities: AdapterCapabilities;

  validate(
    designSystem: NormalizedDesignSystem
  ): Diagnostic[];

  compile(
    designSystem: NormalizedDesignSystem,
    context: CompilationContext
  ): CompilationResult<TArtifact>;
}
```

Keep the interface platform-independent.

Do not introduce MUI or React Native types into the universal adapter contract.

## 4.2 Compilation Pipeline

The compiler must perform:

```text
Read JSON
    ↓
Validate schema
    ↓
Validate semantic relationships
    ↓
Normalize configuration
    ↓
Resolve token references
    ↓
Resolve theme data
    ↓
Prepare component recipes
    ↓
Evaluate adapter capabilities
    ↓
Compile Web artifacts
    ↓
Compile Native artifacts
    ↓
Generate diagnostics
    ↓
Generate build artifacts
    ↓
Verify generated output
```

Preserve unresolved runtime state conditions when necessary.

Do not compile every possible state combination into an unnecessarily large static artifact.

## 4.3 Capability Registry

Create a registry that describes platform capabilities at property, component, slot, state, and feature levels.

Capability classifications:

- Supported directly.
- Supported through transformation.
- Supported conditionally.
- Supported through fallback.
- Unsupported optional.
- Unsupported required.

Capability decisions may depend on:

- Platform.
- Operating system.
- Component.
- Component slot.
- React Native version.
- MUI version.
- Device capability.
- Rendering architecture.

Do not use a single global Boolean to represent complex platform compatibility.

## 4.4 Diagnostics

Provide structured diagnostics containing:

```ts
interface Diagnostic {
  code: string;
  severity: 'info' | 'warning' | 'error';
  adapter?: string;
  platform?: string;
  component?: string;
  slot?: string;
  state?: string;
  property?: string;
  sourcePath?: string;
  message: string;
  resolution?: string;
}
```

Generate human-readable and machine-readable reports.

Example diagnostic categories:

```text
TOKEN_REFERENCE_NOT_FOUND
TOKEN_REFERENCE_CYCLE
INVALID_TOKEN_TYPE
UNSUPPORTED_PROPERTY
UNSUPPORTED_COMPONENT_SLOT
UNSUPPORTED_COMPONENT_STATE
APPROXIMATE_PLATFORM_TRANSFORMATION
FALLBACK_APPLIED
REQUIRED_PROPERTY_UNSUPPORTED
UNKNOWN_COMPONENT_RECIPE
```

Warnings must not disappear silently.

Errors must fail compilation.

Required visual or accessibility constraints must not be downgraded into ordinary warnings.

## 4.5 Generated Artifacts

Produce artifacts equivalent to:

```text
generated/
  metadata.json
  manifest.json
  universal/
    tokens.json
    themes.json
    recipes.json
  web/
    theme.ts
    component-overrides.ts
    augmentation.d.ts
  native/
    theme.ts
    tokens.ts
    recipes.ts
  reports/
    compilation-report.json
    compatibility-report.json
```

The exact structure may be optimized, but generated output must remain deterministic and inspectable.

Generated artifacts must not be manually edited.

Include their source configuration identity, schema version, compiler version, and configuration hash.

## Acceptance Criteria

- Both adapters consume the same normalized input.
- Invalid configurations fail before package generation.
- Optional unsupported properties generate warnings.
- Required unsupported properties fail compilation.
- Generated output is deterministic.
- Compiling one platform does not require loading the other platform's framework.
- Adapter additions do not require rewriting the Universal Core.

---

# PHASE 5 — Material UI Web Adapter

## Objective

Implement a production-quality adapter that converts the Universal Design System into a complete MUI theme while preserving MUI's original functionality.

## 5.1 MUI Integration Strategy

Use official MUI customization APIs appropriate to the supported version.

Use mechanisms such as:

- `createTheme`.
- `ThemeProvider`.
- `palette`.
- `typography`.
- `spacing`.
- `shape`.
- `breakpoints`.
- `shadows`.
- `transitions`.
- `zIndex`.
- Color schemes.
- CSS variables where appropriate.
- `components`.
- `defaultProps`.
- `styleOverrides`.
- Component variants.
- TypeScript theme augmentation.

Do not fork Material UI.

Do not modify Material UI source code.

Do not wrap every MUI component unnecessarily.

## 5.2 Global Token Mapping

Implement mappings for:

### Palette

- Primary.
- Secondary.
- Error.
- Warning.
- Info.
- Success.
- Background.
- Text.
- Divider.
- Action states.
- Contrast colors.
- Additional semantic colors.

### Typography

- Font family.
- Font size.
- Font weights.
- Heading levels.
- Body variants.
- Subtitle variants.
- Button typography.
- Caption.
- Overline.
- Custom typography variants.

### Spacing

Support the organizational spacing scale.

Handle MUI spacing transformations correctly.

Do not multiply already-resolved absolute spacing values by the spacing factor accidentally.

### Shape

- Global border radius.
- Additional radius tokens.
- Component-specific radius.

### Shadows

Map supported elevation tokens into MUI's shadow structure.

Validate required shadow array behavior according to the supported MUI version.

### Breakpoints

Generate valid breakpoint configuration.

Support custom breakpoints when appropriate.

Provide TypeScript augmentation for custom breakpoint names.

### Motion

- Duration.
- Easing.
- Transitions.
- Reduced-motion behavior where applicable.

### Layering

- App bar.
- Drawer.
- Modal.
- Snackbar.
- Tooltip.
- Other relevant layer tokens.

## 5.3 Component Registry

Build a registry of MUI components and their theme customization capabilities.

For each component, document:

- MUI theme key.
- Supported universal recipes.
- Supported variants.
- Supported slots.
- Supported states.
- State selector mappings.
- Relevant component props.
- Supported global tokens.
- Unsupported design properties.
- Compatibility notes.

Examples:

```text
button      -> MuiButton
input       -> MuiTextField / MuiInputBase / MuiOutlinedInput
checkbox    -> MuiCheckbox
radio       -> MuiRadio
switch      -> MuiSwitch
card        -> MuiCard
dialog      -> MuiDialog
tabs        -> MuiTabs / MuiTab
```

Some universal components will map to multiple MUI components.

Handle these relationships explicitly.

Do not assume that `TextField` can be fully customized through a single root slot.

## 5.4 Component Coverage

The Web platform must allow developers to use every component provided by the supported `@mui/material` version.

Build and maintain an exhaustive component inventory against that version.

Prioritize component-specific mappings for:

| Category | Components |
|---|---|
| Layout | Box, Stack, Container, Grid |
| Actions | Button, ButtonGroup, IconButton, FAB |
| Inputs | TextField, Input, Select, Autocomplete |
| Selection | Checkbox, Radio, Switch, Slider, Rating |
| Display | Typography, Avatar, Badge, Chip, Divider |
| Surfaces | Paper, Card, Accordion, AppBar |
| Feedback | Alert, Progress, Skeleton, Snackbar |
| Overlay | Dialog, Modal, Popover, Tooltip |
| Navigation | Tabs, Menu, Drawer, Breadcrumbs, Pagination, Stepper |
| Data display | List, Table and related components |

Component availability and exact names must be verified against the supported MUI version.

Maintain explicit coverage levels:

- Available through original MUI API.
- Global theme applied.
- Component recipe partially mapped.
- Component recipe fully mapped and tested.

MUI X, commercial components, Data Grid, Date Pickers, and other separately distributed packages must not be assumed to be part of `@mui/material`.

Ask me before adding optional or commercial MUI packages.

## 5.5 State Mapping

Map state rules using appropriate MUI mechanisms.

Examples:

```text
hover        -> :hover
pressed      -> :active
focusVisible -> component-specific focus-visible behavior
disabled     -> documented MUI disabled state
selected     -> documented MUI selected state
checked      -> documented MUI checked state
error        -> documented MUI error state
```

The exact selectors and slots depend on the component.

Do not use identical selectors for every component without verification.

Do not rely on undocumented generated class names.

Do not use excessive `!important` overrides.

Maintain MUI's native style precedence where possible.

## 5.6 Web Provider

Expose a provider and utilities equivalent to:

```tsx
import {
  DesignSystemProvider,
  useDesignTokens
} from '@thanawutpanthong/design-system/web';

import {
  Button,
  Box,
  TextField
} from '@mui/material';

export function App() {
  return (
    <DesignSystemProvider mode="light">
      <Box sx={{ p: 4 }}>
        <TextField label="Email" />
        <Button variant="contained">
          Submit
        </Button>
      </Box>
    </DesignSystemProvider>
  );
}
```

Provide:

- Generated MUI theme.
- Theme provider.
- Theme mode management.
- Design token access.
- Custom theme access.
- Optional explicit theme customization.
- TypeScript augmentation.
- Documented SSR integration.

Support controlled and uncontrolled theme mode when appropriate.

Ensure system mode follows the supported platform preference mechanism.

Use a compatible persistence strategy if theme persistence is enabled.

## 5.7 Next.js Compatibility

Verify:

- Server-side rendering.
- Client hydration.
- Appropriate client component boundaries.
- MUI styling engine integration.
- CSS injection order.
- Theme mode initialization.
- Prevention of avoidable hydration mismatches.
- Prevention of avoidable theme flashing.
- Direct imports from `@mui/material`.
- Compatibility with the supported Next.js architecture.

Do not force browser-only APIs into server-executed modules.

## Acceptance Criteria

- Existing MUI components work without mandatory wrappers.
- All original MUI props remain available.
- `sx`, `styled`, and `useTheme` work.
- Global design tokens are correctly applied.
- Supported component recipes are correctly applied.
- Light and dark modes work.
- Custom theme types compile.
- Native dependencies are absent from the Web runtime import graph.
- React and Next.js consumer examples build successfully.
- Component-specific customization coverage is documented accurately.

---

# PHASE 6 — React Native Adapter

## Objective

Compile the Universal Design System into React Native-compatible themes, styles, and component state recipes without depending on MUI.

## 6.1 Native Design Philosophy

Use the React Native public API and specification as the source of truth for platform implementation.

The Native adapter must not know about:

- MUI components.
- MUI theme keys.
- MUI variants.
- MUI state classes.
- MUI component props.
- MUI slots.
- React DOM.
- Browser APIs.

It may share universal token definitions and universal design concepts with the Web platform.

## 6.2 Native Token Transformation

Support transformations for:

- Colors.
- Opacity.
- Dimensions.
- Spacing.
- Border widths.
- Border radii.
- Typography.
- Font weights.
- Line heights.
- Letter spacing.
- Alignment.
- Flexbox.
- Layout gaps.
- Shadows.
- Elevation.
- Layer ordering.
- Motion.
- Responsive values.

Use React Native-compatible output types:

```ts
ViewStyle
TextStyle
ImageStyle
ColorValue
StyleProp<T>
```

Do not mix incompatible style categories.

A text-only property must not be applied blindly to a native View.

## 6.3 Property Transformation Rules

Examples:

| Universal property | Native strategy |
|---|---|
| Padding inline | Horizontal or logical start/end padding |
| Padding block | Vertical padding |
| Margin inline | Horizontal or logical start/end margin |
| Font weight | Supported React Native font-weight representation |
| Border radius | Native border radius |
| Flex layout | Native Flexbox |
| Shadow | Supported platform shadow mechanism |
| Gradient | Explicit supported dependency or fallback |
| Responsive dimensions | Window or container context |
| Motion | Native animation implementation |

Define a documented unit conversion policy.

Do not assume physical pixels are equivalent across all device densities.

React Native logical dimensions should be used appropriately.

Handle root-relative dimensions only when a clear conversion policy exists.

Do not silently approximate complex CSS units or expressions.

## 6.4 Unsupported Features

Examples of features that may be unsupported or conditional:

- Arbitrary CSS selectors.
- Pseudo-elements.
- CSS Grid.
- Browser cursor behavior.
- Browser-only media queries.
- Arbitrary CSS animations.
- Complex filter effects.
- Unsupported gradient types.
- Web-only layout mechanisms.

Skip optional features only when appropriate and generate a diagnostic.

Do not force a Web-only visual effect onto a Native component when it conflicts with native capabilities.

## 6.5 Operating System Overrides

Support:

- Shared Native defaults.
- iOS-specific styles.
- Android-specific styles.
- Conditional capabilities based on supported versions and architectures.

Account for differences in:

- Shadow rendering.
- Elevation.
- Text rendering.
- Font metrics.
- Text input behavior.
- Keyboard behavior.
- Native controls.
- Touch feedback.
- System appearance.

Use documented React Native APIs for the supported version.

## 6.6 Native Theme Provider

Provide APIs equivalent to:

```tsx
import {
  DesignSystemProvider,
  useDesignTheme,
  useDesignTokens
} from '@thanawutpanthong/design-system/native';
```

The Native provider must support:

- Light mode.
- Dark mode.
- System mode.
- Explicit theme selection.
- Theme context.
- Token access.
- Resolved component recipes.
- Efficient theme updates.
- Platform-aware theme values.

Do not depend on browser storage or browser color preference APIs.

Do not introduce unnecessary global state libraries.

## 6.7 Native Responsive Engine

Support responsive design values where applicable.

Use native window or container measurements according to the documented responsive strategy.

Handle:

- Screen size.
- Orientation changes.
- Font scaling.
- Responsive spacing.
- Responsive typography.
- Responsive layout values.

Do not assume Web breakpoints have exactly the same meaning on Mobile.

Allow platform-specific breakpoint overrides.

Respect operating-system accessibility font scaling unless explicitly and justifiably configured otherwise.

## 6.8 Native Runtime State Resolution

Support state-aware style resolution based on actual native capabilities.

Examples:

- Pressable pressed state.
- TextInput focus and blur.
- Disabled properties.
- Checked values.
- Selected values.
- Component loading state.
- Native hover support where available.
- Platform-specific focus behavior.

Do not create artificial hover behavior on touchscreen-only devices.

Use native interaction events and preserve consumer handlers.

## Acceptance Criteria

- Native adapter compiles the shared universal configuration.
- Generated styles are valid React Native styles.
- Unsupported properties generate diagnostics.
- iOS and Android overrides resolve correctly.
- Theme modes work.
- Responsive values resolve predictably.
- Native state resolution works.
- MUI, Emotion, React DOM, and browser-only dependencies are absent from the Native runtime import graph.

---

# PHASE 7 — React Native Component Library

## Objective

Build a comprehensive themed component library based on React Native conventions.

The Native component library must use generated design data and platform-native behavior.

## 7.1 Component Architecture

Each component should contain only the files required by its complexity.

Example:

```text
native-components/
  src/
    components/
      Button/
        Button.tsx
        Button.types.ts
        Button.test.tsx
        Button.recipe.ts
        index.ts
      TextInput/
      View/
      Text/
      Pressable/
    hooks/
    providers/
    utils/
    index.ts
```

Avoid unnecessary files and abstractions for simple components.

Extract shared behavior when multiple components genuinely require it.

## 7.2 Component Factory and Shared Utilities

Evaluate a reusable themed component factory or shared hooks.

Conceptual API:

```ts
const ThemedPressable = createThemedComponent({
  component: RNPressable,
  recipe: 'pressable'
});
```

The factory or shared utilities may handle:

- Theme access.
- Token resolution.
- Recipe resolution.
- Variant selection.
- Slot styles.
- State-aware styles.
- Consumer style merging.
- Platform overrides.
- Default design props.
- Diagnostics in development.

Do not force complex components into a generic factory when it reduces readability or functionality.

## 7.3 Native API Compatibility

Preserve original Native props whenever practical.

For example:

```ts
interface ThemedTextInputProps
  extends TextInputProps {
  appearance?: InputAppearance;
  intent?: InputIntent;
}
```

Do not replace:

- `onChangeText`.
- `onFocus`.
- `onBlur`.
- `value`.
- `defaultValue`.
- `keyboardType`.
- `secureTextEntry`.
- `editable`.
- `multiline`.
- `style`.
- Accessibility props.
- Ref behavior.

For composed components, document which props are forwarded to each native element.

Handle callback chaining correctly when internal state tracking and consumer callbacks are both required.

## 7.4 Component Coverage Strategy

Build a component inventory against the supported React Native version.

Classify components as:

- Themed native primitive.
- Composed design-system component.
- Platform-specific component.
- Native utility that does not require theming.
- Unsupported component.
- Component requiring an optional dependency.

Implement coverage in the following tiers.

### Tier 1 — Foundation Components

- View.
- Text.
- Pressable.
- Image.
- ScrollView.
- Stack.
- Horizontal Stack.
- Vertical Stack.
- Spacer.
- Divider.

### Tier 2 — Interactive Components

- Button.
- IconButton.
- TextInput.
- Switch.
- Checkbox.
- Radio.
- SearchInput.
- Touchable-related components where appropriate.

### Tier 3 — Display and Feedback

- Card.
- Avatar.
- Badge.
- Chip.
- ActivityIndicator.
- ProgressBar.
- Skeleton.
- Alert or inline notification.
- EmptyState.

### Tier 4 — Overlay and Navigation

- Modal.
- Dialog.
- BottomSheet.
- Tooltip.
- Tabs.
- SegmentedControl.
- Snackbar or Toast.

### Tier 5 — Advanced Components

- Select.
- Slider.
- Autocomplete.
- DatePicker.
- TimePicker.
- Advanced list components.
- Additional organizational components.

Not every listed component is part of React Native Core.

Where a component does not exist in the supported core API, evaluate native primitives and approved external libraries.

Ask me before introducing major third-party component dependencies.

Do not create inaccurate or unsafe approximations of complex native controls.

## 7.5 Component Styling Contract

Each component must support relevant combinations of:

- Base styles.
- Token-driven styles.
- Theme-dependent styles.
- Size variants.
- Appearance variants.
- Semantic intent.
- Interactive states.
- Component slots.
- Platform overrides.
- Consumer style overrides.

A component may support fewer options when its native semantics require it.

Do not force every component to implement irrelevant states or variants.

## 7.6 Style Precedence

Themed Native components should generally allow consumer styles to override design-system defaults.

Support style arrays and callback styles when the underlying component supports them.

Do not evaluate callback styles with an incorrect state shape.

Do not allow consumer style overrides to inadvertently enable disabled functionality or remove required accessibility semantics.

## 7.7 Example Native Usage

```tsx
import {
  DesignSystemProvider,
  View,
  Text,
  TextInput,
  Button
} from '@thanawutpanthong/design-system/native';

export function LoginScreen() {
  return (
    <DesignSystemProvider mode="system">
      <View style={{ padding: 16 }}>
        <Text>Welcome back</Text>

        <TextInput
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          placeholder="Password"
          secureTextEntry
        />

        <Button
          appearance="solid"
          onPress={handleSubmit}
        >
          Sign in
        </Button>
      </View>
    </DesignSystemProvider>
  );
}
```

This Native API does not need to match the MUI Web API.

The same organizational design language must be expressed through the Native platform's own implementation.

## 7.8 Accessibility Requirements

Implement applicable accessibility features:

- Accessibility labels.
- Accessibility roles.
- Accessibility states.
- Disabled semantics.
- Loading semantics.
- Selected and checked semantics.
- Focus behavior.
- Keyboard accessibility where applicable.
- Screen reader compatibility.
- Reduced motion where applicable.
- Dynamic text scaling.
- Appropriate touch target dimensions.

Do not remove accessibility features provided by underlying Native components.

Test actual behavior where supported.

## 7.9 Component Definition of Done

A component is complete only when:

- Native behavior works.
- Public props are typed.
- Required Native props are forwarded correctly.
- Design tokens are applied.
- Supported states work.
- Supported variants work.
- Theme modes work.
- Style precedence works.
- Accessibility requirements are addressed.
- Unit tests pass.
- Documentation exists.
- Playground examples exist.
- Platform limitations are documented.

## Acceptance Criteria

- Themed Native components render correctly.
- Native component APIs remain familiar.
- Components consume shared design data.
- Components do not contain unnecessary hardcoded design values.
- Consumer callbacks are preserved.
- Native refs work where supported.
- Supported state combinations are tested.
- No MUI runtime dependency exists.
- Component coverage is accurately documented.

---

# PHASE 8 — Playgrounds, Testing, Documentation, and Visual Consistency

## Objective

Prove that the SDK works across real consumer applications and that changes to the universal configuration produce consistent platform output.

## 8.1 Web Playground

Create a React playground demonstrating:

- Global color palette.
- Semantic color tokens.
- Typography.
- Spacing.
- Radius.
- Elevation.
- Light and dark themes.
- Responsive design.
- MUI components.
- Component variants.
- Component slots.
- Interactive states.
- Original MUI API capabilities.
- Consumer style overrides.

Use real MUI components.

Do not create mock components that merely resemble MUI.

## 8.2 Next.js Playground

Create a separate integration example that validates:

- Next.js application integration.
- SDK imports.
- SSR and hydration.
- Theme initialization.
- Direct MUI imports.
- Production builds.

## 8.3 Native Playground

Create a React Native playground demonstrating:

- Native component inventory.
- Native component props.
- Shared design tokens.
- Theme modes.
- Variants.
- Component states.
- Native callbacks.
- Native style overrides.
- Responsive behavior.
- Font scaling.
- Accessibility.
- iOS-specific styling.
- Android-specific styling.

The playground must use actual SDK Native components.

## 8.4 Shared Visual Fixtures

Create shared design scenarios for cross-platform comparison.

Examples:

- Primary Button.
- Disabled Button.
- Pressed Button.
- Outlined Button.
- Focused TextInput.
- Invalid TextInput.
- Checked Checkbox.
- Selected Switch.
- Card.
- Dialog.
- Typography examples.

The same semantic design scenario may use different component APIs on Web and Native.

Use common fixture identifiers and expected token values.

## 8.5 Visual Regression Testing

Implement automated visual regression testing where practical.

Web:

- Browser screenshots.
- Multiple viewports.
- Light and dark modes.
- Relevant interactive states.

Native:

- Emulator or simulator screenshots where available.
- iOS and Android coverage.
- Supported Native state scenarios.

Do not assume a browser-based rendering test proves React Native behavior.

Do not require exact pixel equality across different rendering engines.

Define visual consistency checks for:

- Color.
- Spacing.
- Border radius.
- Typography.
- Component dimensions.
- State appearance.
- Visual hierarchy.
- Expected platform differences.

Establish appropriate tolerances and platform-specific baselines.

## 8.6 Testing Strategy

### Schema Tests

- Valid configuration.
- Invalid configuration.
- Missing required fields.
- Unknown fields.
- Invalid types.
- Missing token references.
- Circular references.
- Invalid schema versions.
- Invalid theme overrides.

### Core Tests

- Token resolution.
- Nested aliases.
- Composite values.
- Theme overrides.
- Variant resolution.
- Compound variant matching.
- State combinations.
- Style precedence.
- Platform overrides.
- Deterministic output.
- Immutability.

### Compiler Tests

- Adapter registration.
- Capability detection.
- Unsupported properties.
- Fallback behavior.
- Required property failures.
- Diagnostics.
- Artifact generation.
- Deterministic output.

### MUI Adapter Tests

- Global theme mapping.
- Palette mapping.
- Typography mapping.
- Spacing behavior.
- Component overrides.
- Component variants.
- State selectors.
- Theme mode changes.
- Consumer overrides.
- SSR compatibility.

### Native Adapter Tests

- Style transformation.
- Style type correctness.
- Token mapping.
- Operating-system overrides.
- Unsupported property handling.
- Theme resolution.
- Responsive values.
- Native state resolution.

### Native Component Tests

- Rendering.
- Prop forwarding.
- Event forwarding.
- Controlled values.
- Uncontrolled values.
- Disabled behavior.
- Loading behavior.
- State transitions.
- Accessibility.
- Consumer styles.
- Ref behavior where applicable.

### Consumer Tests

- Install the packed npm artifact into an independent React project.
- Install it into an independent Next.js project.
- Install it into an independent React Native project.
- Verify imports.
- Verify TypeScript declarations.
- Verify production builds.
- Verify platform dependency isolation.
- Verify design-system updates between package versions.

Do not rely exclusively on workspace symlinks because they may conceal packaging defects.

## 8.7 Test Quality

Target high coverage for critical logic.

As an initial target, aim for at least 90% line and branch coverage for schema validation, token resolution, recipe resolution, and compiler diagnostics.

Measure actual coverage.

Do not create meaningless tests solely to increase coverage percentages.

Report untested behavior and explain why it remains untested.

If a real iOS or Android environment is unavailable, record the limitation explicitly.

Do not claim successful device testing when only mocked tests have been executed.

## 8.8 Documentation

Create documentation covering:

```text
README.md
docs/
  getting-started.md
  installation.md
  configuration-reference.md
  design-tokens.md
  component-recipes.md
  themes.md
  platform-overrides.md
  web-integration.md
  nextjs-integration.md
  native-integration.md
  custom-components.md
  supported-properties.md
  component-coverage.md
  compiler-diagnostics.md
  troubleshooting.md
  migration-guide.md
  releasing.md
```

For each public API, document:

- Purpose.
- Signature.
- Parameters.
- Return value.
- Examples.
- Platform availability.
- Limitations.
- Compatibility requirements.

## Acceptance Criteria

- Web playground works.
- Next.js integration builds.
- Native playground works in the available supported test environments.
- Shared visual fixtures are implemented.
- Automated tests pass.
- Visual regression testing is configured.
- Documentation is complete for supported functionality.
- Limitations and missing coverage are clearly reported.

---

# PHASE 9 — npm Packaging, Versioning, and Release Pipeline

## Objective

Produce a single distributable npm package that can be installed into multiple independent applications.

## 9.1 Package Distribution

Package name:

```text
@thanawutpanthong/design-system
```

Public package entry points:

```text
@thanawutpanthong/design-system/web
@thanawutpanthong/design-system/native
@thanawutpanthong/design-system/tokens
@thanawutpanthong/design-system/schema
```

Avoid exposing unnecessary internal implementation details.

Prefer explicit platform subpath exports rather than relying exclusively on automatic platform detection.

## 9.2 Public Package Structure

Expected distribution structure:

```text
@thanawutpanthong/design-system/
  package.json
  README.md
  CHANGELOG.md
  LICENSE
  dist/
    web/
      index.js
      index.d.ts
    native/
      index.js
      index.d.ts
    tokens/
      index.js
      index.d.ts
    schema/
      index.js
      index.d.ts
    generated/
      metadata.json
      manifest.json
    config/
      design-system.json
      design-system.schema.json
      design-system.template.json
```

The final structure may differ according to the verified package build strategy.

## 9.3 Package Exports

Provide explicit exports conceptually equivalent to:

```json
{
  "name": "@thanawutpanthong/design-system",
  "version": "1.0.0",
  "exports": {
    "./web": {
      "types": "./dist/web/index.d.ts",
      "default": "./dist/web/index.js"
    },
    "./native": {
      "types": "./dist/native/index.d.ts",
      "default": "./dist/native/index.js"
    },
    "./tokens": {
      "types": "./dist/tokens/index.d.ts",
      "default": "./dist/tokens/index.js"
    },
    "./schema": {
      "types": "./dist/schema/index.d.ts",
      "default": "./dist/schema/index.js"
    }
  }
}
```

Determine the final module format, conditional exports, declaration strategy, and file extensions after verifying compatibility with supported bundlers.

Do not treat the illustrative package.json as complete.

## 9.4 Dependency Strategy

Use appropriate peer dependencies for shared platform frameworks.

Evaluate optional peer dependencies for platform-specific packages.

Requirements:

- React must not be bundled as a duplicate runtime.
- React DOM must not enter the Native bundle.
- MUI must not enter the Native bundle.
- Emotion must not enter the Native bundle.
- React Native must not enter the Web runtime bundle unnecessarily.
- Native-only dependencies must not be mandatory for Web-only consumers.
- Web-only dependencies must not be mandatory for Native-only consumers.
- Platform-specific type declarations must not require unrelated frameworks.
- Build tools must remain development dependencies when appropriate.

Verify the behavior using actual npm or pnpm installations.

Do not assume optional peer dependency declarations alone guarantee dependency isolation.

## 9.5 Tree-Shaking and Bundle Optimization

Implement:

- Independent platform entry points.
- Static exports where practical.
- Dead-code elimination compatibility.
- Appropriate external dependency declarations.
- Accurate side-effect configuration.
- Source maps according to the selected distribution policy.
- Bundle inspection.
- No accidental inclusion of development tools.
- No accidental inclusion of test fixtures or playground source.

Do not set `sideEffects: false` blindly.

Verify that required initialization, styling, and augmentation mechanisms remain functional.

## 9.6 Configuration Distribution

The published package must contain the design configuration and generated artifacts required by consumers.

Consumers must not need to contact:

- Figma.
- A database.
- An API server.
- A remote design configuration service.

The design system version must be bundled at package build time.

Static design changes must not require runtime compilation in every consuming application.

Allow dynamic theme selection and state resolution through precompiled data and lightweight runtime utilities.

## 9.7 Consumer Installation

Web:

```bash
npm install @thanawutpanthong/design-system
```

```tsx
import {
  DesignSystemProvider
} from '@thanawutpanthong/design-system/web';

import {
  Button
} from '@mui/material';
```

Native:

```bash
npm install @thanawutpanthong/design-system
```

```tsx
import {
  DesignSystemProvider,
  Button
} from '@thanawutpanthong/design-system/native';
```

Document additional platform peer dependencies when required.

## 9.8 Versioning

Use Semantic Versioning.

Example:

```text
1.0.0 — Initial release
1.0.1 — Compatible defect correction
1.1.0 — Backward-compatible feature addition
2.0.0 — Breaking change
```

Design changes may also introduce breaking visual or layout changes.

Versioning decisions must consider:

- Public TypeScript APIs.
- JSON schema compatibility.
- Token naming.
- Token removal.
- Recipe changes.
- Variant changes.
- Component behavior.
- Visual layout changes.
- Supported dependency versions.

Maintain a changelog and migration guide.

Do not overwrite previously published package versions.

## 9.9 Release Pipeline

Implement a reproducible release pipeline:

```text
Update design-system.json
          ↓
Validate JSON
          ↓
Resolve design tokens
          ↓
Compile MUI artifacts
          ↓
Compile Native artifacts
          ↓
Generate compatibility report
          ↓
Run lint and type checks
          ↓
Run unit tests
          ↓
Run integration tests
          ↓
Run visual regression checks
          ↓
Build public npm package
          ↓
Create npm tarball
          ↓
Test independent consumer installations
          ↓
Generate release notes
          ↓
Publish approved package version
```

Do not publish to a public or private npm registry without explicit authorization.

Do not commit registry credentials.

Use secure CI secrets and appropriate registry authentication.

## 9.10 Multi-Project Update Scenario

The system must demonstrate the following scenario.

Initial configuration:

```text
Primary color: Blue
Button radius: 8
Button height: 44
Package version: 1.0.0
```

Updated configuration:

```text
Primary color: Purple
Button radius: 12
Button height: 48
Package version: 1.1.0
```

After generating and installing the new package version:

```bash
npm install @thanawutpanthong/design-system@1.1.0
```

All compatible consuming projects must receive the new design values without modifying their application component source code.

Consumers must rebuild and redeploy their applications.

Mobile applications may require a new application release or an approved OTA update, depending on the changes and deployment environment.

Do not claim that an npm package version update automatically changes applications that have already been deployed.

## 9.11 Rollback

Document how consumers can return to a previous version:

```bash
npm install @thanawutpanthong/design-system@1.0.0
```

Previous package versions must retain their original bundled configuration.

Rollback must not depend on accessing a mutable remote configuration.

## Acceptance Criteria

- npm package builds successfully.
- npm tarball is valid.
- Public exports resolve.
- Type declarations resolve.
- Independent React installation works.
- Independent Next.js installation works.
- Independent React Native installation works.
- Native bundles do not contain MUI or DOM-specific runtime code.
- Web bundles do not unnecessarily contain Native runtime code.
- No remote configuration service is required.
- Design changes propagate through package version updates.
- Release and rollback procedures are documented.

---

# 8. Global Security Requirements

Treat Universal Design System JSON as untrusted input.

Implement appropriate protections against:

- Prototype pollution.
- Unsafe object keys.
- Arbitrary code execution.
- Unsafe dynamic expressions.
- Invalid CSS value generation.
- CSS injection through configuration.
- Unsafe generated source code.
- Untrusted external URLs.
- Path traversal during artifact generation.
- Unbounded recursive references.
- Excessively large or deeply nested configuration.
- Malformed composite values.

Do not use `eval`, `new Function`, or dynamic executable strings for token or recipe resolution.

Use structured, validated configuration instead.

If platform-specific extensions require advanced CSS or styling values, define explicit validation and capability policies.

The SDK must not include:

- Figma access tokens.
- npm registry credentials.
- Internal development secrets.
- Unnecessary application telemetry.
- Undocumented network requests.

---

# 9. Global Performance Requirements

Prioritize build-time compilation.

The SDK must:

- Avoid fetching static configuration at application startup.
- Avoid parsing the entire design system on every render.
- Avoid recreating theme objects unnecessarily.
- Avoid recomputing all token references for each component.
- Avoid loading both platform frameworks into a consumer application.
- Avoid unnecessary provider nesting.
- Avoid excessive generated code.
- Avoid combinatorial expansion of every possible variant and state combination.

Use stable references, memoization, and precompiled artifacts where justified.

Benchmark:

- Token resolution.
- Design system compilation.
- Theme initialization.
- Recipe resolution.
- Representative component rendering.
- Generated artifact size.
- Web bundle size.
- Native bundle size.

Establish performance baselines before introducing arbitrary optimization targets.

Do not prematurely optimize at the expense of correctness or maintainability.

---

# 10. Error Handling Requirements

All errors must be actionable.

A validation error should identify:

- The configuration path.
- The invalid value or reference.
- The expected format.
- The relevant component or token.
- The platform when applicable.
- A suggested correction when possible.

Examples:

```text
Invalid token reference:

Path:
components.button.base.root.backgroundColor

Reference:
{semantic.color.action.primary}

Reason:
Referenced token does not exist.
```

```text
Unsupported native property:

Component:
card

Slot:
root

Property:
gridTemplateColumns

Platform:
React Native Android

Resolution:
Skipped optional Web-only layout property.
```

Do not swallow errors.

Do not silently substitute arbitrary colors or styles when a required token is missing.

---

# 11. Mandatory Architecture Invariants

The following rules must remain true throughout the project:

1. Universal JSON is the canonical design source.
2. Universal Core is platform-independent.
3. MUI is mandatory for Web.
4. MUI's original APIs remain available.
5. React Native must never depend on MUI.
6. Native components follow Native APIs.
7. Web and Native component APIs may differ.
8. Both platforms consume the same design decisions.
9. Component recipes remain platform-independent by default.
10. Platform overrides are explicit and validated.
11. Unsupported properties generate diagnostics.
12. Static design artifacts are generated at build time.
13. Consumers do not require a configuration server.
14. Public APIs are typed and documented.
15. Package versions contain immutable design configuration snapshots.
16. Generated files are reproducible.
17. Figma integration occurs through the Universal JSON contract.
18. New platforms can be added through adapters.
19. Application developers can use platform-specific capabilities.
20. Visual consistency must not come at the cost of incorrect native behavior or accessibility.

---

# 12. Global Definition of Done

The project is complete only when all applicable acceptance criteria have been satisfied.

## Universal Design System

- Complete JSON format specification.
- Complete JSON template.
- Valid reference configuration.
- JSON Schema.
- TypeScript types.
- Token resolution.
- Theme resolution.
- Recipe resolution.
- Variant resolution.
- State resolution.
- Platform overrides.
- Diagnostics.

## Web

- Real MUI integration.
- Generated MUI theme.
- Direct MUI component usage.
- Original MUI functionality preserved.
- Global token mapping.
- Documented component-specific mappings.
- React integration.
- Next.js integration.

## Native

- Independent Native adapter.
- Native theme provider.
- Native component library.
- Native state handling.
- Native style transformation.
- iOS and Android overrides.
- Documented component and property coverage.
- No MUI runtime dependency.

## Distribution

- Single npm package.
- Platform-specific exports.
- Type declarations.
- Verified dependency isolation.
- Reproducible build.
- Successful independent consumer installations.
- Versioning strategy.
- Release pipeline.
- Rollback documentation.

## Quality

- Passing automated tests.
- Passing lint checks.
- Passing TypeScript checks.
- Integration tests.
- Visual regression strategy.
- Security validation.
- Performance baselines.
- Accurate documentation.
- No hidden incomplete production functionality.

Any unimplemented, unsupported, or unverified feature must be explicitly identified.

Do not mark the project complete when acceptance criteria remain unmet.

---

# 13. Phase Completion Reporting

At the end of each phase, provide a structured report containing:

## Phase Summary

- Phase number.
- Phase objective.
- Completion status.

## Implemented Features

List the functionality that has actually been implemented.

## Files Created or Modified

Provide the relevant file paths and their responsibilities.

## Architectural Decisions

Describe significant decisions made during implementation.

## Tests Executed

Include:

- Exact commands executed.
- Test results.
- Build results.
- Coverage results where applicable.

## Known Limitations

Describe:

- Unsupported features.
- Partial implementations.
- Environment limitations.
- Technical risks.
- Unverified behavior.

## Questions for the Product Owner

Ask only questions that materially affect implementation.

## Next Phase

Describe:

- Planned tasks.
- Dependencies.
- Required decisions.
- Relevant acceptance criteria.

Maintain implementation progress in:

```text
docs/implementation-plan.md
```

Maintain architecture decisions in:

```text
docs/architecture/decisions/
```

Do not report features as completed unless they are implemented and verified.

---

# 14. Official Technical References

Use official documentation for implementation decisions.

Design Tokens Community Group:

https://www.designtokens.org/tr/2025.10/

Material UI Theming:

https://mui.com/material-ui/customization/theming/

Material UI Themed Components:

https://mui.com/material-ui/customization/theme-components/

React Native Documentation:

https://reactnative.dev/docs/getting-started

React Native Core Components:

https://reactnative.dev/docs/components-and-apis

React Native Pressable:

https://reactnative.dev/docs/pressable

React Native Platform-Specific Code:

https://reactnative.dev/docs/platform-specific-code

Nx Documentation:

https://nx.dev/

npm Documentation:

https://docs.npmjs.com/

Verify version-specific behavior before implementation.

Do not assume that examples from different framework versions are compatible.

---

# 15. Final Expected Developer Experience

The organization maintains one Universal Design System configuration.

```text
design-system.json
```

The compiler generates independent platform artifacts.

```text
Universal Design System
    ├── MUI Theme
    └── React Native Theme and Recipes
```

The organization publishes one npm package version.

```text
@thanawutpanthong/design-system@1.0.0
```

Web developers continue using Material UI normally.

```tsx
import {
  DesignSystemProvider
} from '@thanawutpanthong/design-system/web';

import {
  Button,
  TextField,
  Box,
  Autocomplete
} from '@mui/material';
```

React Native developers use Native-oriented themed components.

```tsx
import {
  DesignSystemProvider,
  View,
  Text,
  TextInput,
  Button,
  Pressable
} from '@thanawutpanthong/design-system/native';
```

Other consumers may access universal tokens directly.

```ts
import {
  tokens
} from '@thanawutpanthong/design-system/tokens';
```

When the design system changes, publish a new package version.

```bash
npm install @thanawutpanthong/design-system@1.1.0
```

Applications receive updated design values after rebuilding and deploying the new package version.

No application-specific design-system implementation should need to be rewritten for an ordinary compatible design-token update.

---

# 16. Initial Execution Instructions

Begin with Phase 0.

First, inspect the existing repository if one is available.

Then:

1. Analyze this entire specification.
2. Summarize your understanding of the project.
3. Confirm the non-negotiable architecture requirements.
4. Identify any genuinely ambiguous or missing requirements.
5. Ask me only the questions that are necessary to resolve consequential decisions.
6. Propose the final architecture.
7. Propose the supported dependency version matrix.
8. Create the phase-based implementation plan.
9. Define the dependency boundaries.
10. Begin implementation once blocking architectural decisions are resolved.

Do not start by implementing a large collection of UI components.

The Universal JSON specification, core resolution rules, compiler boundaries, and package distribution strategy must be established first.

Use Button and TextInput as the initial end-to-end vertical slices.

Prove that the same configuration can produce a valid MUI theme and working Native components before expanding component coverage.

Keep Figma integration inside `packages/figma-tokens`.

Do not implement a backend.

Do not implement a database.

Do not implement a management portal.

Do not replace MUI.

Do not force React Native to follow MUI's APIs.

Do not build a Web-to-Native component converter.

Build the actual Universal Design System SDK described in this specification.

Proceed incrementally, verify each phase, maintain accurate progress documentation, and ask me whenever a significant requirement or architectural decision is unclear.

The final objective is a production-ready, maintainable, platform-independent design system distributed as one npm package, with independent MUI Web and React Native implementations.

**One design system. Independent platform adapters. Full platform capabilities. One npm distribution.**
