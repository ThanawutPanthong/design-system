import {
  Accordion, AccordionActions, AccordionDetails, AccordionSummary, Alert, AlertTitle, Autocomplete, Avatar,
  Box, Button, ButtonGroup, Card, CardActionArea, CardActions, CardContent, CardHeader, CardMedia, Chip,
  ClickAwayListener, Collapse, Fab, Grid, IconButton, ImageList, ImageListItem, ImageListItemBar, Link,
  Pagination, PaginationItem, Popper, Rating, Skeleton, Snackbar, SnackbarContent, Stack, SvgIcon, TextField,
  ToggleButton, ToggleButtonGroup, Tooltip,
} from '@mui/material';
import { useEffect, useState, type MouseEvent } from 'react';

const games = [
  { name: 'Ember Run', genre: 'Action', score: 5, art: 'ember' },
  { name: 'Moon Circuit', genre: 'Racing', score: 4, art: 'moon' },
  { name: 'Copper Quest', genre: 'Adventure', score: 4, art: 'copper' },
  { name: 'Pixel Harbor', genre: 'Puzzle', score: 3, art: 'harbor' },
];

function Star() {
  return <SvgIcon><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1z" /></SvgIcon>;
}

export function ArcadeLibrary({ saved, onToggleSaved }: { saved: string[]; onToggleSaved: (game: string) => void }) {
  const [query, setQuery] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);
  const [view, setView] = useState<'cards' | 'posters'>('cards');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<(typeof games)[number] | null>(null);
  const [notice, setNotice] = useState('');
  const [tipAnchor, setTipAnchor] = useState<HTMLElement | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const filtered = games.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!onlySaved || saved.includes(name)));
  const pageCount = Math.ceil(filtered.length / 2);
  const activePage = Math.min(page, pageCount || 1);
  const visible = filtered.slice((activePage - 1) * 2, activePage * 2);

  useEffect(() => {
    if (!refreshing) return;
    const timer = window.setTimeout(() => setRefreshing(false), 650);
    return () => window.clearTimeout(timer);
  }, [refreshing]);

  function save(name: string) {
    onToggleSaved(name);
    setNotice(saved.includes(name) ? `Removed ${name} from saved games.` : `Saved ${name}.`);
  }

  return (
    <Stack spacing={2}>
      <Autocomplete freeSolo options={games.map(({ name }) => name)} inputValue={query}
        onInputChange={(_, input) => { setQuery(input); setPage(1); }}
        renderInput={(params) => <TextField {...params} label="Find a game" />} />
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <ButtonGroup aria-label="Library filter">
          <Button aria-pressed={!onlySaved} onClick={() => { setOnlySaved(false); setPage(1); }}>All games</Button>
          <Button aria-pressed={onlySaved} onClick={() => { setOnlySaved(true); setPage(1); }}>Saved</Button>
        </ButtonGroup>
        <ToggleButtonGroup exclusive value={view} aria-label="Library view" size="small"
          onChange={(_, value: typeof view | null) => { if (value) setView(value); }}>
          <ToggleButton value="cards">Cards</ToggleButton>
          <ToggleButton value="posters">Posters</ToggleButton>
        </ToggleButtonGroup>
        <ClickAwayListener onClickAway={() => setTipAnchor(null)}>
          <Box>
            <IconButton aria-label="About club ratings" aria-expanded={Boolean(tipAnchor)}
              onClick={(event: MouseEvent<HTMLButtonElement>) => setTipAnchor(tipAnchor ? null : event.currentTarget)}>
              <span aria-hidden="true">?</span>
            </IconButton>
            <Popper open={Boolean(tipAnchor)} anchorEl={tipAnchor} placement="bottom-end"
              sx={(theme) => ({ zIndex: theme.zIndex.tooltip })}>
              <Card sx={{ p: 2, maxWidth: 240 }}>Club ratings are out of five stars.</Card>
            </Popper>
          </Box>
        </ClickAwayListener>
      </Stack>
      {refreshing ? <Skeleton variant="rounded" height={220} aria-label="Refreshing game library" /> :
        visible.length === 0 ? (
          <Alert severity="info">
            <AlertTitle>{query.trim() ? 'No matching games' : 'No games saved yet'}</AlertTitle>
            {query.trim() ? 'Try another title or clear the search.' : 'Use the star on any game to save it.'}
          </Alert>
        ) : view === 'cards' ? (
          <Grid container spacing={2}>
            {visible.map((game) => (
              <Grid key={game.name} size={{ xs: 12, sm: 6 }}>
                <Card variant="outlined">
                  <CardActionArea onClick={() => setSelected(game)}>
                    <CardHeader avatar={<Avatar>{game.name[0]}</Avatar>} title={game.name} subheader={game.genre} />
                    <CardMedia component="img" src={`./arcade/${game.art}.svg`} alt="" loading="lazy" decoding="async" sx={{ aspectRatio: '2 / 1' }} />
                    <CardContent>
                      <Rating value={game.score} readOnly size="small" />
                    </CardContent>
                  </CardActionArea>
                  <CardActions>
                    <Chip label={saved.includes(game.name) ? 'Saved' : game.genre} size="small" />
                    <Tooltip title={saved.includes(game.name) ? 'Remove from saved games' : 'Save game'}>
                      <IconButton aria-label={`Save ${game.name}`} aria-pressed={saved.includes(game.name)} onClick={() => save(game.name)}>
                        <Star />
                      </IconButton>
                    </Tooltip>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        ) : (
          <ImageList cols={2} gap={8} sx={{ my: 0 }}>
            {visible.map((game) => (
              <ImageListItem key={game.name}>
                <img src={`./arcade/${game.art}.svg`} alt={`${game.name} poster`} loading="lazy" decoding="async" width={320} height={160} />
                <ImageListItemBar title={game.name} position="below"
                  actionIcon={<IconButton aria-label={`Save ${game.name}`} aria-pressed={saved.includes(game.name)}
                    onClick={() => save(game.name)}><Star /></IconButton>} />
              </ImageListItem>
            ))}
          </ImageList>
        )}
      {pageCount > 1 && <Pagination count={pageCount} page={activePage} onChange={(_, value) => setPage(value)}
        renderItem={(item) => <PaginationItem {...item} shape="rounded" />} />}
      <Collapse in={Boolean(selected)} unmountOnExit>
        {selected && <Accordion defaultExpanded>
          <AccordionSummary expandIcon={<span aria-hidden="true">⌄</span>}>{selected.name} cabinet details</AccordionSummary>
          <AccordionDetails>{selected.genre} cabinet. Club rating {selected.score} out of 5.</AccordionDetails>
          <AccordionActions><Button onClick={() => setSelected(null)}>Close details</Button></AccordionActions>
        </Accordion>}
      </Collapse>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Link component="button" onClick={() => { setOnlySaved(false); setQuery(''); setPage(1); }}>Clear filters</Link>
        <Fab size="small" aria-label="Refresh the game library" disabled={refreshing} onClick={() => setRefreshing(true)}>
          <span aria-hidden="true">↻</span>
        </Fab>
      </Stack>
      <Snackbar open={Boolean(notice)} autoHideDuration={3500} onClose={(_, reason) => {
        if (reason !== 'clickaway') setNotice('');
      }}>
        <SnackbarContent message={notice} action={<Button color="inherit" onClick={() => setNotice('')}>Dismiss</Button>} />
      </Snackbar>
    </Stack>
  );
}
