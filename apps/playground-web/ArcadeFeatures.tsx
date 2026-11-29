import {
  AppBar, Badge, BottomNavigation, BottomNavigationAction, Box, Breadcrumbs, Container, Divider, Drawer,
  Fade, IconButton, Link, Paper, Tab, Tabs, TabScrollButton, Toolbar, Typography,
} from '@mui/material';
import { lazy, Suspense, useId, useState } from 'react';
import { ArcadeLibrary } from './ArcadeLibrary';

const PlayerPass = lazy(() => import('./PlayerPass').then((module) => ({ default: module.PlayerPass })));
const Scoreboard = lazy(() => import('./Scoreboard').then((module) => ({ default: module.Scoreboard })));

const sections = ['Game library', 'Player pass', 'Scoreboard'] as const;

export function ArcadeFeatures() {
  const [section, setSection] = useState(0);
  const [visited, setVisited] = useState([0]);
  const [saved, setSaved] = useState<string[]>([]);
  const [drawer, setDrawer] = useState(false);
  const id = useId();

  function openSection(index: number) {
    setSection(index);
    setVisited((current) => current.includes(index) ? current : [...current, index]);
  }

  function toggleSaved(game: string) {
    setSaved((current) => current.includes(game) ? current.filter((name) => name !== game) : [...current, game]);
  }

  return (
    <Container component="section" disableGutters aria-label="Arcade features" sx={{ py: 3 }}>
      <Paper variant="outlined">
        <AppBar position="static" color="transparent" elevation={0}>
          <Toolbar>
            <Typography component="h2" variant="h5" sx={{ flex: 1 }}>Arcade club</Typography>
            <IconButton aria-label={`Saved games (${saved.length})`} onClick={() => setDrawer(true)}>
              <Badge badgeContent={saved.length} color="primary"><span aria-hidden="true">★</span></Badge>
            </IconButton>
          </Toolbar>
        </AppBar>
        <Divider />
        <Tabs value={section} onChange={(_, value: number) => openSection(value)} variant="scrollable"
          scrollButtons="auto" allowScrollButtonsMobile slots={{ scrollButtons: TabScrollButton }} aria-label="Arcade features">
          {sections.map((label, index) => (
            <Tab key={label} label={label} id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} />
          ))}
        </Tabs>
        <Divider />
        {sections.map((label, index) => (
          <Box key={label} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
            hidden={section !== index} sx={{ p: { xs: 2, sm: 3 } }}>
            <Breadcrumbs aria-label="You are here" sx={{ mb: 2 }}>
              {index === 0 ? <Typography color="text.secondary">Arcade club</Typography>
                : <Link component="button" onClick={() => openSection(0)}>Arcade club</Link>}
              <Typography color="text.primary">{label}</Typography>
            </Breadcrumbs>
            {index === 0 && <ArcadeLibrary saved={saved} onToggleSaved={toggleSaved} />}
            <Suspense fallback={<Typography role="status">Loading {label.toLowerCase()}…</Typography>}>
              {index === 1 && visited.includes(index) && <PlayerPass />}
              {index === 2 && visited.includes(index) && <Scoreboard />}
            </Suspense>
          </Box>
        ))}
        <Divider />
        <BottomNavigation value={section} onChange={(_, value: number) => openSection(value)} showLabels
          component="nav" aria-label="Arcade shortcuts" sx={{ display: { xs: 'flex', sm: 'none' }, minHeight: 48 }}>
          {sections.map((label, index) => (
            <BottomNavigationAction key={label} label={label} icon={<span aria-hidden="true">{['▦', '◇', '▥'][index]}</span>} />
          ))}
        </BottomNavigation>
      </Paper>
      <Drawer anchor="right" open={drawer} onClose={() => setDrawer(false)}>
        <Box sx={{ width: 'min(20rem, 90vw)', p: 3 }}>
          <Typography component="h2" variant="h6">Saved games</Typography>
          <Fade in={drawer}>
            <Box>
              {saved.length ? <ul>{saved.map((game) => <li key={game}>{game}</li>)}</ul>
                : <Typography>Save a game from the library to find it here.</Typography>}
            </Box>
          </Fade>
          <Link component="button" onClick={() => setDrawer(false)}>Back to the arcade</Link>
        </Box>
      </Drawer>
    </Container>
  );
}
