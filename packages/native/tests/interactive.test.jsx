import { createRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Checkbox, DesignSystemProvider, IconButton, Radio, SearchInput, Switch } from '../src/index';

// The real resolver, wrapped to see which variants a control asks for.
jest.mock('@design-system/native-adapter/runtime', () => {
  const actual = jest.requireActual('@design-system/native-adapter/runtime');
  return { ...actual, resolveNativeRecipe: jest.fn(actual.resolveNativeRecipe) };
});
const { resolveNativeRecipe } = jest.requireMock('@design-system/native-adapter/runtime');

function LightTheme({ children }) {
  return <DesignSystemProvider mode="light">{children}</DesignSystemProvider>;
}

test('IconButton exposes the supplied name, pressed icon color and consumer styles', async () => {
  const icon = jest.fn((color) => <Text style={{ color }}>+</Text>);
  const onPress = jest.fn();
  const { rerender } = await render(
    <IconButton accessibilityLabel="Add item" icon={icon} size="large" testOnly_pressed
      onPress={onPress} style={({ pressed }) => [{ borderRadius: pressed ? 19 : 12 }]} />,
    { wrapper: LightTheme },
  );
  const button = screen.getByRole('button', { name: 'Add item' });
  expect(icon).toHaveBeenCalledWith('rgb(27, 66, 166)');
  expect(StyleSheet.flatten(button.props.style)).toMatchObject({ minWidth: 56, minHeight: 56, borderRadius: 19 });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
  await rerender(<IconButton accessibilityLabel="Add item" icon={icon} loading onPress={onPress} />);
  const busy = screen.getByRole('button', { name: 'Add item' });
  expect(busy.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
  await fireEvent.press(busy);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('IconButton gives its recipe the appearance and intent, so a design can style the icon per button style', async () => {
  resolveNativeRecipe.mockClear();
  await render(<IconButton accessibilityLabel="Add item" icon={<Text>+</Text>} appearance="outline" intent="neutral" size="small" />,
    { wrapper: LightTheme });
  const asked = resolveNativeRecipe.mock.calls.filter(([recipe]) => recipe.name === 'iconButton').map(([, options]) => options.variants);
  expect(asked.length).toBeGreaterThan(0);
  for (const variants of asked) expect(variants).toEqual({ appearance: 'outline', size: 'small', intent: 'neutral' });
});

test('a focused IconButton shows the focus style of the Button recipe', async () => {
  await render(<IconButton accessibilityLabel="Add item" icon={<Text>+</Text>} />, { wrapper: LightTheme });
  const button = () => screen.getByRole('button', { name: 'Add item' });
  const outline = () => StyleSheet.flatten(button().props.style).outlineWidth;
  await fireEvent(button(), 'focus', {});
  expect(outline()).toBe(2);
  await fireEvent(button(), 'blur', {});
  expect(outline()).toBeUndefined();
});

test('Switch preserves controlled value and native callbacks, colors and overrides', async () => {
  const valueChanged = jest.fn();
  const changed = jest.fn();
  const ref = createRef();
  const control = (value, disabled = false) => (
    <Switch testID="notifications" accessibilityLabel="Notifications" ref={ref} value={value} disabled={disabled}
      onValueChange={valueChanged} onChange={changed} trackColor={{ true: 'purple' }}
      style={{ margin: 8 }} />
  );
  const { rerender } = await render(control(false), { wrapper: LightTheme });
  const current = () => screen.getByTestId('notifications');
  expect(current().props).toMatchObject({
    accessibilityRole: 'switch', value: false, tintColor: 'rgb(77, 92, 115)', onTintColor: 'purple',
  });
  expect(StyleSheet.flatten(current().props.style).margin).toBe(8);
  expect(ref.current).not.toBeNull();
  await fireEvent(current(), 'change', { nativeEvent: { value: true } });
  expect(valueChanged).toHaveBeenCalledTimes(1);
  expect(valueChanged).toHaveBeenCalledWith(true);
  expect(changed).toHaveBeenCalledTimes(1);
  expect(current().props.value).toBe(false);
  await rerender(control(true, true));
  expect(current().props.value).toBe(true);
  expect(current()).toBeDisabled();
  await fireEvent(current(), 'change', { nativeEvent: { value: false } });
  expect(valueChanged).toHaveBeenCalledTimes(1);
});

test('Checkbox reports mixed state and requests controlled changes at most once per press', async () => {
  const onCheckedChange = jest.fn();
  const onPress = jest.fn();
  const control = (checked, disabled = false) => (
    <Checkbox label="Include archived" checked={checked} onCheckedChange={onCheckedChange} onPress={onPress} disabled={disabled} />
  );
  const { rerender } = await render(control('mixed'), { wrapper: LightTheme });
  const current = () => screen.getByRole('checkbox', { name: 'Include archived' });
  expect(current().props.accessibilityState.checked).toBe('mixed');
  await fireEvent.press(current());
  expect(onCheckedChange).toHaveBeenCalledTimes(1);
  expect(onCheckedChange).toHaveBeenLastCalledWith(true);
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(current().props.accessibilityState.checked).toBe('mixed');
  await rerender(control(true));
  await fireEvent.press(current());
  expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  await rerender(control(true, true));
  expect(current()).toBeDisabled();
  await fireEvent.press(current());
  expect(onCheckedChange).toHaveBeenCalledTimes(2);
  expect(onPress).toHaveBeenCalledTimes(2);
});

test('Radio reports checked state and requests selection only for an available unchecked option', async () => {
  const onSelect = jest.fn();
  const control = (selected, disabled = false) => <Radio label="List" selected={selected} onSelect={onSelect} disabled={disabled} />;
  const { rerender } = await render(control(false), { wrapper: LightTheme });
  const current = () => screen.getByRole('radio', { name: 'List' });
  expect(current().props.accessibilityState.checked).toBe(false);
  await fireEvent.press(current());
  expect(onSelect).toHaveBeenCalledTimes(1);
  await rerender(control(true));
  expect(current().props.accessibilityState.checked).toBe(true);
  await fireEvent.press(current());
  await rerender(control(false, true));
  await fireEvent.press(current());
  expect(onSelect).toHaveBeenCalledTimes(1);
});

test('SearchInput forwards its native ref and requests controlled clear without mutating the supplied value', async () => {
  const ref = createRef();
  const changed = jest.fn();
  const cleared = jest.fn();
  const field = (value, readOnly = false) => (
    <SearchInput ref={ref} label="Search terms" value={value} onChangeText={changed} onClear={cleared}
      readOnly={readOnly} clearAccessibilityLabel="Reset query" />
  );
  const { rerender } = await render(field('ember'), { wrapper: LightTheme });
  const input = () => screen.getByLabelText('Search terms');
  expect(input().props.returnKeyType).toBe('search');
  expect(typeof ref.current.focus).toBe('function');
  await fireEvent.press(screen.getByRole('button', { name: 'Reset query' }));
  expect(changed).toHaveBeenCalledTimes(1);
  expect(changed).toHaveBeenCalledWith('');
  expect(cleared).toHaveBeenCalledTimes(1);
  expect(ref.current.clear).not.toHaveBeenCalled();
  expect(input().props.value).toBe('ember');
  await rerender(field(''));
  expect(screen.queryByRole('button', { name: 'Reset query' })).toBeNull();
  await rerender(field('ember', true));
  expect(screen.queryByRole('button', { name: 'Reset query' })).toBeNull();
});

test('SearchInput clears an uncontrolled input and preserves its trailing accessory', async () => {
  const ref = createRef();
  const changed = jest.fn();
  await render(<SearchInput ref={ref} label="Search terms" defaultValue="draft" onChangeText={changed}
    trailingIcon={<Text>Filter</Text>} />, { wrapper: LightTheme });
  expect(screen.getByText('Filter')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
  expect(ref.current.clear).toHaveBeenCalledTimes(1);
  expect(changed).toHaveBeenCalledWith('');
  expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
  expect(screen.getByText('Filter')).toBeVisible();
  await fireEvent.changeText(screen.getByLabelText('Search terms'), 'new query');
  expect(screen.getByRole('button', { name: 'Clear search' })).toBeVisible();
});
