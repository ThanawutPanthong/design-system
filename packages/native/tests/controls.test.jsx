import { createRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button, DesignSystemProvider, TextInput } from '../src/index';

function LightTheme({ children }) {
  return <DesignSystemProvider mode="light">{children}</DesignSystemProvider>;
}

test('Button forwards the real press callback and applies caller styles after the pressed recipe', async () => {
  const pressed = jest.fn();
  const longPressed = jest.fn();
  const style = jest.fn(({ pressed: active }) => [{ borderRadius: active ? 21 : 20 }]);
  const ref = createRef();
  await render(
    <Button ref={ref} onPress={pressed} onLongPress={longPressed} style={style} testOnly_pressed leadingIcon={<Text>+</Text>}>
      {({ pressed: active }) => active ? 'Saving draft' : 'Save draft'}
    </Button>,
    { wrapper: LightTheme },
  );
  const button = screen.getByRole('button', { name: /Saving draft/ });
  expect(style).toHaveBeenCalledWith({ pressed: true });
  expect(StyleSheet.flatten(button.props.style)).toMatchObject({
    backgroundColor: 'rgb(20, 48, 128)', borderRadius: 21, minHeight: 44,
  });
  const event = { nativeEvent: { pageX: 12, pageY: 8 } };
  await fireEvent.press(button, event);
  await fireEvent(button, 'longPress', event);
  expect(pressed).toHaveBeenCalledTimes(1);
  const matchingPress = expect.objectContaining({ nativeEvent: expect.objectContaining(event.nativeEvent) });
  expect(pressed).toHaveBeenCalledWith(matchingPress);
  expect(longPressed).toHaveBeenCalledWith(matchingPress);
  expect(ref.current).not.toBeNull();
});

test('a focused Button shows the recipe focus style until it loses focus or is disabled', async () => {
  const focus = jest.fn();
  const blur = jest.fn();
  const { rerender } = await render(<Button onFocus={focus} onBlur={blur}>Save</Button>, { wrapper: LightTheme });
  const button = () => screen.getByRole('button', { name: 'Save' });
  const outline = () => StyleSheet.flatten(button().props.style).outlineWidth;
  expect(outline()).toBeUndefined();

  await fireEvent(button(), 'focus', {});
  expect(StyleSheet.flatten(button().props.style)).toMatchObject({ outlineWidth: 2, outlineStyle: 'solid', outlineColor: 'rgb(27, 66, 166)' });
  expect(focus).toHaveBeenCalledTimes(1);
  await rerender(<Button onFocus={focus} onBlur={blur} disabled>Save</Button>);
  expect(outline()).toBeUndefined();
  await rerender(<Button onFocus={focus} onBlur={blur}>Save</Button>);
  expect(outline()).toBe(2);

  await fireEvent(button(), 'blur', {});
  expect(outline()).toBeUndefined();
  expect(blur).toHaveBeenCalledTimes(1);
});

test('loading keeps the label, sets disabled and busy semantics, and blocks activation', async () => {
  const pressed = jest.fn();
  const { rerender } = await render(
    <Button loading onPress={pressed} aria-disabled={false} aria-busy={false} style={{ opacity: 1 }}>Save</Button>,
    { wrapper: LightTheme },
  );
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toBeDisabled();
  expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
  expect(StyleSheet.flatten(button.props.style).opacity).toBe(1);
  await fireEvent.press(button);
  expect(pressed).not.toHaveBeenCalled();

  await rerender(<Button onPress={pressed}>Save</Button>);
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(pressed).toHaveBeenCalledTimes(1);
});

test('a Button shorter than 44 grows its touch area without changing its size', async () => {
  const { rerender } = await render(<Button style={{ minHeight: 40 }}>Save</Button>, { wrapper: LightTheme });
  const button = () => screen.getByRole('button', { name: 'Save' });
  expect(button().props.hitSlop).toEqual({ top: 2, bottom: 2 });
  expect(StyleSheet.flatten(button().props.style).minHeight).toBe(40);

  await rerender(<Button>Save</Button>);
  expect(button().props.hitSlop).toBeUndefined();

  await rerender(<Button style={{ minHeight: 40 }} hitSlop={10}>Save</Button>);
  expect(button().props.hitSlop).toBe(10);
});

test('a Button narrower than 44 also grows its touch area sideways', async () => {
  await render(<Button style={{ minHeight: 28, minWidth: 28 }}>+</Button>, { wrapper: LightTheme });
  expect(screen.getByRole('button', { name: '+' }).props.hitSlop).toEqual({ top: 8, bottom: 8, left: 8, right: 8 });
});

test('TextInput forwards Native props, ref, controlled value and original event payloads', async () => {
  const ref = createRef();
  const changes = jest.fn();
  const focus = jest.fn();
  const blur = jest.fn();
  const field = (value) => (
    <TextInput ref={ref} label="Password" value={value} onChangeText={changes} required
      error helperText="Check the password." keyboardType="email-address" secureTextEntry
      onFocus={focus} onBlur={blur} style={[{ fontSize: 19 }]} />
  );
  const { rerender } = await render(field('old'), { wrapper: LightTheme });
  const input = screen.getByLabelText('Password');
  expect(input.props).toMatchObject({ value: 'old', keyboardType: 'email-address', secureTextEntry: true });
  expect(input.props.accessibilityHint).toBe('Check the password.');
  expect(StyleSheet.flatten(input.props.style).fontSize).toBe(19);
  expect(typeof ref.current.focus).toBe('function');
  expect(typeof ref.current.clear).toBe('function');
  ref.current.focus();
  ref.current.clear();
  expect(ref.current.focus).toHaveBeenCalledTimes(1);
  expect(ref.current.clear).toHaveBeenCalledTimes(1);

  const event = { nativeEvent: { target: 1 } };
  await fireEvent(input, 'focus', event);
  expect(StyleSheet.flatten(input.parent.props.style)).toMatchObject({
    borderWidth: 2, borderColor: 'rgb(166, 20, 41)',
  });
  await fireEvent.changeText(input, 'new');
  await fireEvent(input, 'blur', event);
  expect(focus).toHaveBeenCalledTimes(1);
  expect(focus).toHaveBeenCalledWith(event);
  expect(blur).toHaveBeenCalledTimes(1);
  expect(blur).toHaveBeenCalledWith(event);
  expect(changes).toHaveBeenCalledWith('new');
  expect(screen.getByLabelText('Password').props.value).toBe('old');
  await rerender(field('new'));
  expect(screen.getByLabelText('Password').props.value).toBe('new');
});

test('named theme and size choices reach the same Native Button', async () => {
  const control = (mode) => (
    <DesignSystemProvider mode={mode}>
      <Button size="large">Apply</Button>
    </DesignSystemProvider>
  );
  const { rerender } = await render(control('studioLight'));
  const style = () => StyleSheet.flatten(screen.getByRole('button', { name: 'Apply' }).props.style);
  expect(style()).toMatchObject({ minHeight: 48, backgroundColor: 'rgb(84, 46, 163)' });
  await rerender(control('light'));
  expect(style()).toMatchObject({ minHeight: 48, backgroundColor: 'rgb(27, 66, 166)' });
});

test('Native multiline and uncontrolled props are retained and read-only differs from disabled', async () => {
  const changes = jest.fn();
  const { rerender } = await render(
    <TextInput label="Notes" appearance="plain" readOnly defaultValue="Initial" multiline
      numberOfLines={3} underlineColorAndroid="green" onChangeText={changes} />,
    { wrapper: LightTheme },
  );
  const input = screen.getByLabelText('Notes');
  expect(input.props).toMatchObject({ readOnly: true, defaultValue: 'Initial', multiline: true, underlineColorAndroid: 'green' });
  expect(input.props.value).toBeUndefined();
  expect(input.props.accessibilityState.disabled).toBe(false);
  expect(StyleSheet.flatten(input.parent.props.style).borderWidth).toBeUndefined();

  await rerender(<TextInput label="Notes" disabled readOnly={false} editable />);
  expect(screen.getByLabelText('Notes').props).toMatchObject({ readOnly: true, editable: false });
  expect(screen.getByLabelText('Notes').props.accessibilityState.disabled).toBe(true);
});
