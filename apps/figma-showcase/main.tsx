// The BBL Design Catalog: every Token in each Theme mode, every Figma component variant rendered by the Web SDK,
// and in a catalog build what changed since the previous Release, or from main in a Figma pull request preview.
// pnpm dev:figma adds a Figma image column; pnpm catalog:build makes the public static site without it.
// It is a separate app so the Web playground stays a plain consumer of the published package.

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import CssBaseline from '@mui/material/CssBaseline';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { DesignSystemProvider, getDesignSystemTheme, useDesignSystem, type DesignSystemMode, type NamedMode } from '@design-system/web';
import snapshot from '@ds/tokens/snapshot/components.json';
import mapping from '@ds/tokens/figma-components.json';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import designChanges, { type DesignChangeReport } from './design-changes';
import { figmaImages } from './figma-images';
import { buildSections, buttonProps, iconButtonProps, tokenCss, tokenGroups, typographyCss, type Cell, type Section, type TokenGroup } from './showcase';

const sections = buildSections(snapshot, mapping);

function Icon({ size = 16 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" /></svg>;
}

// The icon sizes of the Figma IconButton.
const ICON_SIZE: Readonly<Record<string, number>> = { xsmall: 16, small: 16, medium: 20, large: 24 };

function FigmaImage({ images, id }: { images: ReadonlyMap<string, string>; id: string }) {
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
  const kinds = figmaImages ? ['Figma', 'SDK'] : ['SDK'];
  return (
    <Box component="section" id={section.name} sx={{ mb: 6 }}>
      <Typography variant="h5" component="h2" gutterBottom>{section.name}</Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{ borderCollapse: 'collapse', '& td, & th': { border: 1, borderColor: 'divider', p: 1, verticalAlign: 'top' } }}>
          <thead>
            <tr><th />{section.columns.map((column) => <th key={column} colSpan={kinds.length}>{column || 'variant'}</th>)}</tr>
            {figmaImages && <tr><th />{section.columns.flatMap((column) => kinds.map((kind) => <th key={`${column}-${kind}`}>{kind}</th>))}</tr>}
          </thead>
          <tbody>
            {section.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" style={{ whiteSpace: 'nowrap', textAlign: 'left' }}>{row.label || section.name}</th>
                {section.columns.map((column) => {
                  const cell = row.cells.find((item) => item.state === column);
                  return [
                    figmaImages && <td key={`${column}-figma`}>{cell && <FigmaImage images={figmaImages} id={cell.figmaId} />}</td>,
                    <td key={`${column}-sdk`}>{cell && <SdkCell cell={cell} recipe={section.recipe} />}</td>,
                  ];
                })}
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}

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

function Tokens() {
  // Each Theme mode's values come from the compiled Web theme the SDK ships, so the table cannot drift from it.
  // Light first, as designers read it in Figma.
  const names = [...useDesignSystem().modes].sort((a, b) => Number(b === 'light') - Number(a === 'light'));
  const modes = names.map((name) => ({ name, tokens: tokensOf(name) }));
  const groups = tokenGroups(modes);
  return (
    <Box component="section" id="tokens">
      <Typography variant="h5" component="h2" gutterBottom>Tokens</Typography>
      {groups.map((group) => (
        <Box key={group.title} component="section" sx={{ mb: 4, overflowX: 'auto' }}>
          <Typography variant="h6" component="h3" gutterBottom>{`${group.title} (${group.rows.length})`}</Typography>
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
    </Box>
  );
}

function Changes({ report, heading }: { report: DesignChangeReport; heading: string }) {
  return (
    <Box component="section" id="changes">
      <Typography variant="h5" component="h2" gutterBottom>{heading}</Typography>
      {'message' in report ? <Typography>{report.message}</Typography> : report.sections.map((section) => (
        <Box key={section.title} component="section" sx={{ mb: 4 }}>
          <Typography variant="h6" component="h3" gutterBottom>{section.title}</Typography>
          <Box component="ul" sx={{ '& code': { wordBreak: 'break-all' } }}>
            {section.lines.map((line, index) => (
              // Lines have no id of their own, and the list never changes after the build.
              <li key={index}>{line.map((part, at) => (typeof part === 'string' ? part : <code key={at}>{part.code}</code>))}</li>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <Box sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>{children}</Box>;
}

// Native differences that a Web rendering cannot show, from docs/components/native-*.md.
function NativeNote() {
  return (
    <Note>
      <Typography sx={{ fontWeight: 500 }}>Where Native differs</Typography>
      <Box component="ul" sx={{ my: 0 }}>
        <li>This page renders Web only. Native uses the same recipes with React Native components.</li>
        <li>Hover shows on Native only with a mouse or trackpad. Touch screens have no hover.</li>
        <li>The focused column shows keyboard focus. Native Buttons use the same style when a keyboard or remote focuses them. On iOS, React Native does not report that focus by default, so the style does not show there.</li>
        <li>The Native Switch keeps the platform's own track and thumb shape.</li>
        <li>Native text follows the phone's font size setting.</li>
      </Box>
    </Note>
  );
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const currentHash = () => window.location.hash.slice(1);

function Page() {
  const { mode, setMode } = useDesignSystem();
  const hash = useSyncExternalStore(subscribe, currentHash);
  const changes = hash === 'changes' ? designChanges : undefined;
  const page = changes ? 'changes' : hash === '' || hash === 'tokens' ? 'tokens' : 'components';
  // A section link opens the Components page first, so scroll once its section exists.
  useEffect(() => { if (page === 'components') document.getElementById(hash)?.scrollIntoView(); }, [page, hash]);
  const version = import.meta.env.VITE_CATALOG_VERSION;
  const designVersion = import.meta.env.VITE_DESIGN_VERSION;
  // figma-pull.yml builds a preview against main, not against the previous Release.
  const changesHeading = import.meta.env.VITE_CATALOG_KIND === 'preview' ? 'Changes from main' : 'Changes since the previous Release';

  return (
    <Box sx={{ p: 3 }}>
      <CssBaseline />
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1, flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1">BBL Design Catalog</Typography>
        <ToggleButtonGroup exclusive size="small" value={mode} onChange={(_, next: DesignSystemMode | null) => next && setMode(next)}>
          <ToggleButton value="light">Light</ToggleButton>
          <ToggleButton value="dark">Dark</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {version ? `${version} · Design Version ${designVersion ?? '?'}` : `Local build with ${figmaImages?.size ?? 0} Figma images`}
      </Typography>
      <Note>
        <Typography>
          The catalog does not include the BBL Sans font files, so it uses a fallback font unless BBL Sans is installed on your computer. Text width and letter shapes can differ from Figma.
        </Typography>
      </Note>
      <Stack direction="row" spacing={2} component="nav" sx={{ mb: 4, flexWrap: 'wrap' }}>
        <a href="#tokens">Tokens</a>
        <a href="#components">Components</a>
        {designChanges && <a href="#changes">Changes</a>}
        {page === 'components' && sections.map((section) => <a key={section.name} href={`#${section.name}`}>{section.name}</a>)}
      </Stack>
      {changes ? <Changes report={changes} heading={changesHeading} /> : page === 'tokens' ? <Tokens /> : (
        <Box id="components">
          <Typography sx={{ mb: 2 }}>
            Each row is a Figma variant and each column a state, rendered by the Web SDK. A cell the SDK cannot render says why.
          </Typography>
          {figmaImages && mode === 'dark' && (
            <Typography sx={{ mb: 2, fontWeight: 500 }}>
              The Figma images always show Light mode, because the Figma API renders the file's default mode. Compare Dark colors with the Tokens.
            </Typography>
          )}
          <NativeNote />
          {sections.map((section) => <ComponentSection key={section.name} section={section} />)}
        </Box>
      )}
    </Box>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element.');
createRoot(root).render(<DesignSystemProvider defaultMode="light"><Page /></DesignSystemProvider>);
