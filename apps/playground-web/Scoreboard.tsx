import {
  Backdrop, Box, Button, ButtonBase, GlobalStyles, Grow, Icon, LinearProgress, List, ListItem,
  ListItemAvatar, ListItemButton, ListItemIcon, ListItemSecondaryAction, ListItemText, ListSubheader,
  Menu, MenuItem, MenuList, Modal, NoSsr, Paper, Popover, Portal, ScopedCssBaseline, SpeedDial,
  SpeedDialAction, SpeedDialIcon, Stack, SwipeableDrawer, Table, TableBody, TableCell, TableContainer,
  TableFooter, TableHead, TablePagination, TablePaginationActions, TableRow, TableSortLabel,
  Typography, Unstable_TrapFocus, Zoom, Avatar,
} from '@mui/material';
import { useEffect, useState, type MouseEvent } from 'react';

const scores = [
  { player: 'Mina', game: 'Ember Run', score: 2450 },
  { player: 'Kai', game: 'Moon Circuit', score: 2100 },
  { player: 'Jules', game: 'Copper Quest', score: 1820 },
  { player: 'Ada', game: 'Pixel Harbor', score: 1200 },
];

export function Scoreboard() {
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(2);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [rules, setRules] = useState(false);
  const [sync, setSync] = useState(false);
  const [synced, setSynced] = useState(false);
  const [score, setScore] = useState<(typeof scores)[number] | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const sorted = [...scores].sort((a, b) => ascending ? a.score - b.score : b.score - a.score);

  useEffect(() => {
    if (!sync) return;
    const timer = window.setTimeout(() => { setSync(false); setSynced(true); }, 650);
    return () => window.clearTimeout(timer);
  }, [sync]);

  function inspect(event: MouseEvent<HTMLElement>, row: (typeof scores)[number]) {
    setScore(row);
    setAnchor(event.currentTarget);
  }

  return (
    <Stack spacing={2}>
      <GlobalStyles styles={{ '@media print': { '[data-score-actions]': { display: 'none' } } }} />
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography component="h3" variant="h6">Club high scores</Typography>
        <Button aria-haspopup="menu" aria-expanded={Boolean(menu)} onClick={(event) => setMenu(event.currentTarget)}>Actions</Button>
        <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
          <MenuItem onClick={() => { setMenu(null); setDrawer(true); }}>Recent runs</MenuItem>
          <MenuItem onClick={() => { setMenu(null); setRules(true); }}>Scoring rules</MenuItem>
          <MenuItem onClick={() => { setMenu(null); setSync(true); }}>Refresh scores</MenuItem>
        </Menu>
      </Stack>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label="Club high scores">
          <TableHead>
            <TableRow>
              <TableCell>Player</TableCell><TableCell>Game</TableCell>
              <TableCell align="right" sortDirection={ascending ? 'asc' : 'desc'}>
                <TableSortLabel active direction={ascending ? 'asc' : 'desc'} onClick={() => { setAscending(!ascending); setPage(0); }}>Score</TableSortLabel>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sorted.slice(page * rowsPerPage, (page + 1) * rowsPerPage).map((row) => (
              <TableRow key={row.player} hover>
                <TableCell component="th" scope="row">
                  <ButtonBase onClick={(event) => inspect(event, row)} aria-label={`View ${row.player}'s run`}
                    sx={{ color: 'primary.main', textDecoration: 'underline', minHeight: 32 }}>{row.player}</ButtonBase>
                </TableCell>
                <TableCell>{row.game}</TableCell><TableCell align="right">{row.score.toLocaleString('en-US')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TablePagination count={scores.length} page={page} rowsPerPage={rowsPerPage} rowsPerPageOptions={[2, 4]}
                ActionsComponent={TablePaginationActions} onPageChange={(_, next) => setPage(next)}
                sx={{
                  '& .MuiTablePagination-toolbar': { px: { xs: 1, sm: 2 }, flexWrap: 'wrap' },
                  '& .MuiTablePagination-spacer': { display: { xs: 'none', sm: 'block' } },
                  '& .MuiTablePagination-input': { ml: 0.5, mr: { xs: 1, sm: 2 } },
                  '& .MuiTablePagination-actions': { ml: 'auto' },
                }}
                onRowsPerPageChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(0); }} />
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>
      <Box data-score-actions sx={{ alignSelf: 'flex-end' }}>
        <SpeedDial ariaLabel="Score shortcuts" icon={<SpeedDialIcon />} direction="left">
          <SpeedDialAction icon={<span aria-hidden="true">↻</span>} slotProps={{ tooltip: { title: 'Refresh scores' } }}
            onClick={() => setSync(true)} />
          <SpeedDialAction icon={<span aria-hidden="true">?</span>} slotProps={{ tooltip: { title: 'Scoring rules' } }}
            onClick={() => setRules(true)} />
        </SpeedDial>
      </Box>
      <SwipeableDrawer open={drawer} anchor="bottom" disableSwipeToOpen onOpen={() => setDrawer(true)} onClose={() => setDrawer(false)}>
        <List sx={{ width: 'min(100%, 40rem)', mx: 'auto' }} subheader={<ListSubheader>Recent runs</ListSubheader>}>
          {scores.map((row) => (
            <ListItem key={row.player} disablePadding>
              <ListItemButton onClick={(event) => inspect(event, row)} sx={{ pr: 9 }}>
                <ListItemAvatar><Avatar>{row.player[0]}</Avatar></ListItemAvatar>
                <ListItemIcon><Icon aria-hidden="true" sx={{ fontFamily: 'inherit' }}>★</Icon></ListItemIcon>
                <ListItemText primary={row.player} secondary={row.game} />
              </ListItemButton>
              <ListItemSecondaryAction sx={{ pointerEvents: 'none' }}>{row.score.toLocaleString('en-US')}</ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
        <MenuList aria-label="Recent runs actions"><MenuItem onClick={() => setDrawer(false)}>Close recent runs</MenuItem></MenuList>
      </SwipeableDrawer>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slots={{ transition: Grow }}>
        <Box sx={{ p: 2 }}>
          <Typography>{score?.player} scored {score?.score.toLocaleString('en-US')} in {score?.game}.</Typography>
          <Button onClick={() => setAnchor(null)}>Close run</Button>
        </Box>
      </Popover>
      <Modal open={rules} onClose={() => setRules(false)} disableAutoFocus disableEnforceFocus disableRestoreFocus>
        <Unstable_TrapFocus open={rules}>
          <Paper role="dialog" aria-modal="true" aria-labelledby="score-rules" sx={{
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            width: 'min(24rem, 90vw)', p: 3,
          }}>
            <ScopedCssBaseline>
              <Typography id="score-rules" component="h2" variant="h6">Scoring rules</Typography>
              <Typography>Only your highest completed run per cabinet counts toward the club board.</Typography>
              <Button onClick={() => setRules(false)}>Close rules</Button>
            </ScopedCssBaseline>
          </Paper>
        </Unstable_TrapFocus>
      </Modal>
      <NoSsr>
        <Portal>
          <Backdrop open={sync} sx={(theme) => ({ zIndex: theme.zIndex.modal, color: 'common.white' })}>
            <Stack role="status" spacing={1}>
              <Typography>Refreshing club scores</Typography>
              <LinearProgress aria-label="Refreshing club scores" />
            </Stack>
          </Backdrop>
        </Portal>
      </NoSsr>
      <Zoom in={synced}><Box role="status">Scores are up to date.</Box></Zoom>
    </Stack>
  );
}
