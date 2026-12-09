import { StyleSheet, View, type PressableStateCallbackType, type StyleProp, type ViewStyle } from 'react-native';
import { getNativeSlot, getNativeStyle } from '@design-system/native-adapter/runtime';
import { Button, type ButtonProps } from './Button';
import type { NativeAccessory } from './accessory';
import { useDesignTokens, useOptionalDesignRecipe } from './theme';

export interface IconButtonProps extends Omit<ButtonProps, 'appearance' | 'children' | 'leadingIcon' | 'trailingIcon' | 'leadingIconStyle' | 'trailingIconStyle' | 'labelStyle'> {
  appearance?: 'solid' | 'outline' | 'ghost';
  icon: NativeAccessory;
  accessibilityLabel: string;
  iconStyle?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon, iconStyle, style, size, appearance = 'ghost', loading = false, disabled, ...props
}: IconButtonProps) {
  const resolve = useOptionalDesignRecipe('iconButton');
  const ink = useDesignTokens()['semantic.color.text'];
  const inactive = Boolean(disabled || loading || props['aria-disabled'] || props.accessibilityState?.disabled);

  function recipeFor({ pressed }: PressableStateCallbackType) {
    // A recipe that declares no appearance or intent ignores them, so older designs keep working.
    const variants = { appearance, ...(size && { size }), ...(props.intent && { intent: props.intent }) };
    return resolve({ variants, states: { pressed: pressed && !inactive, disabled: inactive, loading } });
  }

  return (
    <Button {...props} appearance={appearance} size={size} disabled={disabled} loading={loading} style={(state) => {
      const recipe = recipeFor(state);
      return [recipe ? getNativeStyle(recipe, 'root', 'view') : styles.target, typeof style === 'function' ? style(state) : style];
    }}>
      {(state) => {
        const recipe = recipeFor(state);
        const slot = recipe && getNativeSlot(recipe, 'icon', 'view');
        const color = recipe ? slot?.foregroundColor : ink?.type === 'color' ? ink.value : undefined;
        return (
          <View style={[slot?.style, iconStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {typeof icon === 'function' ? icon(color) : icon}
          </View>
        );
      }}
    </Button>
  );
}

const styles = StyleSheet.create({ target: { minWidth: 44, minHeight: 44, paddingHorizontal: 0 } });
