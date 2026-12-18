# React Native adapter

The Native adapter compiles the shared Universal JSON into separate typed iOS and Android presets for React Native 0.85.3. Native and OS token overrides resolve before style lowering. The SDK consumes the generated presets and a small Native recipe resolver. Its runtime uses React and React Native APIs.

## Provider and resolution

```tsx
import { Pressable, Text } from 'react-native';
import { DesignSystemProvider, getNativeStyle, useDesignRecipe } from '@design-system/native';

function SaveControl({ onPress }: { onPress: () => void }) {
  const resolve = useDesignRecipe('button');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => getNativeStyle(resolve({ states: { pressed } }), 'root', 'view')}
    >
      <Text style={getNativeStyle(resolve(), 'label', 'text')}>Save</Text>
    </Pressable>
  );
}

export function App() {
  return (
    <DesignSystemProvider defaultMode="system">
      <SaveControl onPress={() => {}} />
    </DesignSystemProvider>
  );
}
```

- `useDesignTheme` exposes the selected Native theme and recipes. `useDesignTokens` exposes the projected dictionary. Tokens include type, value and source path. Unsupported optional tokens are omitted with compiler diagnostics.
- `mode` and `onModeChange` support controlled selection. `defaultMode` initializes local selection. System mode reads React Native's `useColorScheme` and falls back to the configured default if appearance is unavailable. The provider selects iOS or Android with `Platform.OS`. [React Native appearance](https://reactnative.dev/docs/0.85/usecolorscheme)
- `useDesignRecipe` returns a resolver for one recipe. It follows `useWindowDimensions` unless the caller supplies a measured container width. Matching rules use logical units and inclusive minimum thresholds. `useDesignViewport` exposes width, height, pixel scale and font scale. Text sizes remain unscaled in the compiled styles so the Native controls retain their ordinary accessibility font scaling. [React Native window dimensions](https://reactnative.dev/docs/0.85/usewindowdimensions)
- `getNativeStyle` returns an ordinary Native style input for a matching slot category. `getNativeSlot` also exposes accessory foreground color and motion timing. Compose the returned style with consumer style arrays. `useDesignReducedMotion` reads the OS preference and `nativeAnimationTiming` turns approved timing into Native animation options. Components own animation and event delivery. [React Native accessibility settings](https://reactnative.dev/docs/0.85/accessibilityinfo)

## Scope and capability decisions

| Area | Native handling |
| --- | --- |
| Colors and opacity | sRGB becomes Native RGB or RGBA strings. Opacity remains numeric. Display P3 needs an explicit sRGB fallback for the initial target. |
| Layout and spacing | Authored px converts to logical units at a 1-to-1 ratio. Logical inline/block padding and margins map to Native horizontal/vertical values, with explicit start/end where available. Flex alignment and gaps use Native style fields. Root-relative rem needs a configured px fallback. |
| Typography | Typography belongs in a text slot. The adapter maps Native font families and weights. A family list or nonstandard weight may produce an optional approximation diagnostic. The typography ratio uses the final font size after matching rules. Standalone line-height ratios require a future size policy. |
| Borders and direction | Border width and radius use logical dimensions, and solid, dotted and dashed strokes are supported. Start/end text alignment uses layout direction. The Native control still owns editability and selection. |
| Shadows and layering | Box shadows require the New Architecture and React Native 0.76 or later. Android outset shadows also require a stated minimum API 28, and inset shadows require API 29. Android elevation and z-index stay numeric. The default CLI uses a conservative Android profile without a minimum shadow API claim. |
| Motion | Duration and transition options become structured Native timing, which the component can use with Animated. Later matching motion declarations replace earlier timing for the slot. Reduced motion can zero duration and delay. |
| Web-only features | Selectors, CSS Grid, cursor styling, complex filters and gradients have no initial Native lowering. The compiler warns on optional skips and blocks required capabilities without a supported fallback. |

View and text slots are lowered separately. Button exposes View slots for root, icons and loading indicator, and a Text slot for its label. TextInput separates container, outline and accessory View slots from input, label and helper Text slots. Accessory foreground colors are values for the hosted control's Native props. Styles use the official ViewStyle, TextStyle, ImageStyle and ColorValue types. The initial recipes exercise View and Text outputs. [React Native View styles](https://reactnative.dev/docs/0.85/view-style-props) · [React Native Text styles](https://reactnative.dev/docs/0.85/text-style-props) · [React Native colors](https://reactnative.dev/docs/0.85/colors)

The foundation recipes add a typed Image root and separate ScrollView viewport and content slots. The Image adapter reports unavailable properties such as outline and elevation as capability diagnostics. See the [foundation component reference](../components/native-foundation.md) for variants and state inputs.

The interactive recipes add color slots for the Native Switch track and thumb. The adapter projects only `color` in those two slots through the native props and reports unsupported optional declarations. Checkbox and Radio retain independent indicator and mark slots for their selection states. [Interactive component reference](../components/native-interactive.md)

Button receives pressed, focus, disabled and loading state flags from Native integrations. Hover requires a declared pointer-capable target and a real event. The touch-only baseline reports hover as unsupported. Button treats Native focus as focus-visible, because React Native reports focus from a keyboard or remote and never from a touch, so one `focusVisible` rule styles Web and Native. React Native 0.85 reports focus on iOS views only with its `enableImperativeFocus` flag, which is off by default, so on iOS the style does not show by default. Other Native recipes report focus-visible as unsupported. TextInput accepts focus, disabled, read-only, required, error and invalid flags as defined by the application or component. State flags choose styles and do not change activation, selection, keyboard or accessibility behavior on the control. [React Native Pressable](https://reactnative.dev/docs/0.85/pressable) · [React Native TextInput](https://reactnative.dev/docs/0.85/textinput)

## Build and verify

Run `pnpm compile:native` to generate both presets. Nx generates them automatically for package typecheck and the Native playground's build and development targets. The themed [Button](../components/native-button.md) and [TextInput](../components/native-text-input.md) consume these presets through the Native entry. The Expo playground uses `userInterfaceStyle: automatic` and the SDK-matched `expo-system-ui` package for Android appearance. The Native SDK itself depends on React Native for appearance handling. [Expo appearance configuration](https://docs.expo.dev/develop/user-interface/color-themes/)

The tests exercise resolution and capability decisions in Node and check generated declarations against React Native types. Run `pnpm test:native:bundle` to verify iOS and Android Metro dependency isolation from their source maps. Device and simulator interaction verification belongs to the Native component checkpoint. [Implementation plan](../implementation-plan.md)
