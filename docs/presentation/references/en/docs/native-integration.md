# React Native and Expo

Wrap your screen in `DesignSystemProvider` and import the SDK's Native controls. The provider selects the generated iOS or Android preset.

```tsx
import { Button, DesignSystemProvider, TextInput } from '@design-system/native';
import { View } from 'react-native';

export function ContactScreen() {
  return (
    <DesignSystemProvider defaultMode="system">
      <View>
        <TextInput label="Email" keyboardType="email-address" autoCapitalize="none" />
        <Button appearance="outline" onPress={() => console.log('Save')}>Save</Button>
      </View>
    </DesignSystemProvider>
  );
}
```

| API | Signature and behavior |
| --- | --- |
| `DesignSystemProvider` | Accepts `children`, optional controlled `mode`, uncontrolled `defaultMode`, and `onModeChange(mode)`. Renders the Native design context. |
| `useDesignSystem()` | Returns the selected `mode`, resolved `theme`, and `setMode(mode)`. |
| `useDesignTheme()`, `useDesignTokens()` | Return the resolved Native snapshot and its token dictionary, respectively. |
| `useDesignViewport()` | Returns React Native window dimensions, including device scale and font scale. |
| `useDesignRecipe(name)` | Returns a resolver accepting optional variants, states, width, RTL and reduced-motion settings, and returning resolved slots. Width and RTL use Native defaults when omitted. |
| `getNativeSlot(recipe, slot, category)`, `getNativeStyle(recipe, slot, category)` | Return the resolved slot or its style for the requested view, text, or image category, or `undefined` for a missing/mismatched slot. |
| `useDesignReducedMotion()`, `nativeAnimationTiming(motion, reduceMotion)` | Read the Native accessibility preference and convert resolved timing into a React Native duration, delay and optional easing. |

The theme and recipe hooks require the provider. See [foundation components](components/native-foundation.md), [interactive components](components/native-interactive.md), [Button](components/native-button.md) and [TextInput](components/native-text-input.md) for props, refs, slot overrides and accessibility behavior. The current compatibility evidence covers Expo iOS and Android exports and mocked component interactions. The [Native adapter guide](adapters/native.md) lists platform-specific behavior and diagnostics.
