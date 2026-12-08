# Adapter สำหรับเว็บและ Material UI

Adapter แปลง Universal JSON เป็น preset สำหรับเว็บและ TypeScript augmentation สำหรับ Material UI 9.6.0 ตัว Web SDK ใช้ preset นี้สร้างธีม MUI ที่แอปใช้ได้ทันที

## ใช้ในแอป

ใช้ `DesignSystemProvider` ครอบคอมโพเนนต์ที่ import จาก MUI ใน Vite เปิด `enableCssLayer` ที่ `StyledEngineProvider` ใน Next.js App Router ให้ใช้ `AppRouterCacheProvider` จาก `@mui/material-nextjs/v16-appRouter` พร้อมตัวเลือกเดียวกัน เพื่อส่ง CSS จากเซิร์ฟเวอร์ไปยังส่วนหัวเอกสาร ใช้ `CssBaseline` เมื่อต้องการพื้นหลังและตัวอักษรของธีมทั้งหน้า

ใช้ `mode` คู่กับ `onModeChange` ให้แอปเป็นคนเลือกโหมด หรือใช้ `defaultMode` ให้ provider ดูแลเอง `useDesignSystem` อ่านโหมดที่ขอ โหมดที่ใช้จริง รายชื่อโหมด และตัวตั้งค่า `useDesignTokens` อ่าน token ของโหมดปัจจุบัน `customizeTheme` ควรคืนธีมใหม่ หรือใช้ `getDesignSystemTheme` กับ MUI ThemeProvider ได้โดยตรง

ในโหมดระบบ CSS media query เลือกสีและ recipe ตั้งแต่เฟรมแรก ส่วน hook JavaScript อ่านค่าระบบหลัง hydration แล้วติดตามเมื่อเปลี่ยน หาก global options นอก palette ของ light/dark ต่างกัน จะมี `MUI_SYSTEM_GLOBAL_VALUES` และโหมดระบบใช้ค่าฝั่ง light สำหรับ options เหล่านี้ โหมดที่เลือกด้วยชื่อใช้ snapshot ของตนเอง provider เก็บโหมดในหน่วยความจำของแอป

## Token ไปลงตรงไหน

| ส่วนของธีม | การจับคู่ |
| --- | --- |
| สี | action, feedback, surface, text, border และ inverse ไปยัง palette ตามบทบาท ช่องว่างใช้ค่า MUI |
| ตัวอักษร | font family, weight และ semantic variant เช่น `body` ไป `body1` ชื่อเพิ่มมี TypeScript augmentation |
| ระยะและมุม | `primitive.spacing.unit` หรือ `small` เป็น step ส่วนค่าระยะที่ resolve จาก recipe ส่งเป็น CSS ตรง ๆ รัศมีใช้ semantic default หรือ primitive |
| เงาและ breakpoint | elevation 1–24 แทนตำแหน่งในชุด shadow ของ MUI ค่า breakpoint ที่กำหนดใช้ต่อยอดชุดมาตรฐาน |
| Motion และลำดับซ้อน | duration/easing ไปยัง transitions, เคารพ reduced motion สำหรับ recipe และ `semantic.layer` กำหนด z-index ที่รองรับ |

## Recipe ที่ตรวจแล้ว {#recipe-coverage}

| Recipe | วิธีแสดงผลบนเว็บ |
| --- | --- |
| Button | `MuiButton` ใช้ root, ไอคอนต้น/ท้าย และตัวแสดง loading โดย solid → contained, outline → outlined, ghost → text ขนาดใช้ props ของ MUI และ intent primary/neutral ไป primary/inherit มี hover, active, focus-visible, disabled และ loading |
| TextInput | `MuiTextField` ร่วมกับ InputBase, InputLabel, OutlinedInput และ FormHelperText โดย outline → outlined, plain → standard ส่วน filled ใช้สไตล์ร่วม ตรวจ focus, error, disabled, read-only และ required ช่องไอคอนไม่ได้แมปเฉพาะ แต่แอปยังใช้ adornment ของ MUI ได้ |

`styleOverrides` เรียงตามลำดับของ Universal Core และใช้ selector ที่ไม่เพิ่ม specificity ชั้นธีมทับสไตล์ตั้งต้น และ `sx` ของผู้ใช้ชนะในชั้นของตัวเอง การ reset ใช้ `revert-layer` เพื่อกลับไปเห็นค่า MUI รายการที่ยังไม่มี mapping หรือค่าที่ใช้ไม่ได้มีรายงาน compatibility

## สร้างและตรวจ

`pnpm compile:web` สร้าง preset และ declaration ส่วน `pnpm test:web` สร้าง Vite และ Next.js และตรวจ Chromium ทั้งสไตล์จริง การโฟกัส การเปลี่ยนโหมด override จากแอป และ hydration

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { StyledEngineProvider } from '@mui/material/styles';
import { DesignSystemProvider } from '@design-system/web';

export function App() {
  return (
    <StyledEngineProvider enableCssLayer>
      <DesignSystemProvider defaultMode="system">
        <TextField label="Email" slotProps={{ htmlInput: { type: 'email' } }} />
        <Button variant="contained" sx={{ borderRadius: '20px' }}>Save</Button>
      </DesignSystemProvider>
    </StyledEngineProvider>
  );
}
```

## อ่านเพิ่มเติม

- [MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/)
- [MUI cascade layers](https://mui.com/material-ui/customization/css-layers/)
- [MUI CSS theme variable configuration](https://mui.com/material-ui/customization/css-theme-variables/configuration/)
- [MUI Button API](https://mui.com/material-ui/api/button/)
- [MUI TextField API](https://mui.com/material-ui/api/text-field/)
- [MUI OutlinedInput API](https://mui.com/material-ui/api/outlined-input/)
- [รายชื่อคอมโพเนนต์ที่ Material UI เปิดให้ใช้](../requirements/mui-inventory.md)
- [แผนงานและสถานะการพัฒนา](../implementation-plan.md)
