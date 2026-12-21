import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import preview from '../.storybook/preview';
import { icon } from './icon';
import { onInverseSurface } from './onInverseSurface';

const meta = preview.type<{ args: { 'data-appearance'?: 'solid' | 'outline' } }>().meta({
  title: 'Components/IconButton',
  component: IconButton,
  args: { 'aria-label': 'Favorite', children: icon },
  argTypes: {
    'data-appearance': {
      description: 'Added by the SDK. Without it the button has no background or border.',
      control: 'inline-radio',
      options: [undefined, 'solid', 'outline'],
      table: { type: { summary: '"solid" | "outline"' } },
    },
    // The docs generator reads MUI's types, which do not know the theme's default.
    color: { table: { defaultValue: { summary: "'primary'" } } },
    children: { control: false },
    loading: { control: 'boolean' },
  },
  parameters: {
    docs: {
      description: {
        component: `The Material UI IconButton with the BBL theme. Import it from \`@mui/material\`; every MUI prop works. Always set \`aria-label\`, because the button has no text.

MUI IconButton has no \`variant\` prop, so the SDK reads \`data-appearance="solid"\` or \`data-appearance="outline"\`. Without it, the button has no background or border. The SDK also adds \`size="xsmall"\` and the colors \`primaryInverse\` and \`neutralInverse\`.

[MUI IconButton guide](https://mui.com/material-ui/react-button/#icon-button) · [MUI IconButton API](https://mui.com/material-ui/api/icon-button/)`,
      },
    },
  },
});

export const Playground = meta.story();

export const Appearances = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <IconButton data-appearance="solid" aria-label="Solid">{icon}</IconButton>
      <IconButton data-appearance="outline" aria-label="Outline">{icon}</IconButton>
      <IconButton aria-label="Ghost">{icon}</IconButton>
    </Stack>
  ),
});

export const Colors = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <IconButton data-appearance="solid" color="primary" aria-label="Primary">{icon}</IconButton>
      <IconButton data-appearance="solid" color="inherit" aria-label="Neutral">{icon}</IconButton>
      <IconButton data-appearance="solid" color="error" aria-label="Negative">{icon}</IconButton>
    </Stack>
  ),
});

export const InverseColors = meta.story({
  parameters: { docs: { description: { story: 'Use the inverse colors on an inverse surface.' } } },
  decorators: [onInverseSurface],
  render: () => (
    <Stack direction="row" spacing={2}>
      <IconButton data-appearance="solid" color="primaryInverse" aria-label="Primary inverse">{icon}</IconButton>
      <IconButton data-appearance="solid" color="neutralInverse" aria-label="Neutral inverse">{icon}</IconButton>
    </Stack>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
      <IconButton data-appearance="solid" size="xsmall" aria-label="Extra small">{icon}</IconButton>
      <IconButton data-appearance="solid" size="small" aria-label="Small">{icon}</IconButton>
      <IconButton data-appearance="solid" size="medium" aria-label="Medium">{icon}</IconButton>
      <IconButton data-appearance="solid" size="large" aria-label="Large">{icon}</IconButton>
    </Stack>
  ),
});

export const LoadingAndDisabled = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <IconButton data-appearance="solid" loading aria-label="Loading">{icon}</IconButton>
      <IconButton data-appearance="solid" disabled aria-label="Disabled">{icon}</IconButton>
    </Stack>
  ),
});
