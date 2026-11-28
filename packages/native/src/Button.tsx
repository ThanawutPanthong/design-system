import { Children, useState, type ComponentPropsWithRef } from 'react';
import { ActivityIndicator, Pressable, Text, View, type PressableStateCallbackType, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { getNativeSlot, getNativeStyle } from '@design-system/native-adapter/runtime';
import { Accessory, type NativeAccessory } from './accessory';
import { useDesignRecipe } from './theme';

export interface ButtonProps extends ComponentPropsWithRef<typeof Pressable> {
  appearance?: 'solid' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  intent?: 'primary' | 'neutral';
  loading?: boolean;
  leadingIcon?: NativeAccessory;
  trailingIcon?: NativeAccessory;
  labelStyle?: StyleProp<TextStyle>;
  leadingIconStyle?: StyleProp<ViewStyle>;
  trailingIconStyle?: StyleProp<ViewStyle>;
  indicatorStyle?: StyleProp<ViewStyle>;
}

export function Button({
  appearance, size, intent, loading = false, disabled, children, leadingIcon, trailingIcon, labelStyle,
  leadingIconStyle, trailingIconStyle, indicatorStyle, ref, style, accessibilityRole = 'button', accessibilityState,
  'aria-disabled': ariaDisabled, 'aria-busy': ariaBusy, onPress, onLongPress, onAccessibilityTap,
  onFocus, onBlur, onHoverIn, onHoverOut, ...nativeProps
}: ButtonProps) {
  const resolve = useDesignRecipe('button');
  const [focused, setFocused] = useState(false);
  const [hover, setHover] = useState(false);
  const inactive = Boolean(disabled || loading || ariaDisabled || accessibilityState?.disabled);
  const busy = loading || (ariaBusy ?? accessibilityState?.busy);
  const variants = { ...(appearance && { appearance }), ...(size && { size }), ...(intent && { intent }) };

  function recipeFor({ pressed }: PressableStateCallbackType) {
    return resolve({ variants, states: { focused, hover: hover && !inactive, pressed: pressed && !inactive, disabled: inactive, loading } });
  }

  return (
    <Pressable
      {...nativeProps}
      ref={ref}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ ...accessibilityState, disabled: inactive, busy }}
      aria-disabled={inactive}
      aria-busy={busy}
      disabled={inactive}
      onPress={inactive ? undefined : onPress}
      onLongPress={inactive ? undefined : onLongPress}
      onAccessibilityTap={inactive ? undefined : onAccessibilityTap}
      onFocus={(event) => { setFocused(true); onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); onBlur?.(event); }}
      onHoverIn={(event) => { setHover(true); onHoverIn?.(event); }}
      onHoverOut={(event) => { setHover(false); onHoverOut?.(event); }}
      style={(state) => [
        getNativeStyle(recipeFor(state), 'root', 'view'),
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      {(state) => {
        const recipe = recipeFor(state);
        const label = typeof children === 'function' ? children(state) : children;
        const textStyle = getNativeStyle(recipe, 'label', 'text');
        const indicator = getNativeSlot(recipe, 'indicator', 'view');
        return (
          <>
            {leadingIcon && <Accessory name="leadingIcon" content={leadingIcon} recipe={recipe} style={leadingIconStyle} />}
            {Children.map(label, (child) => typeof child === 'string' || typeof child === 'number'
              ? <Text style={[textStyle, labelStyle]}>{child}</Text>
              : child)}
            {trailingIcon && <Accessory name="trailingIcon" content={trailingIcon} recipe={recipe} style={trailingIconStyle} />}
            {loading && (
              <View style={[indicator?.style, indicatorStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <ActivityIndicator color={indicator?.foregroundColor} accessible={false} />
              </View>
            )}
          </>
        );
      }}
    </Pressable>
  );
}
