import CssBaseline from '@mui/material/CssBaseline';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { DesignSystemProvider } from '@design-system/web';
import type { ReactNode } from 'react';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <DesignSystemProvider defaultMode="system">
            <CssBaseline />
            {children}
          </DesignSystemProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
