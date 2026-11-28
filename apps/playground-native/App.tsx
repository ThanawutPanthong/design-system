import { useRef, useState } from 'react';
import { StyleSheet, type TextInput as NativeTextInput } from 'react-native';
import {
  Button, DesignSystemProvider, Divider, HorizontalStack, Image, Pressable, ScrollView, Spacer, Stack, Text, TextInput,
  VerticalStack, View, useDesignSystem, useDesignTokens, useDesignViewport,
} from '@design-system/native';
import visualFixtures from '@design-system/visual-fixtures';

const { ids } = visualFixtures;
const swatch = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGOQdloWoreYAUIBABwkBFHO+wl9AAAAAElFTkSuQmCC' };

function Preview() {
  const { mode, setMode, theme } = useDesignSystem();
  const { width, fontScale } = useDesignViewport();
  const surface = useDesignTokens()['semantic.color.surface'];
  const [value, setValue] = useState('');
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const emailInput = useRef<NativeTextInput>(null);
  const error = value.length > 0 && !value.includes('@');
  const backgroundColor = surface?.type === 'color' ? surface.value : undefined;

  return (
    <ScrollView appearance="padded" style={{ backgroundColor }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <VerticalStack>
        <View appearance="surface">
          <HorizontalStack style={styles.preview}>
            <Image source={swatch} appearance="rounded" style={styles.swatch} accessibilityLabel="Blue and purple sample image" />
            <Stack style={styles.caption}>
              <Text accessibilityRole="header">Native components playground</Text>
              <Text variant="eyebrow">{theme.platform} · {theme.name} · {Math.round(width)} dp · font scale {fontScale}</Text>
            </Stack>
          </HorizontalStack>
        </View>
        <HorizontalStack style={styles.wrap}>
          {(['system', 'light', 'dark'] as const).map((option) => (
            <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === option }}
              onPress={() => setMode(option)} key={option} style={styles.mode}>
              <Text>{option}</Text>
            </Pressable>
          ))}
        </HorizontalStack>
        <Divider />
        <TextInput testID={ids.invalidInput} ref={emailInput} label="Email" value={value} onChangeText={setValue} autoCapitalize="none" keyboardType="email-address"
          error={error} required helperText={error ? 'Enter a valid email address.' : undefined} />
        <HorizontalStack style={styles.wrap}>
          <Button appearance="outline" onPress={() => emailInput.current?.focus()}>Focus email</Button>
          <Button appearance="outline" onPress={() => { emailInput.current?.clear(); setValue(''); }}>Clear email</Button>
        </HorizontalStack>
        <TextInput label="Read-only email" value="reader@example.org" readOnly />
        <TextInput label="Disabled email" value="disabled@example.org" disabled />
        <Button testID={ids.primaryButton} loading={loading} onPress={() => setCount((total) => total + 1)}
          style={({ pressed }) => [styles.save, pressed && styles.pressed]}>Save</Button>
        <Button appearance="outline" onPress={() => setLoading((current) => !current)}>
          {loading ? 'Clear loading' : 'Show loading'}
        </Button>
        <Text>Save count {count}</Text>
        <HorizontalStack style={styles.wrap}>
          <Button testID={ids.disabledButton} disabled>Unavailable</Button>
          <Button testID={ids.outlinedButton} appearance="outline">Outline</Button>
        </HorizontalStack>
        <Spacer />
        <TextInput testID={ids.focusInput} label="Contact email" keyboardType="email-address" />
      </VerticalStack>
    </ScrollView>
  );
}

export default function App() {
  return <DesignSystemProvider defaultMode="system"><Preview /></DesignSystemProvider>;
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center' },
  preview: { alignItems: 'center' },
  swatch: { width: 44, height: 44 },
  caption: { flexShrink: 1 },
  wrap: { flexWrap: 'wrap' },
  mode: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  save: { alignSelf: 'stretch' },
  pressed: { opacity: 0.85 },
});
