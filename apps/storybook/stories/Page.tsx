import Box from '@mui/material/Box';
import CssBaseline from '@mui/material/CssBaseline';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

// A page to read. CssBaseline gives plain tables and links the theme's font.
export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <CssBaseline />
      <Typography variant="h4" component="h1" gutterBottom>{title}</Typography>
      {children}
    </>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <Box sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>{children}</Box>;
}

export function FontNote() {
  return (
    <Note>
      <Typography>
        This site does not include the BBL Sans font files, so it uses a fallback font unless BBL Sans is installed on your computer. Text width and letter shapes can differ from Figma.
      </Typography>
    </Note>
  );
}
