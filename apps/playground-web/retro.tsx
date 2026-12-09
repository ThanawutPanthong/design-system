import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { StyledEngineProvider, alpha, useTheme } from '@mui/material/styles';
import { DesignSystemProvider, useDesignSystem } from '@design-system/web';
import { useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { ArcadeFeatures } from './ArcadeFeatures';

const flame = [
  '......oo....',
  '.....ooy....',
  '.....ooyo...',
  '....ooyyo...',
  '..o.ooyyoo..',
  '..oooyyyyo..',
  '.rooyyyyyo..',
  '.rooyyyyyor.',
  '.rroyyyyyor.',
  '..rroooorr..',
  '...rrrrrr...',
  '....rrrr....',
];

function PixelFlame() {
  const { palette } = useTheme();
  const colors: Partial<Record<string, string>> = { o: palette.primary.main, y: palette.warning.main, r: palette.error.main };
  return (
    <Box aria-hidden="true" sx={{
      width: { xs: 108, sm: 156 },
      aspectRatio: '1',
      display: 'grid',
      gridTemplateColumns: 'repeat(12, 1fr)',
      gridTemplateRows: 'repeat(12, 1fr)',
      bgcolor: 'background.default',
      backgroundImage: `linear-gradient(${alpha(palette.text.primary, 0.1)} 1px, transparent 1px),
        linear-gradient(90deg, ${alpha(palette.text.primary, 0.1)} 1px, transparent 1px)`,
      backgroundSize: 'calc(100% / 12) calc(100% / 12)',
    }}>
      {flame.flatMap((row, y) => [...row].map((pixel, x) => (
        <Box component="span" key={`${x}-${y}`} sx={{ backgroundColor: colors[pixel] }} />
      )))}
    </Box>
  );
}

function Arcade() {
  const { resolvedMode, setMode } = useDesignSystem();
  const [player, setPlayer] = useState('');
  const [missingName, setMissingName] = useState(false);
  const [credits, setCredits] = useState(0);
  const night = resolvedMode === 'dark';

  useEffect(() => {
    document.documentElement.removeAttribute('data-arcade-scheme');
  }, []);

  function insertCoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!player.trim()) {
      setMissingName(true);
      return;
    }
    setCredits((value) => value + 1);
  }

  return (
    <Box component="main" sx={{ maxWidth: 900, mx: 'auto', px: { xs: 2, sm: 4 }, py: { xs: 3, sm: 6 } }}>
      <Stack direction="row" useFlexGap spacing={2}
        sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', pb: 2 }}>
        <Typography variant="h1" sx={(theme) => ({
          [theme.breakpoints.down('sm')]: { fontSize: 'clamp(1.75rem, 8vw, 2.125rem)' },
        })}>Ember Arcade</Typography>
        <Button variant="outlined" size="small" aria-pressed={night}
          onClick={() => setMode(night ? 'light' : 'dark')}>
          Night mode
        </Button>
      </Stack>

      <Box sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 15rem' },
        bgcolor: 'background.paper',
        border: '2px solid',
        borderColor: 'divider',
        boxShadow: 1,
      }}>
        <Stack component="form" noValidate onSubmit={insertCoin} spacing={2} sx={{ p: { xs: 2, sm: 4 }, justifyContent: 'center' }}>
          <Typography component="h2" variant="body1" sx={{ fontSize: 22 }}>Insert a coin</Typography>
          <TextField
            label="Player name"
            id="arcade-player"
            value={player}
            required
            error={missingName}
            helperText={missingName ? 'Enter a player name to add a credit.' : undefined}
            autoComplete="nickname"
            onChange={(event) => {
              setPlayer(event.target.value);
              if (event.target.value.trim()) setMissingName(false);
            }}
          />
          <Stack direction="row" useFlexGap spacing={2} sx={{ flexWrap: 'wrap' }}>
            <Button type="submit" variant="contained">Add credit</Button>
            <Button variant="outlined" disabled={credits === 0} onClick={() => setCredits(0)}>Reset</Button>
          </Stack>
        </Stack>

        <Stack component="section" aria-label="Scoreboard" spacing={1}
          sx={(theme) => ({
            alignItems: 'center',
            justifyContent: 'center',
            p: { xs: 2, sm: 3 },
            bgcolor: 'background.default',
            borderTop: `2px solid ${theme.palette.divider}`,
            [theme.breakpoints.up('sm')]: { borderTop: 0, borderLeft: `2px solid ${theme.palette.divider}` },
          })}>
          <PixelFlame />
          <Typography variant="body1">Credits</Typography>
          <Typography component="output" aria-label="Credits" aria-live="polite"
            sx={{ color: 'primary.main', fontSize: 40, lineHeight: 1, fontWeight: 900 }}>
            {String(credits).padStart(2, '0')}
          </Typography>
        </Stack>
      </Box>
      <ArcadeFeatures />
    </Box>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing arcade playground root.');
createRoot(root).render(
  <StyledEngineProvider enableCssLayer>
    <DesignSystemProvider>
      <CssBaseline />
      <Arcade />
    </DesignSystemProvider>
  </StyledEngineProvider>,
);
