import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { StyledEngineProvider, styled, useTheme } from '@mui/material/styles';
import { DesignSystemProvider, useDesignSystem, useDesignTokens, type DesignSystemMode } from '@design-system/web';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import visualFixtures from '@design-system/visual-fixtures';
import { ArcadeFeatures } from './ArcadeFeatures';

const { ids } = visualFixtures;

const Main = styled('main')(({ theme }) => ({
  maxWidth: '40rem',
  marginInline: 'auto',
  padding: theme.spacing(2),
  [theme.breakpoints.up('tablet')]: { padding: theme.spacing(3) },
}));

function Demonstration() {
  const { mode, resolvedMode, modes, setMode } = useDesignSystem();
  const theme = useTheme();
  const tokens = useDesignTokens();
  const [email, setEmail] = useState('player@');
  const [contact, setContact] = useState('');
  const [draft, setDraft] = useState({ email: '', contact: '' });
  const [count, setCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [published, setPublished] = useState('');
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  useEffect(() => {
    document.documentElement.removeAttribute('data-arcade-scheme');
  }, []);

  useEffect(() => {
    if (!saving) return;
    const timer = window.setTimeout(() => {
      setPublished(email.trim());
      setSaving(false);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [email, saving]);

  return (
    <Main>
      <Stack spacing={2}>
        <Typography component="h1" variant="h4">Design system Web playground</Typography>
        <FormControl size="small" sx={{ maxWidth: '16rem' }}>
          <InputLabel htmlFor="theme-mode">Theme</InputLabel>
          <Select<DesignSystemMode> native inputProps={{ id: 'theme-mode' }} value={mode} label="Theme"
            onChange={(event) => setMode(event.target.value as DesignSystemMode)}>
            <option value="system">System</option>
            {modes.map((name) => <option key={name} value={name}>{name}</option>)}
          </Select>
        </FormControl>
        <output aria-label="Active theme">{resolvedMode}</output>
        <Typography component="h2" variant="h6">Club contact details</Typography>
        <TextField id="email" data-testid={ids.invalidInput} label="Email" required error={!validEmail}
          helperText={validEmail ? undefined : 'Enter a valid email.'} value={email}
          onChange={(event) => { setEmail(event.target.value); setPublished(''); }}
          slotProps={{ htmlInput: { type: 'email', autoComplete: 'email', readOnly: saving } }} />
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Button data-testid={ids.primaryButton} onClick={() => {
            setDraft({ email, contact });
            setCount((value) => value + 1);
          }}>Save</Button>
          <Button variant="contained" color="secondary" disabled={saving}
            onClick={() => { setEmail('player@example.org'); setPublished(''); }}>Use sample email</Button>
          <Button variant="outlined" sx={{ borderRadius: '20px' }} disabled={saving}
            onClick={() => { setEmail(draft.email); setContact(draft.contact); setPublished(''); }}>Restore draft</Button>
        </Stack>
        <div>Draft saves <output aria-label="Save count">{count}</output></div>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Button variant="text" data-testid={ids.disabledButton} disabled={!validEmail || saving || published === email.trim()}
            loading={saving} onClick={() => setSaving(true)}>{saving ? 'Saving' : 'Confirm contact'}</Button>
          <Button data-testid={ids.outlinedButton} variant="outlined" disabled={saving}
            onClick={() => { setEmail(''); setContact(''); setPublished(''); }}>Clear details</Button>
        </Stack>
        <TextField id="focus-email" data-testid={ids.focusInput} label="Backup contact email" type="email"
          value={contact} onChange={(event) => setContact(event.target.value)} />
        <Paper elevation={2} sx={(theme) => ({ bgcolor: 'background.paper', borderRadius: `${theme.shape.borderRadius}px`, p: 2 })}>
          <Typography variant="body1" role="status">{published ? `Club notices will go to ${published}.` : 'Confirm your email to receive club notices.'}</Typography>
          <Typography variant="body2" color="text.secondary">Save a draft to keep your changes while entering contact details.</Typography>
        </Paper>
        <output aria-label="Theme token access" hidden>
          {theme.spacing(2)} · {theme.designSystem && tokens['semantic.color.action'] ? 'tokens available' : 'no tokens'}
        </output>
      </Stack>
      <ArcadeFeatures />
    </Main>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing Web playground root element.');
createRoot(root).render(
  <StyledEngineProvider enableCssLayer>
    <DesignSystemProvider defaultMode="system">
      <CssBaseline />
      <Demonstration />
    </DesignSystemProvider>
  </StyledEngineProvider>,
);
