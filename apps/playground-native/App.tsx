import { useEffect, useRef, useState } from 'react';
import { StyleSheet, type TextInput as NativeTextInput } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  Button, Checkbox, DesignSystemProvider, Divider, HorizontalStack, IconButton, Image, Pressable, Radio,
  ScrollView, SearchInput, Spacer, Stack, Switch, Text, TextInput, VerticalStack, View,
  useDesignSystem, useDesignTokens, useDesignViewport,
} from '@design-system/native';
import visualFixtures from '@design-system/visual-fixtures';

const { ids } = visualFixtures;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const swatch = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGOQdloWoreYAUIBABwkBFHO+wl9AAAAAElFTkSuQmCC' };
const games = [
  { name: 'Ember Run', detail: 'High score · 2,450', archived: false },
  { name: 'Moon Circuit', detail: 'Last played yesterday', archived: false },
  { name: 'Copper Quest', detail: 'High score · 1,820', archived: false },
  { name: 'Pixel Harbor', detail: 'Archived game', archived: true },
];

function PlayerPass({ borderColor }: { borderColor?: string }) {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState<{ player: string; email: string; updates: boolean } | null>(null);
  const [player, setPlayer] = useState('');
  const [invite, setInvite] = useState('');
  const [invites, setInvites] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const emailInput = useRef<NativeTextInput>(null);
  const validEmail = emailPattern.test(email.trim());
  const error = email.length > 0 && !validEmail;
  const canIssuePass = Boolean(player.trim() && validEmail);
  const inviteAddress = invite.trim().toLowerCase();

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setPass({ player: player.trim(), email: email.trim(), updates: notifications });
      setLoading(false);
    }, 650);
    return () => clearTimeout(timer);
  }, [loading, player, email, notifications]);

  return (
    <View appearance="surface" style={[styles.gameCard, { borderColor }]}>
      <VerticalStack>
        <Text accessibilityRole="header">Player pass</Text>
        <Text>Register for the club and keep your receipt details handy.</Text>
        <TextInput label="Player name" value={player} onChangeText={setPlayer} required disabled={loading} />
        <TextInput testID={ids.invalidInput} ref={emailInput} label="Receipt email" value={email} onChangeText={setEmail}
          autoCapitalize="none" keyboardType="email-address" disabled={loading}
          error={error} required helperText={error ? 'Enter a valid email address.' : undefined} />
        <HorizontalStack style={[styles.controlHeader, styles.wrap]}>
          <Text>Arcade news</Text>
          <Switch accessibilityLabel="Arcade news" value={notifications} onValueChange={setNotifications} disabled={loading} />
        </HorizontalStack>
        <Button testID={ids.primaryButton} loading={loading} disabled={!canIssuePass} onPress={() => setLoading(true)}
          style={({ pressed }) => [styles.save, pressed && styles.pressed]}>{loading ? 'Issuing pass' : 'Issue player pass'}</Button>
        <Button testID={ids.outlinedButton} appearance="outline" disabled={loading}
          onPress={() => { setEmail(''); emailInput.current?.focus(); }}>Change receipt email</Button>
        {pass && (
          <VerticalStack>
            <Text accessibilityLiveRegion="polite">Pass issued for {pass.player}. Arcade news {pass.updates ? 'on' : 'off'}.</Text>
            <TextInput label="Pass receipt address" value={pass.email} readOnly />
          </VerticalStack>
        )}
        <Divider />
        <Text accessibilityRole="header">Invite a teammate</Text>
        <TextInput testID={ids.focusInput} label="Teammate email" value={invite} onChangeText={setInvite}
          keyboardType="email-address" autoCapitalize="none" disabled={!pass} />
        <Button testID={ids.disabledButton} appearance="outline"
          disabled={!pass || !emailPattern.test(inviteAddress) || invites.includes(inviteAddress)}
          onPress={() => { setInvites((current) => [...current, inviteAddress]); setInvite(''); }}>
          Add to invite list
        </Button>
        {!pass && <Text>Issue your pass to invite a teammate.</Text>}
        {invites.length > 0 && (
          <Stack accessibilityLiveRegion="polite">
            <Text accessibilityRole="header">Pending invites</Text>
            {invites.map((address) => <Text key={address}>{address}</Text>)}
          </Stack>
        )}
      </VerticalStack>
    </View>
  );
}

function SavedGames({ borderColor }: { borderColor?: string }) {
  const [archived, setArchived] = useState(false);
  const [layout, setLayout] = useState<'list' | 'grid'>('list');
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const visibleGames = games.filter((game) => {
    const matchesQuery = game.name.toLowerCase().includes(search);
    return matchesQuery && (archived || !game.archived);
  });

  return (
    <>
      <HorizontalStack style={styles.controlHeader}>
        <Text accessibilityRole="header">Find a saved game</Text>
        <IconButton accessibilityLabel="Reset game filters" appearance="outline"
          icon={(color) => <Text style={{ color }}>↺</Text>}
          onPress={() => {
            setArchived(false);
            setLayout('list');
            setQuery('');
          }} />
      </HorizontalStack>
      <SearchInput label="Search games" placeholder="Find a title" value={query} onChangeText={setQuery} />
      <Checkbox label="Include archived games" checked={archived} onCheckedChange={setArchived} />
      <HorizontalStack accessibilityRole="radiogroup" accessibilityLabel="Game layout" style={styles.wrap}>
        <Radio label="List" selected={layout === 'list'} onSelect={() => setLayout('list')} />
        <Radio label="Grid" selected={layout === 'grid'} onSelect={() => setLayout('grid')} />
      </HorizontalStack>
      <Text accessibilityRole="header">Saved games</Text>
      {visibleGames.length > 0 ? (
        <HorizontalStack style={[styles.gameItems, layout === 'grid' && styles.gameGrid]}>
          {visibleGames.map((game) => (
            <View key={game.name} appearance="surface" style={[styles.gameCard, { borderColor }, layout === 'grid' && styles.gridCard]}>
              <Text>{game.name}</Text>
              <Text variant="eyebrow">{game.detail}</Text>
            </View>
          ))}
        </HorizontalStack>
      ) : (
        <Text>No saved games match “{query}”.</Text>
      )}
    </>
  );
}

function Preview() {
  const { mode, setMode, theme } = useDesignSystem();
  const { width, fontScale } = useDesignViewport();
  const tokens = useDesignTokens();
  const surface = tokens['semantic.color.surface'];
  const border = tokens['semantic.color.border'];
  const backgroundColor = surface?.type === 'color' ? surface.value : undefined;
  const borderColor = border?.type === 'color' ? border.value : undefined;
  return (
    <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={[styles.safeArea, { backgroundColor }]}>
      <ScrollView appearance="padded" style={{ backgroundColor }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <VerticalStack>
          <View appearance="surface">
            <HorizontalStack style={styles.preview}>
              <Image source={swatch} appearance="rounded" style={styles.swatch} accessibilityLabel="Ember Arcade club emblem" />
              <Stack style={styles.caption}>
                <Text accessibilityRole="header">Ember Arcade</Text>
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
          <PlayerPass borderColor={borderColor} />
          <Spacer />
          <SavedGames borderColor={borderColor} />
        </VerticalStack>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return <DesignSystemProvider defaultMode="system"><SafeAreaProvider><Preview /></SafeAreaProvider></DesignSystemProvider>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'center' },
  preview: { alignItems: 'center' },
  swatch: { width: 44, height: 44 },
  caption: { flexShrink: 1 },
  wrap: { flexWrap: 'wrap' },
  mode: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  save: { alignSelf: 'stretch' },
  pressed: { opacity: 0.85 },
  controlHeader: { alignItems: 'center', justifyContent: 'space-between' },
  gameItems: { flexDirection: 'column', gap: 10 },
  gameGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  gameCard: { borderWidth: 2, padding: 12, gap: 4 },
  gridCard: { width: '47%' },
});
