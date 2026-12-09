# Native interactive components

Import these controls from `@thanawutpanthong/design-system/native` inside a `DesignSystemProvider` on iOS or Android. In the workspace, use `@design-system/native`. The recipes are in the reference configuration, editable template, and Ember Arcade example. Earlier configurations can use the controls with their underlying Button, TextInput, Pressable, and Native defaults.

| Component | Props and behavior | Recipe slots |
| --- | --- | --- |
| `IconButton(props: IconButtonProps)` | Supply `icon` and an `accessibilityLabel`. The icon can be a React element or a renderer that accepts the resolved color. Supports Button appearance, size, loading, disabled behavior, refs and callbacks. | `root` sets the target size and replaces the Button root properties it sets. `icon` supplies style and color. The recipe receives the appearance, size and intent, so it can color the icon per button style. A recipe that declares only size ignores the others. Use `style` and `iconStyle` for overrides. |
| `Switch(props: SwitchProps)` | Uses React Native’s controlled `value` and `onValueChange`, plus its original `onChange`, ref and color props. | `root` styles the outer control. `track` and `thumb` map the recipe's `color` to Native props. Caller-supplied `trackColor`, `thumbColor` and `ios_backgroundColor` take precedence. |
| `Checkbox(props: CheckboxProps)` | Supply `label`, `checked` and `onCheckedChange`. `checked` can be `true`, `false` or `'mixed'`. Pressing a mixed Checkbox requests `true`. | `root`, `indicator`, `mark`, `label`. Supports pressed and disabled states and the three selection states. |
| `Radio(props: RadioProps)` | Supply `label`, `selected` and `onSelect`. The app owns the group value. Pressing a selected option keeps it selected. | `root`, `indicator`, `mark`, `label`. Supports pressed, selected and disabled states. |
| `SearchInput(props: SearchInputProps)` | Supports TextInput props, ref, and controlled or uncontrolled input. Defaults to the search return key. The clear action appears for nonempty, editable input. It calls `onChangeText('')` and optional `onClear()`. The app updates a controlled `value` in response. | `container`, `input`, `clearButton`, `clearLabel`. Use `clearable={false}` to hide the SDK action, or `clearAccessibilityLabel` to localize it. |

Checkbox and Radio forward Pressable props and support `style`, `indicatorStyle`, `markStyle` and `labelStyle`. Put related Radio options in a group and give each option distinct text. To keep the SearchInput clear action synchronized with programmatic edits, use controlled `value`. The SearchInput ref still refers to the Native TextInput.

Switch keeps the native track and thumb geometry. Setting a custom thumb color on iOS changes the native drop shadow. Use the dedicated Switch color props to override the track, thumb or iOS off background. [React Native Switch reference](https://reactnative.dev/docs/0.85/switch)

```tsx
import { useState } from 'react';
import { Checkbox, SearchInput, Switch, VerticalStack } from '@thanawutpanthong/design-system/native';

export function Preferences() {
  const [notifications, setNotifications] = useState(false);
  const [archived, setArchived] = useState(false);
  const [query, setQuery] = useState('');

  return (
    <VerticalStack>
      <Switch accessibilityLabel="Notifications" value={notifications} onValueChange={setNotifications} />
      <Checkbox label="Include archived items" checked={archived} onCheckedChange={setArchived} />
      <SearchInput label="Search items" value={query} onChangeText={setQuery} />
    </VerticalStack>
  );
}
```

The [Expo playground](../../apps/playground-native/App.tsx) demonstrates the five controls, including radio grouping, a mixed checkbox and a labeled icon reset action. Device checks for focus, keyboard submission and screen reader announcements remain deferred.
