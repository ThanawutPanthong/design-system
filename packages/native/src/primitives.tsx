import type { ComponentPropsWithRef } from 'react';
import {
  Image as NativeImage, Pressable as NativePressable, ScrollView as NativeScrollView,
  Text as NativeText, View as NativeView,
} from 'react-native';
import { getNativeStyle, type ResolvedNativeRecipe } from '@design-system/native-adapter/runtime';
import { useOptionalDesignRecipe } from './theme';

const emptyRecipe: ResolvedNativeRecipe = { slots: {} };

export interface ViewProps extends ComponentPropsWithRef<typeof NativeView> {
  appearance?: 'plain' | 'surface';
}

export function View({ appearance, style, ...props }: ViewProps) {
  const resolve = useOptionalDesignRecipe('view');
  const recipe = resolve({ variants: appearance ? { appearance } : undefined });
  return <NativeView {...props} style={[getNativeStyle(recipe ?? emptyRecipe, 'root', 'view'), style]} />;
}

export interface TextProps extends ComponentPropsWithRef<typeof NativeText> {
  variant?: 'body' | 'eyebrow';
}

export function Text({ variant, style, ...props }: TextProps) {
  const resolve = useOptionalDesignRecipe('text');
  const recipe = resolve({ variants: variant ? { variant } : undefined });
  return <NativeText {...props} style={[getNativeStyle(recipe ?? emptyRecipe, 'root', 'text'), style]} />;
}

export type PressableProps = ComponentPropsWithRef<typeof NativePressable>;

export function Pressable({
  style, disabled, accessibilityState, 'aria-disabled': ariaDisabled, onPress, onLongPress, onAccessibilityTap, ...props
}: PressableProps) {
  const resolve = useOptionalDesignRecipe('pressable');
  const inactive = Boolean(disabled || ariaDisabled || accessibilityState?.disabled);
  return (
    <NativePressable
      {...props}
      disabled={inactive}
      aria-disabled={inactive}
      accessibilityState={{ ...accessibilityState, disabled: inactive }}
      onPress={inactive ? undefined : onPress}
      onLongPress={inactive ? undefined : onLongPress}
      onAccessibilityTap={inactive ? undefined : onAccessibilityTap}
      style={(state) => [
        getNativeStyle(resolve({ states: { pressed: state.pressed && !inactive, disabled: inactive } }) ?? emptyRecipe, 'root', 'view'),
        typeof style === 'function' ? style(state) : style,
      ]}
    />
  );
}

export interface ImageProps extends ComponentPropsWithRef<typeof NativeImage> {
  appearance?: 'plain' | 'rounded';
}

export function Image({ appearance, style, ...props }: ImageProps) {
  const resolve = useOptionalDesignRecipe('image');
  const recipe = resolve({ variants: appearance ? { appearance } : undefined });
  return <NativeImage {...props} style={[getNativeStyle(recipe ?? emptyRecipe, 'root', 'image'), style]} />;
}

export interface ScrollViewProps extends ComponentPropsWithRef<typeof NativeScrollView> {
  appearance?: 'plain' | 'padded';
}

export function ScrollView({ appearance, style, contentContainerStyle, ...props }: ScrollViewProps) {
  const resolve = useOptionalDesignRecipe('scrollView');
  const recipe = resolve({ variants: appearance ? { appearance } : undefined }) ?? emptyRecipe;
  return <NativeScrollView {...props} style={[getNativeStyle(recipe, 'root', 'view'), style]}
    contentContainerStyle={[getNativeStyle(recipe, 'content', 'view'), contentContainerStyle]} />;
}
