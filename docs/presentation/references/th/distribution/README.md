# แพ็กเกจ Design System SDK

แพ็กเกจทดสอบนี้รวม Universal JSON หนึ่งชุดกับไฟล์ที่สร้างสำหรับ MUI และ React Native ติดตั้งด้วย `npm install /path/to/company-design-system-1.4.0.tgz`

| Import | ใช้ทำอะไรและต้องมีอะไร |
| --- | --- |
| `@company/design-system/web` | Provider, ธีม และ token hook สำหรับ MUI ต้องมี React/React DOM 19.2, MUI 9.6 และ Emotion 11.14 Next.js App Router ใช้ cache provider รุ่นที่เข้ากัน |
| `@company/design-system/native` | Provider, hook, คอมโพเนนต์พื้นฐานสิบตัว และ Button, TextInput, IconButton, Switch, Checkbox, Radio, SearchInput ใช้กับ React 19.2 และ RN 0.85.3 ผ่าน Expo SDK 56 |
| `@company/design-system/tokens` | อ่าน token จาก `getDesignTokens(mode?)`, `defaultMode` และ `availableModes` โดยไม่ต้องโหลด framework |
| `@company/design-system/schema` | ใช้ `parseDesignSystem(text)`, `validateDesignSystem(value)`, `maxConfigBytes` และชนิดข้อมูล Universal JSON ผลลัพธ์บอกว่าผ่านหรือมี diagnostics |

วาง provider ไว้ที่ระดับบนของแอป เว็บ import ตัวควบคุมจาก MUI ส่วน Native import จาก Native entry เปิดดู snapshot config และผลบิลด์ได้ใน `dist/config/` กับ `dist/generated/` ของแพ็กเกจ เมื่อต้องอัปเกรดหรือย้อนรุ่น ให้ติดตั้งรุ่นที่ต้องการแล้วบิลด์แอปใหม่ Native ใช้การออกรุ่นแอปหรือ OTA ตามที่ได้รับอนุญาต

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import Button from '@mui/material/Button';
import { DesignSystemProvider } from '@company/design-system/web';

export function App() {
  return <DesignSystemProvider defaultMode="system"><Button>Save</Button></DesignSystemProvider>;
}
```
