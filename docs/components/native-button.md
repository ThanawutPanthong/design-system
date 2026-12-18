# Native Button

```tsx
import { Button } from '@design-system/native';

<Button appearance="solid" size="medium" onPress={save} loading={saving}>
  Save
</Button>
```

Button delegates press and long-press behavior to React Native Pressable. Its ref targets the underlying view. Supported design options are solid, outline, ghost and link appearance, xsmall, small, medium and large size, and primary, neutral, negative, primaryInverse and neutralInverse intent. The inverse intents are for buttons on dark surfaces. Unspecified options use the generated recipe defaults.

A string or number child receives the label style. Custom elements retain their own props and can use the normal Pressable children callback. Leading and trailing icon props accept a React element or a renderer receiving the slot foreground color. `labelStyle`, `leadingIconStyle`, `trailingIconStyle` and `indicatorStyle` override the corresponding slot. The inherited root `style` accepts arrays or the original Pressable callback and applies after the recipe. The callback receives the original Native state. [React Native Pressable](https://reactnative.dev/docs/0.85/pressable)

Loading preserves the label, uses a Native ActivityIndicator and exposes a busy, disabled accessibility state. A disabled or loading button blocks activation and long press even if the root style changes its appearance. Native callbacks for press, hover and focus remain available when applicable. Hover styles require a pointer-capable build and a real pointer event. A button focused by a keyboard or remote shows the recipe's `focusVisible` style unless it is disabled or loading. React Native does not report that focus on iOS by default. An IconButton shows the Button's focus style.

A button whose recipe or root style sets `minHeight` or `minWidth` below 44 keeps that visual size and receives a `hitSlop` that brings its touch area to 44 in that direction. Passing `hitSlop` replaces this default. React Native limits the extra area to the bounds of the parent view, so leave room around small buttons. [React Native hitSlop](https://reactnative.dev/docs/0.85/pressable#hitslop)

The workspace tests verify pressed style precedence, events, ref forwarding, loading semantics and theme changes. Native device and assistive technology evidence is tracked in the [implementation plan](../implementation-plan.md).
