import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextInput as NativeTextInput, type TextStyle, type ViewStyle } from 'react-native';
import { getNativeStyle } from '@design-system/native-adapter/runtime';
import { IconButton } from './IconButton';
import { TextInput, type TextInputProps } from './TextInput';
import type { NativeAccessory } from './accessory';
import { useOptionalDesignRecipe } from './theme';

export interface SearchInputProps extends TextInputProps {
  clearable?: boolean;
  clearAccessibilityLabel?: string;
  onClear?: () => void;
  clearButtonStyle?: StyleProp<ViewStyle>;
  clearLabelStyle?: StyleProp<TextStyle>;
}

export function SearchInput({
  clearable = true, clearAccessibilityLabel = 'Clear search', onClear, clearButtonStyle, clearLabelStyle,
  ref, value, defaultValue, onChangeText, onFocus, onBlur, style, containerStyle, trailingIcon,
  returnKeyType = 'search', ...props
}: SearchInputProps) {
  const resolve = useOptionalDesignRecipe('searchInput');
  const input = useRef<NativeTextInput>(null);
  const [uncontrolledHasText, setUncontrolledHasText] = useState(Boolean(defaultValue));
  const [focused, setFocused] = useState(false);
  const inactive = Boolean(props.disabled || props['aria-disabled'] || props.accessibilityState?.disabled);
  const readOnly = props.readOnly ?? (props.editable === false);
  const recipe = resolve({ states: {
    focused: focused && !inactive, disabled: inactive, readOnly: readOnly && !inactive,
    error: props.error, invalid: props.error, required: props.required,
  } });

  const attachRef = useCallback((element: NativeTextInput | null) => {
    input.current = element;
    if (typeof ref === 'function') {
      const cleanup = ref(element);
      if (cleanup) return () => { input.current = null; cleanup(); };
    } else if (ref) {
      ref.current = element;
    }
  }, [ref]);

  function change(next: string) {
    if (value === undefined) setUncontrolledHasText(next.length > 0);
    onChangeText?.(next);
  }

  function clear() {
    if (value === undefined) input.current?.clear();
    change('');
    onClear?.();
  }

  const hasText = value === undefined ? uncontrolledHasText : value.length > 0;
  const showClear = clearable && !inactive && !readOnly && hasText;
  const suffix: NativeAccessory | undefined = showClear ? (color) => (
    <View style={styles.actions}>
      {typeof trailingIcon === 'function' ? trailingIcon(color) : trailingIcon}
      <IconButton accessibilityLabel={clearAccessibilityLabel} size="small" onPress={clear}
        style={[recipe && getNativeStyle(recipe, 'clearButton', 'view'), clearButtonStyle]}
        icon={(iconColor) => (
          <Text style={[{ color: iconColor ?? color }, recipe && getNativeStyle(recipe, 'clearLabel', 'text'), clearLabelStyle]}>×</Text>
        )} />
    </View>
  ) : trailingIcon;

  return (
    <TextInput {...props} ref={attachRef} value={value} defaultValue={defaultValue} returnKeyType={returnKeyType}
      onChangeText={change} onFocus={(event) => { setFocused(true); onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); onBlur?.(event); }}
      style={[recipe && getNativeStyle(recipe, 'input', 'text'), style]}
      containerStyle={[recipe && getNativeStyle(recipe, 'container', 'view'), containerStyle]}
      trailingIcon={suffix} />
  );
}

const styles = StyleSheet.create({ actions: { flexDirection: 'row', alignItems: 'center' } });
