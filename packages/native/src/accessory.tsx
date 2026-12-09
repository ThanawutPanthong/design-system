import type { ReactElement } from 'react';
import { View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';
import { getNativeSlot, type ResolvedNativeRecipe } from '@design-system/native-adapter/runtime';

export type NativeAccessory = ReactElement | ((color: ColorValue | undefined) => ReactElement | null);

export function Accessory({ content, recipe, name, style }: {
  content: NativeAccessory;
  recipe: ResolvedNativeRecipe;
  name: 'leadingIcon' | 'trailingIcon';
  style?: StyleProp<ViewStyle>;
}) {
  const slot = getNativeSlot(recipe, name, 'view');
  return <View style={[slot?.style, style]}>{typeof content === 'function' ? content(slot?.foregroundColor) : content}</View>;
}
