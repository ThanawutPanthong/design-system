# Custom components

On Web, build with MUI's `styled`, `useTheme`, `sx`, and official slot APIs. Use `useDesignTokens()` when the component needs a named design token directly. Custom components can still accept app overrides through ordinary MUI props. [Web playground example](../apps/playground-web/main.tsx)

On Native, use React Native primitives and resolve a configured recipe. Feed real interaction events to the resolver and apply consumer styles at the end of the style array.

```tsx
import { getNativeStyle, useDesignRecipe } from '@design-system/native';
import { Pressable, Text, type PressableProps } from 'react-native';

export function Confirm({ style, ...props }: Omit<PressableProps, 'children'>) {
  const resolve = useDesignRecipe('button');
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      style={(state) => [
        getNativeStyle(resolve({ states: { pressed: state.pressed, disabled: props.disabled === true } }), 'root', 'view'),
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <Text style={getNativeStyle(resolve(), 'label', 'text')}>Confirm</Text>
    </Pressable>
  );
}
```

Use the SDK Button for its complete loading, focus, accessibility and accessory behavior. Use the lower-level hook when the host component needs a different native structure. For new recipe names, update the Universal JSON and rebuild the SDK so the name is available in generated types. [Native component design](architecture/decisions/0009-native-control-composition.md)
