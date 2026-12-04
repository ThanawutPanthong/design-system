# @ds/tokens

Design tokens ที่ดึงมาจากไฟล์ Figma **Design-System** แล้วแปลงเป็น CSS variables, JS/TS, MUI theme และ React Native

> สถานะ: ทดลองใช้ในเครื่อง ยังไม่ได้ publish ชื่อ `@ds/tokens` เป็นชื่อชั่วคราว
> และยังสมมติว่าไฟล์ Design-System เป็นต้นทาง (รอ designer ยืนยัน)

## อัปเดต token จาก Figma

```bash
read -rs FIGMA_TOKEN && export FIGMA_TOKEN   # paste token แล้วกด Enter (scope: Variables Read)
pnpm fetch    # Figma -> figma/variables.json (ไม่ commit)
pnpm tokens   # figma/variables.json -> dtcg/*.json (commit ไฟล์พวกนี้ จะได้เห็น diff)
pnpm build    # dtcg/ -> dist/
pnpm test
```

ถ้าแค่ build จาก `dtcg/` ที่มีอยู่แล้ว ไม่ต้องใช้ token: `pnpm build && pnpm test`

## วิธีใช้

```js
// CSS variables: light อยู่ที่ :root ส่วน dark ใช้เมื่อ <html data-theme="dark">
import "@ds/tokens/css/light.css";
import "@ds/tokens/css/dark.css";

// ค่าใน JS/TS
import { light, dark } from "@ds/tokens";
light.semanticColor.surface.action.actionPrimary; // "#0064ff"

// MUI v9: สลับ light/dark ด้วย useColorScheme().setMode("dark")
import { createDsTheme } from "@ds/tokens/mui";
const theme = createDsTheme(); // ใส่ options เพิ่มได้ เหมือน createTheme ของ MUI

// React Native: ค่าเป็นตัวเลขไม่มี px
import { light as nativeLight } from "@ds/tokens/rn";
```

## โครงสร้าง

| Path | คืออะไร |
|---|---|
| `scripts/fetch-figma.mjs` | ดึง variables จาก Figma API |
| `scripts/figma-to-dtcg.mjs` | แปลงเป็นไฟล์ DTCG แยกตาม collection และ mode |
| `scripts/build.mjs` | Style Dictionary สร้างไฟล์ใน `dist/` |
| `src/mui.js` | adapter สำหรับ MUI (การจับคู่สียังเป็นร่าง รอ designer ดู) |
| `test/` | เช็กไฟล์ใน `dist/` |

Primitive Token (`bblPrimative`, `attaPalette`, `eecPalette`, `_typeScale`, `_fontTheme`) ใช้ resolve ค่าภายในเท่านั้น ไม่ได้ export ออกไป
