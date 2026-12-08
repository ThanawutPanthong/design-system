# ใช้ธีมกับ Next.js App Router

ชุดที่ทดสอบใช้ Next.js 16 App Router และ Material UI Emotion cache provider รุ่นที่เข้ากัน ให้ครอบ `AppRouterCacheProvider` กับ `DesignSystemProvider` ใน root layout

โค้ดที่เรียก hook ใช้ state หรือรับ event ให้ใส่ใน client component ที่มี `'use client'` เมื่อเลือกโหมด system ฝั่งเซิร์ฟเวอร์จะส่ง CSS ให้แสดงผลตั้งแต่แรก แล้วเบราว์เซอร์จึงจับการตั้งค่าของเครื่องหลัง hydration

Playground ใน workspace transpile แพ็กเกจ Web ภายใน ชุดทดสอบ production ตรวจธีมมืดเมื่อปิด JavaScript และตรวจ hydration กับการสลับโหมดเมื่อเปิด JavaScript

## ตัวอย่างโค้ดจากต้นฉบับ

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

## อ่านเพิ่มเติม

- [App Router playground](../apps/playground-next/app/demo.tsx)
- [ใช้ธีมกับ React และ Material UI](web-integration.md)
