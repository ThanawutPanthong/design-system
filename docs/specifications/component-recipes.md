# Component recipes

A recipe has a component identifier from the `components` map, an explicit `slots` list and a `base` slot-style map. Descriptions and deprecation metadata are optional. A slot names a logical part such as a Button label or TextInput outline. Adapters decide whether and how a named slot maps to the target.

## Variants and responsive rules

Variant dimensions group options such as Button appearance, size and semantic intent. Every declared dimension requires one valid default. `variantOrder` lists all dimensions once, from lowest to highest priority. A component without dimensions can omit both fields.

A compound rule specifies at least one variant or state condition. Conditions within a rule all must match. Every variant option and state must exist in the recipe. Rules in each compound category apply in authored order.

A responsive rule uses `at` to select a named minimum-width breakpoint and adds slot styles. One recipe may declare each breakpoint once. Multiple matching rules apply in authored order. Runtime measurement and platform-specific interpretation are adapter concerns.

## Styles and fallbacks

Set a style property to a typed value, including an alias where supported. A declaration can use an object containing `value`, optional `required` and optional `fallback`. Fallbacks use the same property type. Plain declarations and wrappers without `required: true` are optional. An explicit `null` removes the accumulated property. A missing property contributes no change. A declared override replaces the previous declaration for that property, including its fallback and required flag.

The schema lists all allowed fields and target additions. Arbitrary selectors, expressions, stylesheets and framework props are outside the contract. A field passing schema validation may still require a platform transformation or emit a capability diagnostic during compilation.
