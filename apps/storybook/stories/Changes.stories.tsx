import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import preview from '../.storybook/preview';
import designChanges, { type DesignChangeReport } from './design-changes';
import { Page } from './Page';

const meta = preview.meta({
  title: 'Changes',
  // A page to read, not a component, so it has no props table.
  tags: ['!autodocs'],
});

function ChangeList({ report }: { report: DesignChangeReport }) {
  if ('message' in report) return <Typography>{report.message}</Typography>;
  return report.sections.map((section) => (
    <Box key={section.title} component="section" sx={{ mb: 4 }}>
      <Typography variant="h6" component="h2" gutterBottom>{section.title}</Typography>
      <Box component="ul" sx={{ '& code': { wordBreak: 'break-all' } }}>
        {section.lines.map((line, index) => (
          // Lines have no id of their own, and the list never changes after the build.
          <li key={index}>{line.map((part, at) => (typeof part === 'string' ? part : <code key={at}>{part.code}</code>))}</li>
        ))}
      </Box>
    </Box>
  ));
}

const TITLES = {
  release: 'Changes since the previous Release',
  // figma-pull.yml builds a preview against main, not against the previous Release.
  preview: 'Changes from main',
};

function ChangesPage() {
  const kind = import.meta.env.STORYBOOK_CATALOG_KIND;
  return (
    <Page title={kind ? TITLES[kind] : 'Changes'}>
      {designChanges ? <ChangeList report={designChanges} /> : (
        <Typography>
          This build has no change list. To see what changed in a Release, open the <Link href="https://thanawutpanthong.github.io/design-system/">Design Catalog</Link>.
        </Typography>
      )}
    </Page>
  );
}

export const Changes = meta.story({ render: () => <ChangesPage /> });
