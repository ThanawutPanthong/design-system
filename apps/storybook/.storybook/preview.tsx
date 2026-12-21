import Box from '@mui/material/Box';
import { StyledEngineProvider } from '@mui/material/styles';
import { DesignSystemProvider } from '@design-system/web';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/react-vite';

export default definePreview({
  addons: [addonDocs()],
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    // Show the JSX of every example, not the story definition around it.
    docs: { source: { type: 'dynamic' } },
  },
  globalTypes: {
    mode: {
      description: 'Theme mode',
      toolbar: {
        icon: 'mirror',
        dynamicTitle: true,
        items: [{ value: 'light', title: 'Light' }, { value: 'dark', title: 'Dark' }],
      },
    },
  },
  initialGlobals: { mode: 'light' },
  decorators: [
    (Story, { globals, viewMode }) => (
      <StyledEngineProvider enableCssLayer>
        <DesignSystemProvider mode={globals.mode === 'dark' ? 'dark' : 'light'}>
          <Box sx={{ p: 3, minHeight: viewMode === 'story' ? '100vh' : undefined, boxSizing: 'border-box', bgcolor: 'background.default', color: 'text.primary' }}>
            <Story />
          </Box>
        </DesignSystemProvider>
      </StyledEngineProvider>
    ),
  ],
});
