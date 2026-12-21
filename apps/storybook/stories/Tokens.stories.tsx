import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getDesignSystemTheme, useDesignSystem, type NamedMode } from '@design-system/web';
import preview from '../.storybook/preview';
import { FontNote, Page } from './Page';
import { tokenCss, tokenGroups, typographyCss, type TokenGroup } from './showcase';

const meta = preview.meta({
  title: 'Tokens',
  // A page to read, not a component, so it has no props table.
  tags: ['!autodocs'],
});

function TokenPreview({ kind, name, value }: { kind: TokenGroup['kind']; name: string; value: unknown }) {
  const css = tokenCss(value);
  if (name.startsWith('radius.')) return <Box sx={{ width: 32, height: 32, bgcolor: 'primary.main', borderRadius: css }} />;
  if (kind === 'color') return <Box sx={{ width: 32, height: 32, flexShrink: 0, border: 1, borderColor: 'divider', bgcolor: css }} />;
  if (kind === 'typography') return <Box sx={typographyCss(value)}>ตัวอย่าง Sample</Box>;
  if (kind === 'shadow') return <Box sx={{ width: 64, height: 32, bgcolor: 'background.paper', boxShadow: css }} />;
  return <Box sx={{ width: css, height: 12, bgcolor: 'primary.main' }} />;
}

function tokenText(kind: TokenGroup['kind'], value: unknown): string {
  return kind === 'typography' ? Object.values(typographyCss(value) ?? {}).join(' · ') : tokenCss(value) ?? '';
}

const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

function tokensOf(mode: NamedMode) {
  const tokens = getDesignSystemTheme(mode).designSystem?.tokenValues;
  if (!tokens) throw new Error(`The Web theme of the ${mode} mode has no Token values.`);
  return tokens;
}

function TokensPage() {
  // Each Theme mode's values come from the compiled Web theme the SDK ships, so the table cannot drift from it.
  // Light first, as designers read it in Figma.
  const names = [...useDesignSystem().modes].sort((a, b) => Number(b === 'light') - Number(a === 'light'));
  const modes = names.map((name) => ({ name, tokens: tokensOf(name) }));
  const groups = tokenGroups(modes);
  return (
    <Page title="Tokens">
      <FontNote />
      {groups.map((group) => (
        <Box key={group.title} component="section" sx={{ mb: 4, overflowX: 'auto' }}>
          <Typography variant="h6" component="h2" gutterBottom>{`${group.title} (${group.rows.length})`}</Typography>
          <Box component="table" sx={{ borderCollapse: 'collapse', '& td, & th': { borderBottom: 1, borderColor: 'divider', p: 1, textAlign: 'left', verticalAlign: 'middle' } }}>
            <thead><tr><th>Token</th>{modes.map((mode) => <th key={mode.name}>{capitalize(mode.name)}</th>)}</tr></thead>
            <tbody>
              {group.rows.map((row) => (
                <tr key={row.path}>
                  <th scope="row"><Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{row.name}</Typography></th>
                  {row.values.map((value, index) => (
                    <td key={modes[index]?.name}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <TokenPreview kind={group.kind} name={row.name} value={value} />
                        <Typography variant="caption">{tokenText(group.kind, value)}</Typography>
                      </Stack>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Box>
        </Box>
      ))}
    </Page>
  );
}

export const Tokens = meta.story({ render: () => <TokensPage /> });
