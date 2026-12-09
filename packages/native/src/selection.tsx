import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { getNativeStyle } from '@design-system/native-adapter/runtime';
import { Pressable, type PressableProps } from './primitives';
import { useDesignTokens, useOptionalDesignRecipe } from './theme';

type SelectionProps = Omit<PressableProps, 'children' | 'accessibilityRole' | 'role' | 'aria-checked' | 'aria-selected'> & {
  label: string;
  labelStyle?: StyleProp<TextStyle>;
  indicatorStyle?: StyleProp<ViewStyle>;
};

export interface CheckboxProps extends SelectionProps {
  checked: boolean | 'mixed';
  onCheckedChange?: (checked: boolean) => void;
  markStyle?: StyleProp<TextStyle>;
}

export interface RadioProps extends SelectionProps {
  selected: boolean;
  onSelect?: () => void;
  markStyle?: StyleProp<ViewStyle>;
}

type SelectionControlProps = SelectionProps & (
  | { kind: 'checkbox'; value: CheckboxProps['checked']; markStyle?: CheckboxProps['markStyle']; activate?: () => void }
  | { kind: 'radio'; value: boolean; markStyle?: RadioProps['markStyle']; activate?: () => void }
);

function SelectionControl({
  label, labelStyle, indicatorStyle, onPress, style, accessibilityState, accessibilityLabel, ...control
}: SelectionControlProps) {
  const { kind, value, markStyle, activate, ...props } = control;
  const resolve = useOptionalDesignRecipe(kind);
  const tokens = useDesignTokens();
  const border = tokens['semantic.color.border'];
  const action = tokens['semantic.color.action'];
  const ink = tokens['semantic.color.text'];
  const inverse = tokens['semantic.color.inverse'];
  const inactive = Boolean(props.disabled || props['aria-disabled'] || accessibilityState?.disabled);

  function recipeFor(pressed: boolean) {
    return resolve({
      states: {
        pressed: pressed && !inactive, disabled: inactive, checked: value === true, unchecked: value === false,
        ...(kind === 'checkbox' ? { indeterminate: value === 'mixed' } : { selected: value }),
      },
    });
  }

  const outline = value !== false && action?.type === 'color' ? action.value : border?.type === 'color' ? border.value : undefined;
  const labelColor = ink?.type === 'color' ? ink.value : undefined;

  return (
    <Pressable {...props} accessibilityRole={kind} accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ ...accessibilityState, checked: value, disabled: inactive }}
      aria-checked={value}
      onPress={(event) => { onPress?.(event); activate?.(); }}
      style={(state) => {
        const recipe = recipeFor(state.pressed);
        return [styles.root, recipe && getNativeStyle(recipe, 'root', 'view'), typeof style === 'function' ? style(state) : style];
      }}>
      {({ pressed }) => {
        const recipe = recipeFor(pressed);
        return (
          <>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              style={[styles.indicator, recipe ? getNativeStyle(recipe, 'indicator', 'view') : [
                kind === 'radio' && styles.radio, { borderColor: outline },
                kind === 'checkbox' && value !== false && { backgroundColor: outline },
              ], indicatorStyle]}>
              {value !== false && (kind === 'checkbox'
                ? <Text style={[recipe ? getNativeStyle(recipe, 'mark', 'text') : { color: inverse?.type === 'color' ? inverse.value : undefined }, markStyle]}>
                  {value === 'mixed' ? '−' : '✓'}
                </Text>
                : <View style={[recipe ? getNativeStyle(recipe, 'mark', 'view') : [styles.dot, { backgroundColor: outline }], markStyle]} />)}
            </View>
            <Text style={[styles.label, recipe ? getNativeStyle(recipe, 'label', 'text') : { color: labelColor }, labelStyle]}>{label}</Text>
          </>
        );
      }}
    </Pressable>
  );
}

export function Checkbox({ checked, onCheckedChange, ...props }: CheckboxProps) {
  return <SelectionControl {...props} kind="checkbox" value={checked} activate={() => onCheckedChange?.(checked !== true)} />;
}

export function Radio({ selected, onSelect, ...props }: RadioProps) {
  return <SelectionControl {...props} kind="radio" value={selected} activate={selected ? undefined : onSelect} />;
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 },
  indicator: { width: 24, height: 24, borderWidth: 2, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  radio: { borderRadius: 12 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  label: { flexShrink: 1 },
});
