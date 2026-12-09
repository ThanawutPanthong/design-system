# Native foundation components

Import these components from `@design-system/native` in the workspace or `@thanawutpanthong/design-system/native` in a packed consumer. Use them inside `DesignSystemProvider` on iOS or Android. Each component renders a React Native primitive and accepts its native props and ref.

| Component | Design props and defaults | Styles and behavior |
| --- | --- | --- |
| `View(props: ViewProps)` | `appearance` defaults to `plain`. Use `surface` for semantic surface color and radius. | Resolves the `view.root` View slot. |
| `Text(props: TextProps)` | `variant` defaults to `body`. `eyebrow` uses the corresponding typography token. | Resolves `text.root`. Preserves native scaling, number of lines, selection and event props. |
| `Pressable(props: PressableProps)` | Uses native Pressable props and resolves pressed and disabled states. | Passes the original state to style and child callbacks. Disabled props and accessibility state block activation. Supply an accessibility role when the control represents a button or link. |
| `Image(props: ImageProps)` | `appearance` defaults to `plain`. `rounded` applies the configured radius. | Resolves an image slot. Image source, sizing, resize mode and load events use the native API. |
| `ScrollView(props: ScrollViewProps)` | `appearance` defaults to `plain`. `padded` applies generated content padding. | Its `root` slot precedes `style`. Its `content` slot precedes `contentContainerStyle`. Native scrolling, keyboard options and refs are forwarded. |
| `Stack(props: StackProps)` | `axis` defaults to `vertical`. `horizontal` switches to a row. | Uses the `stack.root` gap and direction. |
| `HorizontalStack`, `VerticalStack` | Accept the same View props as `Stack` with the axis selected by the export. | Render a single View with the same stack recipe. |
| `Spacer(props: SpacerProps)` | `axis` defaults to `vertical`. `size` is `small` by default, with `medium` and `large` available. | Uses the corresponding `primitive.spacing` dimension for height or width. Decorative by default. |
| `Divider(props: DividerProps)` | `axis` defaults to `horizontal`. | Uses the semantic border color and a one-unit line in the reference configuration. A vertical divider needs a row with height or an explicit height. Decorative by default. |

Pass `style` for local overrides. The SDK places caller styles after resolved styles. Configurations that predate the foundation recipes keep native defaults for primitive styles, structural direction for stacks, and semantic border fallback for dividers. Spacer uses a spacing token when available. [Native integration and version matrix](../native-integration.md)

```tsx
import {
  DesignSystemProvider, Divider, HorizontalStack, ScrollView, Spacer, Text, VerticalStack, View,
} from '@thanawutpanthong/design-system/native';

export function AccountDetails() {
  return (
    <DesignSystemProvider defaultMode="system">
      <ScrollView appearance="padded">
        <VerticalStack>
          <View appearance="surface">
            <HorizontalStack>
              <Text variant="eyebrow">Account</Text>
              <Text>Profile</Text>
            </HorizontalStack>
          </View>
          <Divider />
          <Spacer size="medium" />
          <Text selectable>Email address</Text>
        </VerticalStack>
      </ScrollView>
    </DesignSystemProvider>
  );
}
```

The [Expo playground](../../apps/playground-native/App.tsx) exercises all foundation exports. Automated evidence includes generated styles for both operating systems, Native component tests and Expo production exports. Device layout, scrolling and accessibility remain in the device checklist.
