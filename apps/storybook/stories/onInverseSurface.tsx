import Box from '@mui/material/Box';
import { useDesignTokens } from '@design-system/web';
import type { ComponentType, ReactNode } from 'react';

// The inverse colors are made for a surface that is dark in Light mode and light in Dark mode.
function InverseSurface({ children }: { children: ReactNode }) {
  const { components } = useDesignTokens()['semantic.semanticColor.surface.general.generallDefaultInverse'];
  return <Box sx={{ p: 2, bgcolor: `color(srgb ${components.join(' ')})` }}>{children}</Box>;
}

export const onInverseSurface = (Story: ComponentType) => <InverseSurface><Story /></InverseSurface>;
