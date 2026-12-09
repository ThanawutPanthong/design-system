# Theme modes

Each named, precompiled mode selects a set of token overrides. The mode map requires `light` and `dark` and supports additional named modes. Additional modes may carry `brand`, `density` and `appearance` metadata. For example, `studioLight` can declare the Studio brand and a comfortable density in one snapshot. An author who needs a second branded appearance adds another named mode.

`themes.default` selects a declared mode. `themes.system.light` and `themes.system.dark` select declared modes with matching appearance. Built-in light and dark modes infer the corresponding appearance unless explicitly specified. Platform integrations will observe OS or browser preference and choose the mapped mode. The identifier `system` is reserved for runtime selection.

Each mode starts from the base tokens and applies its own override map, followed by any applicable target overrides. Overrides can change an existing token value or its alias and preserve its type. Dependencies are checked against the resulting token definitions after overrides. Modes do not inherit from each other. Independently selectable brand and density axes and consumer-authored runtime configuration are outside the initial contract.
