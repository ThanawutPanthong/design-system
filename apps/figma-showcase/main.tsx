/// <reference types="vite/client" />
// Shows the BBL design next to the Figma Design-System file: every token, and every Figma component variant
// beside the SDK rendering. Run with pnpm dev:figma, which compiles the BBL configuration first.
// It is a separate app so the Web playground stays a plain consumer of the published package.

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { DesignSystemProvider, useDesignSystem, useDesignTokens, type DesignSystemMode } from '@design-system/web';
import snapshot from '@ds/tokens/snapshot/components.json';
import mapping from '@ds/tokens/figma-components.json';
import { useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { buildSections, buttonProps, iconButtonProps, tokenCss, typographyCss, type Cell, type Section } from './showcase';

// Saved by pnpm fetch:figma and not committed, so the page says when they are missing.
const imageFiles = import.meta.glob<string>('./node_modules/@ds/tokens/figma/images/*.png', { eager: true, query: '?url', import: 'default' });
const images = new Map(Object.entries(imageFiles).map(([path, url]) => [path.split('/').pop()?.replace('.png', '').replace('-', ':') ?? '', url]));
const sections = buildSections(snapshot, mapping);

function Icon({ size = 16 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" /></svg>;
}

// The icon sizes of the Figma IconButton.
const ICON_SIZE: Readonly<Record<string, number>> = { xsmall: 16, small: 16, medium: 20, large: 24 };

function FigmaImage({ id }: { id: string }) {
  const url = images.get(id);
  const [width, setWidth] = useState<number>();
  if (!url) return <Typography variant="caption" color="text.secondary">No Figma image. Run pnpm fetch:figma.</Typography>;
  // Figma renders at 2x, so the image shows at half its pixel width.
  return <img src={url} alt="" width={width} onLoad={(event) => setWidth(event.currentTarget.naturalWidth / 2)} />;
}

function SdkCell({ cell, recipe }: { cell: Cell; recipe?: string }) {
  if (!cell.sdk || (recipe !== 'button' && recipe !== 'iconButton')) {
    return <Typography variant="caption" sx={{ color: 'text.secondary', border: 1, borderStyle: 'dashed', borderColor: 'divider', p: 1 }}>
      {cell.reason ?? 'No Web rendering yet'}
    </Typography>;
  }
  const icon = cell.icon ? <Icon /> : undefined;
  const { props, hint } = recipe === 'button' ? buttonProps(cell.sdk) : iconButtonProps(cell.sdk);
  return (
    <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
      {/* Figma's MainButton says "Button". */}
      {recipe === 'button'
        ? <Button {...props} startIcon={icon} endIcon={icon}>Button</Button>
        : <IconButton {...props} aria-label="Icon button"><Icon size={ICON_SIZE[cell.sdk.variants?.size ?? 'medium']} /></IconButton>}
      {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    </Stack>
  );
}

function ComponentSection({ section }: { section: Section }) {
  return (
    <Box component="section" id={section.name} sx={{ mb: 6 }}>
      <Typography variant="h5" component="h2" gutterBottom>{section.name}</Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{ borderCollapse: 'collapse', '& td, & th': { border: 1, borderColor: 'divider', p: 1, verticalAlign: 'top' } }}>
          <thead>
            <tr><th />{section.columns.map((column) => <th key={column} colSpan={2}>{column || 'variant'}</th>)}</tr>
            <tr><th />{section.columns.map((column) => [<th key={`${column}-figma`}>Figma</th>, <th key={`${column}-sdk`}>SDK</th>])}</tr>
          </thead>
          <tbody>
            {section.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" style={{ whiteSpace: 'nowrap', textAlign: 'left' }}>{row.label || section.name}</th>
                {section.columns.map((column) => {
                  const cell = row.cells.find((item) => item.state === column);
                  return cell
                    ? [<td key={`${column}-figma`}><FigmaImage id={cell.figmaId} /></td>, <td key={`${column}-sdk`}><SdkCell cell={cell} recipe={section.recipe} /></td>]
                    : [<td key={`${column}-figma`} />, <td key={`${column}-sdk`} />];
                })}
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}

function TokenGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ mb: 4 }}>
      <Typography variant="h6" component="h3" gutterBottom>{title}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 2 }}>{children}</Box>
    </Box>
  );
}

const shortName = (path: string, prefix: string) => path.slice(prefix.length);

function Tokens() {
  const entries: [string, unknown][] = Object.entries(useDesignTokens());
  const pick = (...prefixes: string[]) => entries.filter(([path]) => prefixes.some((prefix) => path.startsWith(prefix)));
  const colors = pick('semantic.semanticColor.', 'component.componentColor.');
  const label = (text: string) => <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{text}</Typography>;
  return (
    <Box component="section" id="tokens" sx={{ mb: 6 }}>
      <Typography variant="h5" component="h2" gutterBottom>Tokens</Typography>
      <TokenGroup title={`Colors (${colors.length})`}>
        {colors.map(([path, value]) => (
          <Stack key={path} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 40, height: 40, flexShrink: 0, border: 1, borderColor: 'divider', bgcolor: tokenCss(value) }} />
            <Stack>{label(shortName(path, path.startsWith('semantic') ? 'semantic.semanticColor.' : 'component.'))}{label(tokenCss(value) ?? '')}</Stack>
          </Stack>
        ))}
      </TokenGroup>
      <TokenGroup title="Typography">
        {pick('semantic.typography.').filter(([, value]) => typographyCss(value)).map(([path, value]) => (
          <Stack key={path}>
            <Box sx={typographyCss(value)}>{shortName(path, 'semantic.typography.')} ตัวอย่าง</Box>
            {label(Object.values(typographyCss(value) ?? {}).join(' · '))}
          </Stack>
        ))}
      </TokenGroup>
      <TokenGroup title="Spacing, radius and action sizes">
        {pick('semantic.spacing.', 'semantic.radius.', 'semantic.actionSpace.').map(([path, value]) => (
          <Stack key={path} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Box sx={path.includes('radius')
              ? { width: 48, height: 48, bgcolor: 'primary.main', borderRadius: tokenCss(value) }
              : { width: tokenCss(value), height: 12, bgcolor: 'primary.main' }} />
            {label(`${shortName(path, 'semantic.')} ${tokenCss(value) ?? ''}`)}
          </Stack>
        ))}
      </TokenGroup>
      <TokenGroup title="Elevation">
        {pick('semantic.elevation.').map(([path, value]) => (
          <Box key={path} sx={{ p: 3, bgcolor: 'background.paper', boxShadow: tokenCss(value) }}>{label(shortName(path, 'semantic.'))}</Box>
        ))}
      </TokenGroup>
    </Box>
  );
}

function Page() {
  const { mode, setMode } = useDesignSystem();
  return (
    <Box sx={{ p: 3 }}>
      <CssBaseline />
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1">BBL design system and Figma</Typography>
        <ToggleButtonGroup exclusive size="small" value={mode} onChange={(_, next: DesignSystemMode | null) => next && setMode(next)}>
          <ToggleButton value="light">Light</ToggleButton>
          <ToggleButton value="dark">Dark</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <Typography sx={{ mb: mode === 'dark' ? 1 : 3 }}>
        Each component row shows the Figma variant beside what the SDK renders on Web. {images.size} Figma images are loaded.
      </Typography>
      {mode === 'dark' && (
        <Typography sx={{ mb: 3, fontWeight: 500 }}>
          The Figma images always show Light mode, because the Figma API renders the file's default mode. Compare Dark colors with the token list.
        </Typography>
      )}
      <Stack direction="row" spacing={2} component="nav" sx={{ mb: 4, flexWrap: 'wrap' }}>
        {['tokens', ...sections.map((section) => section.name)].map((name) => <a key={name} href={`#${name}`}>{name}</a>)}
      </Stack>
      <Tokens />
      {sections.map((section) => <ComponentSection key={section.name} section={section} />)}
    </Box>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element.');
createRoot(root).render(<DesignSystemProvider defaultMode="light"><Page /></DesignSystemProvider>);
