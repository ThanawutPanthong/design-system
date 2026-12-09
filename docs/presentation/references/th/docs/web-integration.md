# ใช้ธีมกับ React และ Material UI

ใช้คอมโพเนนต์จาก Material UI โดยตรง แล้วครอบด้วย `DesignSystemProvider` เพื่อจ่ายธีมที่สร้างไว้ พร็อพเดิมและ `sx` ยังใช้ได้

| API | ใช้ทำอะไร |
| --- | --- |
| DesignSystemProvider | รับ children, mode ที่แอปคุมเอง, defaultMode ที่ Provider คุม, onModeChange(mode) และ customizeTheme(theme): Theme |
| useDesignSystem() | คืน mode ที่เลือก resolvedMode ที่ใช้จริง รายการ modes และ setMode(mode) |
| useDesignTokens() | คืนค่าโทเคนพร้อมชนิดของโหมดที่ใช้งาน เรียกใต้ Provider |
| getDesignSystemTheme(mode?) | คืน MUI Theme ตามชื่อโหมดหรือ system หากไม่ส่งใช้โหมดเริ่มต้น |

ใช้รุ่น peer ที่ระบุในคู่มือติดตั้ง MUI module augmentation เพิ่มชื่อ typography และ breakpoint ใน TypeScript รายละเอียด slot การทับสไตล์ และข้อจำกัดของ system mode อยู่ในคู่มือตัวแปลง

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import { DesignSystemProvider } from '@design-system/web';

export function App() {
  return (
    <DesignSystemProvider defaultMode="system">
      <CssBaseline />
      <Button variant="outlined" sx={{ borderRadius: '20px' }}>Save</Button>
    </DesignSystemProvider>
  );
}
```

## อ่านเพิ่มเติม

- [ติดตั้ง workspace และนำ SDK ไปใช้](installation.md)
- [Adapter สำหรับเว็บและ Material UI](adapters/mui.md)
