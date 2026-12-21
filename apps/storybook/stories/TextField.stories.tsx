import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import preview from '../.storybook/preview';

const meta = preview.meta({
  title: 'Components/TextField',
  component: TextField,
  args: { label: 'Email', helperText: 'We never share it.' },
  parameters: {
    docs: {
      description: {
        component: `The Material UI TextField with the BBL theme. Import it from \`@mui/material\`; every MUI prop works.

The SDK styles the \`outlined\` and \`standard\` variants. It does not match the Figma TextInputField yet.

[MUI TextField guide](https://mui.com/material-ui/react-text-field/) · [MUI TextField API](https://mui.com/material-ui/api/text-field/)`,
      },
    },
  },
});

export const Playground = meta.story();

export const Variants = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <TextField variant="outlined" label="Outlined" />
      <TextField variant="standard" label="Standard" />
    </Stack>
  ),
});

export const States = meta.story({
  render: () => (
    <Stack direction="row" spacing={2}>
      <TextField label="Required" required />
      <TextField label="Error" error helperText="Enter a valid email." defaultValue="name@" />
      <TextField label="Read only" defaultValue="name@example.com" slotProps={{ input: { readOnly: true } }} />
      <TextField label="Disabled" disabled defaultValue="name@example.com" />
    </Stack>
  ),
});
