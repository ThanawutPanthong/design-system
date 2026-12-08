# Next.js App Router

The tested configuration uses the App Router in Next.js 16 with the corresponding Material UI Emotion cache provider. Add the providers in the root layout.

```tsx
import CssBaseline from '@mui/material/CssBaseline';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { DesignSystemProvider } from '@design-system/web';
import type { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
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
```

Put components using SDK hooks, state or event callbacks behind a `'use client'` boundary. In system mode, the server supplies CSS for the first paint and the client resolves the system preference after hydration. The workspace playground transpiles the local Web package. Its production test covers dark first paint with JavaScript disabled and checks hydration and mode switching with JavaScript enabled. [App Router playground](../apps/playground-next/app/demo.tsx) · [Web APIs and compatibility](web-integration.md)
