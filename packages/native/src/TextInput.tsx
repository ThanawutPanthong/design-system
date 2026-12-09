import { useState, type ComponentPropsWithRef } from 'react';
import { Text, TextInput as NativeTextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { getNativeSlot, getNativeStyle } from '@design-system/native-adapter/runtime';
import { Accessory, type NativeAccessory } from './accessory';
import { useDesignRecipe } from './theme';

export interface TextInputProps extends ComponentPropsWithRef<typeof NativeTextInput> {
  appearance?: 'outline' | 'plain';
  label?: string;
  helperText?: string;
  error?: boolean;
  required?: boolean;
  disabled?: boolean;
  leadingIcon?: NativeAccessory;
  trailingIcon?: NativeAccessory;
  containerStyle?: StyleProp<ViewStyle>;
  outlineStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  helperTextStyle?: StyleProp<TextStyle>;
  leadingIconStyle?: StyleProp<ViewStyle>;
  trailingIconStyle?: StyleProp<ViewStyle>;
}

export function TextInput({
  appearance, label, helperText, error = false, required = false, disabled, leadingIcon, trailingIcon,
  containerStyle, outlineStyle, labelStyle, helperTextStyle, leadingIconStyle, trailingIconStyle,
  ref, style, editable, readOnly, onFocus, onBlur, underlineColorAndroid,
  accessibilityState, accessibilityLabel, accessibilityHint, 'aria-disabled': ariaDisabled,
  'aria-label': ariaLabel, ...nativeProps
}: TextInputProps) {
  const resolve = useDesignRecipe('textInput');
  const [focused, setFocused] = useState(false);
  const inactive = Boolean(disabled || ariaDisabled || accessibilityState?.disabled);
  // Native's explicit readOnly prop takes precedence over editable.
  const viewing = readOnly ?? (editable === false);
  const recipe = resolve({
    variants: appearance ? { appearance } : undefined,
    states: { focused: focused && !inactive, error, invalid: error, required, disabled: inactive, readOnly: viewing && !inactive },
  });
  const outline = getNativeSlot(recipe, 'outline', 'view')?.style;

  return (
    <View>
      {label !== undefined && (
        <Text accessibilityElementsHidden importantForAccessibility="no"
          style={[getNativeStyle(recipe, 'label', 'text'), labelStyle]}>{label}</Text>
      )}
      <View style={[getNativeStyle(recipe, 'container', 'view'), outline, outlineStyle, containerStyle]}>
        {leadingIcon && <Accessory name="leadingIcon" content={leadingIcon} recipe={recipe} style={leadingIconStyle} />}
        <NativeTextInput
          {...nativeProps}
          ref={ref}
          style={[getNativeStyle(recipe, 'input', 'text'), style]}
          editable={inactive ? false : editable}
          readOnly={inactive ? true : readOnly}
          aria-disabled={inactive}
          aria-label={ariaLabel}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={accessibilityHint ?? helperText}
          accessibilityState={{ ...accessibilityState, disabled: inactive }}
          underlineColorAndroid={underlineColorAndroid ?? (outline?.borderWidth ? 'transparent' : undefined)}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
        />
        {trailingIcon && <Accessory name="trailingIcon" content={trailingIcon} recipe={recipe} style={trailingIconStyle} />}
      </View>
      {helperText !== undefined && <Text style={[getNativeStyle(recipe, 'helperText', 'text'), helperTextStyle]}>{helperText}</Text>}
    </View>
  );
}
