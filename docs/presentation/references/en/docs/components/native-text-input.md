# Native TextInput

```tsx
import { TextInput } from '@design-system/native';

<TextInput
  label="Email"
  value={email}
  onChangeText={setEmail}
  keyboardType="email-address"
  error={invalid}
  helperText={invalid ? 'Enter a valid email address.' : undefined}
/>
```

The component renders one React Native TextInput within the themed field. Its ref targets the Native input and exposes Native methods including `focus`, `blur` and `clear`. Native props such as `value`, `defaultValue`, `onChangeText`, `onSubmitEditing`, `keyboardType`, `secureTextEntry`, `multiline` and selection props belong to that input. The component tracks focus and forwards the original focus and blur events. [React Native TextInput](https://reactnative.dev/docs/0.85/textinput)

Choose outline or plain appearance. The Native `style` prop applies to the input and wins over its recipe. `containerStyle` and `outlineStyle` apply to the visual field, and `labelStyle`, `helperTextStyle`, `leadingIconStyle` and `trailingIconStyle` apply to their slots. Icon content can be a React element or a renderer for the slot foreground color. When the design provides an outline, the component sets a transparent Android underline unless the caller specifies an underline color.

`readOnly` and `editable` retain their Native meanings. The explicit disabled prop also turns editing off and supplies disabled accessibility semantics. By default, the visible label supplies the input's accessibility label and the helper supplies its hint. Explicit accessibility props take precedence. `error` and `required` supply recipe state. Applications own validation.

The tests cover controlled and uncontrolled prop forwarding, keyboard and multiline props, outline and focus/error styles, read-only and disabled semantics, consumer style arrays and Native refs. On-device keyboard, VoiceOver and TalkBack behavior remain in the [verification plan](../implementation-plan.md).
