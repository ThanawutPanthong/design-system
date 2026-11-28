import type { ComponentPropsWithRef } from 'react';
import { StyleSheet, View as NativeView } from 'react-native';
import { getNativeStyle } from '@design-system/native-adapter/runtime';
import { useDesignTokens, useOptionalDesignRecipe } from './theme';

type Axis = 'horizontal' | 'vertical';
type NativeViewProps = ComponentPropsWithRef<typeof NativeView>;

export interface StackProps extends NativeViewProps {
  axis?: Axis;
}

export function Stack({ axis = 'vertical', style, ...props }: StackProps) {
  const resolve = useOptionalDesignRecipe('stack');
  const recipe = resolve({ variants: { axis } });
  return <NativeView {...props} style={[
    axis === 'horizontal' ? layout.row : layout.column,
    recipe && getNativeStyle(recipe, 'root', 'view'),
    style,
  ]} />;
}

export function HorizontalStack(props: Omit<StackProps, 'axis'>) {
  return <Stack {...props} axis="horizontal" />;
}

export function VerticalStack(props: Omit<StackProps, 'axis'>) {
  return <Stack {...props} axis="vertical" />;
}

export interface SpacerProps extends NativeViewProps {
  axis?: Axis;
  size?: 'small' | 'medium' | 'large';
}

export function Spacer({ axis = 'vertical', size = 'small', style, ...props }: SpacerProps) {
  const token = useDesignTokens()[`primitive.spacing.${size}`];
  const extent = token?.type === 'dimension' ? token.value : undefined;
  return <NativeView accessible={false} {...props} style={[
    layout.spacer,
    axis === 'horizontal' ? { width: extent } : { height: extent },
    style,
  ]} />;
}

export interface DividerProps extends NativeViewProps {
  axis?: Axis;
}

export function Divider({ axis = 'horizontal', style, ...props }: DividerProps) {
  const resolve = useOptionalDesignRecipe('divider');
  const recipe = resolve({ variants: { axis } });
  const border = useDesignTokens()['semantic.border'];
  const defaultBorder = border?.type === 'border' ? border.value : undefined;
  const thickness = defaultBorder?.borderWidth ?? StyleSheet.hairlineWidth;
  const fallback = {
    backgroundColor: defaultBorder?.borderColor,
    ...(axis === 'horizontal' ? { height: thickness } : { width: thickness }),
  };
  return <NativeView accessible={false} {...props} style={[
    layout.divider,
    recipe ? getNativeStyle(recipe, 'root', 'view') : fallback,
    style,
  ]} />;
}

const layout = StyleSheet.create({
  row: { flexDirection: 'row' },
  column: { flexDirection: 'column' },
  spacer: { flexShrink: 0 },
  divider: { alignSelf: 'stretch', flexShrink: 0 },
});
