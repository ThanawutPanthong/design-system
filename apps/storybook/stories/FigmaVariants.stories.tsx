import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useDesignSystem } from '@design-system/web';
import snapshot from '@ds/tokens/snapshot/components.json';
import mapping from '@ds/tokens/figma-components.json';
import { useState } from 'react';
import preview from '../.storybook/preview';
import { figmaImages } from './figma-images';
import { FontNote, Note, Page } from './Page';
import { buildSections, buttonProps, iconButtonProps, type Cell, type Section } from './showcase';

const meta = preview.meta({
  title: 'Figma variants',
  // A page to read, not a component, so it has no props table.
  tags: ['!autodocs'],
});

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

function FigmaVariantsPage() {
  const { mode } = useDesignSystem();
  return (
    <Page title="Figma variants">
      <Typography sx={{ mb: 2 }}>
        Each row is a Figma variant and each column a state, rendered by the Web SDK. A cell the SDK cannot render says why.
      </Typography>
      {figmaImages && mode === 'dark' && (
        <Typography sx={{ mb: 2, fontWeight: 500 }}>
          The Figma images always show Light mode, because the Figma API renders the file's default mode. Compare Dark colors with the Tokens.
        </Typography>
      )}
      <FontNote />
      <NativeNote />
      <Stack direction="row" spacing={2} useFlexGap component="nav" sx={{ mb: 4, flexWrap: 'wrap' }}>
        {/* Storybook opens links in the parent window by default, which would leave Storybook. */}
        {sections.map((section) => <Link key={section.name} target="_self" href={`#${section.name}`}>{section.name}</Link>)}
      </Stack>
      {sections.map((section) => <ComponentSection key={section.name} section={section} />)}
    </Page>
  );
}

export const FigmaVariants = meta.story({ name: 'Figma variants', render: () => <FigmaVariantsPage /> });
