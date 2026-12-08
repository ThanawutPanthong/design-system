import type { ComponentPropsWithRef } from 'react';
import { Switch as NativeSwitch } from 'react-native';
import { getNativeSlot, getNativeStyle } from '@design-system/native-adapter/runtime';
import { useOptionalDesignRecipe } from './theme';

export type SwitchProps = ComponentPropsWithRef<typeof NativeSwitch>;

export function Switch({
  value = false, disabled, accessibilityState, 'aria-disabled': ariaDisabled,
  onChange, onValueChange, trackColor, thumbColor, ios_backgroundColor, style, ...props
}: SwitchProps) {
  const resolve = useOptionalDesignRecipe('switch');
  const inactive = Boolean(disabled || ariaDisabled || accessibilityState?.disabled);
  const off = resolve({ states: { checked: false, unchecked: true, disabled: inactive } });
  const on = resolve({ states: { checked: true, unchecked: false, disabled: inactive } });
  const current = value ? on : off;
  const offColor = off && getNativeSlot(off, 'track', 'view')?.foregroundColor;
  const onColor = on && getNativeSlot(on, 'track', 'view')?.foregroundColor;
  const foreground = current && getNativeSlot(current, 'thumb', 'view')?.foregroundColor;
  const colors = offColor !== undefined || onColor !== undefined ? { false: offColor, true: onColor, ...trackColor } : trackColor;

  return (
    <NativeSwitch {...props} value={value} disabled={inactive}
      aria-disabled={inactive} aria-checked={value}
      accessibilityState={{ ...accessibilityState, disabled: inactive, checked: value }}
      onChange={inactive ? undefined : onChange} onValueChange={inactive ? undefined : onValueChange}
      trackColor={colors} thumbColor={thumbColor ?? foreground}
      ios_backgroundColor={ios_backgroundColor ?? (offColor === undefined ? undefined : colors?.false ?? undefined)}
      style={[current && getNativeStyle(current, 'root', 'view'), style]} />
  );
}
