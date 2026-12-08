import { createRef } from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  DesignSystemProvider, Divider, HorizontalStack, Image, Pressable, ScrollView, Spacer,
  Stack, Text, VerticalStack, View,
} from '../src/index';

function Theme({ children }) {
  return <DesignSystemProvider mode="light">{children}</DesignSystemProvider>;
}

function styleOf(id) {
  return StyleSheet.flatten(screen.getByTestId(id).props.style);
}

test('View and Text expose native refs, theme variants and caller styles', async () => {
  const ref = createRef();
  const textRef = createRef();
  const scene = (mode) => (
    <DesignSystemProvider mode={mode}>
      <View testID="surface" ref={ref} appearance="surface" style={[{ borderRadius: 20 }]}>
        <Text ref={textRef} testID="label" variant="eyebrow" numberOfLines={1} allowFontScaling>Profile</Text>
      </View>
    </DesignSystemProvider>
  );
  const { rerender } = await render(scene('light'));
  expect(styleOf('surface')).toMatchObject({ backgroundColor: 'rgb(255, 255, 255)', borderRadius: 20 });
  expect(styleOf('label')).toMatchObject({ color: 'rgb(18, 23, 41)', fontSize: 14 });
  expect(screen.getByTestId('label').props).toMatchObject({ numberOfLines: 1, allowFontScaling: true });
  expect(ref.current).not.toBeNull();
  expect(textRef.current).not.toBeNull();
  await rerender(scene('dark'));
  expect(styleOf('surface').backgroundColor).toBe('rgb(18, 23, 41)');
  expect(styleOf('label').color).toBe('rgb(245, 247, 252)');
});

test('Pressable keeps Native callback and style state and blocks disabled activation', async () => {
  const pressed = jest.fn();
  const longPressed = jest.fn();
  const consumerStyle = jest.fn(({ pressed }) => [{ borderRadius: pressed ? 16 : 8 }]);
  const control = (disabled) => (
    <Pressable testID="target" accessibilityRole="button" testOnly_pressed
      onPress={pressed} onLongPress={longPressed} disabled={disabled} style={consumerStyle}>
      <Text>Open</Text>
    </Pressable>
  );
  const { rerender } = await render(control(false), { wrapper: Theme });
  expect(consumerStyle).toHaveBeenCalledWith({ pressed: true });
  expect(styleOf('target')).toMatchObject({ opacity: 0.78, borderRadius: 16 });
  const event = { nativeEvent: { pageX: 9 } };
  await fireEvent.press(screen.getByTestId('target'), event);
  await fireEvent(screen.getByTestId('target'), 'longPress', event);
  expect(pressed).toHaveBeenCalledTimes(1);
  expect(pressed).toHaveBeenCalledWith(expect.objectContaining({
    nativeEvent: expect.objectContaining(event.nativeEvent),
  }));
  expect(longPressed).toHaveBeenCalledTimes(1);

  await rerender(control(true));
  expect(screen.getByTestId('target')).toBeDisabled();
  expect(styleOf('target').opacity).toBe(0.58);
  await fireEvent.press(screen.getByTestId('target'));
  await fireEvent(screen.getByTestId('target'), 'longPress');
  expect(pressed).toHaveBeenCalledTimes(1);
  expect(longPressed).toHaveBeenCalledTimes(1);
});

test('Image preserves original props and composes the image slot before caller styles', async () => {
  const load = jest.fn();
  await render(
    <Image testID="image" appearance="rounded" source={{ uri: 'https://example.invalid/photo.png' }}
      resizeMode="cover" accessibilityLabel="Example photo" onLoad={load} style={[{ height: 48, width: 48 }]} />,
    { wrapper: Theme },
  );
  const image = screen.getByTestId('image');
  expect(image.props).toMatchObject({ resizeMode: 'cover', accessibilityLabel: 'Example photo' });
  expect(styleOf('image')).toMatchObject({ borderRadius: 8, height: 48, width: 48 });
  const event = { nativeEvent: { source: { height: 48, width: 48 } } };
  await fireEvent(image, 'load', event);
  expect(load).toHaveBeenCalledWith(event);
});

test('ScrollView distinguishes container and content styles and keeps scrolling props and events', async () => {
  const onScroll = jest.fn();
  const ref = createRef();
  await render(
    <ScrollView testID="viewport" ref={ref} appearance="padded" keyboardShouldPersistTaps="handled"
      onScroll={onScroll} style={{ margin: 4 }} contentContainerStyle={[{ paddingBottom: 24 }]}>
      <Text testID="scroll-child">Details</Text>
    </ScrollView>,
    { wrapper: Theme },
  );
  const viewport = screen.getByTestId('viewport');
  expect(styleOf('viewport').margin).toBe(4);
  expect(StyleSheet.flatten(viewport.props.contentContainerStyle)).toMatchObject({ padding: 16, paddingBottom: 24 });
  expect(viewport.props.keyboardShouldPersistTaps).toBe('handled');
  expect(typeof ref.current.scrollTo).toBe('function');
  const event = { nativeEvent: { contentOffset: { x: 0, y: 15 } } };
  await fireEvent.scroll(viewport, event);
  expect(onScroll).toHaveBeenCalledTimes(1);
  expect(onScroll).toHaveBeenCalledWith(expect.objectContaining({
    nativeEvent: expect.objectContaining(event.nativeEvent),
  }));
});

test('layout helpers use token gaps and extents with both axes and style overrides', async () => {
  await render(
    <Stack testID="stack" style={{ gap: 13 }}>
      <HorizontalStack testID="row">
        <Spacer testID="space-x" axis="horizontal" size="large" />
        <Divider testID="line-y" axis="vertical" />
      </HorizontalStack>
      <VerticalStack testID="column">
        <Spacer testID="space-y" size="medium" style={{ height: 18 }} />
        <Divider testID="line-x" />
      </VerticalStack>
    </Stack>,
    { wrapper: Theme },
  );
  expect(styleOf('stack')).toMatchObject({ flexDirection: 'column', gap: 13 });
  expect(styleOf('row')).toMatchObject({ flexDirection: 'row', gap: 8 });
  expect(styleOf('column')).toMatchObject({ flexDirection: 'column', gap: 8 });
  expect(styleOf('space-x')).toMatchObject({ width: 24, flexShrink: 0 });
  expect(styleOf('space-y')).toMatchObject({ height: 18, flexShrink: 0 });
  expect(styleOf('line-y')).toMatchObject({ width: 1, backgroundColor: 'rgb(77, 92, 115)' });
  expect(styleOf('line-x')).toMatchObject({ height: 1, backgroundColor: 'rgb(77, 92, 115)' });
  expect(screen.getByTestId('line-x').props.accessible).toBe(false);
});
