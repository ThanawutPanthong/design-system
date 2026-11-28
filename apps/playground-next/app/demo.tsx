'use client';

import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';
import { useDesignSystem, type DesignSystemMode } from '@design-system/web';
import { useState } from 'react';
import visualFixtures from '@design-system/visual-fixtures';

const { ids } = visualFixtures;

const Main = styled('main')(({ theme }) => ({
  maxWidth: '40rem',
  marginInline: 'auto',
  padding: theme.spacing(2),
  [theme.breakpoints.up('tablet')]: { padding: theme.spacing(3) },
}));

export default function Demonstration() {
  const { mode, resolvedMode, modes, setMode } = useDesignSystem();
  const [count, setCount] = useState(0);
  return (
    <Main>
      <Stack spacing={2}>
        <Typography variant="eyebrow">Web adapter</Typography>
        <Typography component="h1" variant="h4">Design system Next.js playground</Typography>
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
          <Button variant="outlined" sx={{ borderRadius: '20px' }}>Custom radius</Button>
          <Button loading>Saving</Button>
        </Stack>
        <div>Save count <output aria-label="Save count">{count}</output></div>
        <Stack direction="row" spacing={1}>
          <Button data-testid={ids.disabledButton} disabled>Unavailable</Button>
          <Button data-testid={ids.outlinedButton} variant="outlined">Outline</Button>
        </Stack>
        <TextField id="focus-email" data-testid={ids.focusInput} label="Contact email" />
      </Stack>
    </Main>
  );
}
