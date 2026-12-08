# State resolution

State conditions are independent booleans. A recipe declares the states it uses and a `stateOrder` listing each declared state once. Multiple states can be true simultaneously. The default state has no active flags. An omitted flag is false for condition matching. Use explicit compound conditions for combinations such as focused and error or pressed with disabled false.

Resolver precedence, from earliest to latest contribution:

1. Apply token overrides and follow token aliases for the selected mode and target.
2. Apply base slot styles.
3. Apply defaults and explicit variant selections in `variantOrder`.
4. Apply matching variant-only compounds in authored order.
5. Apply active state rules in `stateOrder`.
6. Apply matching compounds with state conditions in authored order.
7. Apply matching responsive rules in authored order.
8. Apply target slot overrides in the documented [platform order](platform-overrides.md).
9. Allow consumer styles through the platform integration.

Later style declarations replace the earlier property value as a unit. Arrays and structured values replace the entire value. Empty style maps add no declarations. Omitted properties leave earlier declarations intact. Authored JSON rejects undefined values. A supported empty array replaces the entire prior array. If width is omitted, responsive rules contribute no styles.

Interaction eligibility is an integration responsibility. Disabled controls must remain non-activatable even if a later style changes a disabled appearance. Read-only input and loading behavior require platform behavior tests alongside the visual rules.
