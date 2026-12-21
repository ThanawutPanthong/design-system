import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import preview from '../.storybook/preview';
import { icon } from './icon';
import { onInverseSurface } from './onInverseSurface';

const meta = preview.meta({
  title: 'Components/Button',
  component: Button,
  args: { children: 'Save' },
  argTypes: {
    // The docs generator reads MUI's types, which do not know the theme's default and mark href as required.
    variant: { table: { defaultValue: { summary: "'contained'" } } },
    disableElevation: { table: { defaultValue: { summary: 'true' } } },
    href: { type: { name: 'string', required: false } },
    loading: { control: 'boolean' },
  },
  parameters: {
    docs: {
      description: {
        component: `The Material UI Button with the BBL theme. Import it from \`@mui/material\`; every MUI prop works.

The SDK adds \`variant="link"\`, \`size="xsmall"\` and the colors \`primaryInverse\` and \`neutralInverse\`, and makes \`contained\` the default variant.

[MUI Button guide](https://mui.com/material-ui/react-button/) · [MUI Button API](https://mui.com/material-ui/api/button/)`,
      },
    },
  },
});

export const Playground = meta.story();

export const Variants = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <Button variant="contained">Contained</Button>
      <Button variant="outlined">Outlined</Button>
      <Button variant="text">Text</Button>
      <Button variant="link">Link</Button>
    </Stack>
  ),
});

export const Colors = meta.story({
  parameters: { docs: { description: { story: 'The BBL recipe styles `primary`, `inherit` (neutral) and `error` (negative). Other MUI colors keep the MUI palette look.' } } },
  render: () => (
    <Stack direction="row" spacing={2}>
      <Button color="primary">Primary</Button>
      <Button color="inherit">Neutral</Button>
      <Button color="error">Negative</Button>
    </Stack>
  ),
});

export const InverseColors = meta.story({
  parameters: { docs: { description: { story: 'Use the inverse colors on an inverse surface.' } } },
  decorators: [onInverseSurface],
  render: () => (
    <Stack direction="row" spacing={2}>
      <Button color="primaryInverse">Primary inverse</Button>
      <Button color="neutralInverse">Neutral inverse</Button>
      <Button variant="outlined" color="primaryInverse">Primary inverse</Button>
      <Button variant="outlined" color="neutralInverse">Neutral inverse</Button>
    </Stack>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
      <Button size="xsmall">Extra small</Button>
      <Button size="small">Small</Button>
      <Button size="medium">Medium</Button>
      <Button size="large">Large</Button>
    </Stack>
  ),
});

export const WithIcons = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <Button startIcon={icon}>Start icon</Button>
      <Button endIcon={icon}>End icon</Button>
    </Stack>
  ),
});

export const LoadingAndDisabled = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <Button loading>Save</Button>
      <Button disabled>Save</Button>
    </Stack>
  ),
});
