import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { StyledEngineProvider, styled, useTheme } from '@mui/material/styles';
import { DesignSystemProvider, useDesignSystem, useDesignTokens, type DesignSystemMode } from '@design-system/web';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import visualFixtures from '@design-system/visual-fixtures';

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
  const [count, setCount] = useState(0);
  return (
    <Main>
      <Stack spacing={2}>
        <Typography variant="eyebrow">Web adapter</Typography>
        <Typography component="h1" variant="h4">Design system Web playground</Typography>
        <label>
          Theme{' '}
          <select value={mode} onChange={(event) => setMode(event.currentTarget.value as DesignSystemMode)}>
            <option value="system">System</option>
            {modes.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <output aria-label="Active theme">{resolvedMode}</output>
        <TextField id="email" data-testid={ids.invalidInput} label="Email" required error helperText="Enter a valid email."
          slotProps={{ htmlInput: { type: 'email', autoComplete: 'email' } }} />
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Button data-testid={ids.primaryButton} onClick={() => setCount((value) => value + 1)}>Save</Button>
          <Button variant="contained" color="secondary">Secondary</Button>
          <Button variant="outlined" sx={{ borderRadius: '20px' }}>Custom radius</Button>
          <Button loading>Saving</Button>
        </Stack>
        <div>Save count <output aria-label="Save count">{count}</output></div>
        <output aria-label="Theme token access">
          {theme.spacing(2)} · {theme.designSystem && tokens['semantic.color.action'] ? 'tokens available' : 'no tokens'}
        </output>
        <Stack direction="row" spacing={1}>
          <Button data-testid={ids.disabledButton} disabled>Unavailable</Button>
          <Button data-testid={ids.outlinedButton} variant="outlined">Outline</Button>
        </Stack>
        <TextField id="focus-email" data-testid={ids.focusInput} label="Contact email" />
        <Paper elevation={2} sx={(theme) => ({ bgcolor: 'background.paper', borderRadius: `${theme.shape.borderRadius}px`, p: 2 })}>
          <Typography variant="body1">Surface and elevation</Typography>
          <Typography variant="body2" color="text.secondary">Spacing and radius follow the active theme.</Typography>
        </Paper>
      </Stack>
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
