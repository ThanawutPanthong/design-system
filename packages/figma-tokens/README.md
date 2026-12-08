# @ds/tokens

Design tokens ที่ดึงมาจากไฟล์ Figma **Design-System** แล้วแปลงเป็น CSS variables, JS/TS และ config ของ SDK (`configs/design-system.bbl.json`)

> สถานะ: ทดลองใช้ในเครื่อง ยังไม่ได้ publish ชื่อ `@ds/tokens` เป็นชื่อชั่วคราว
> และยังสมมติว่าไฟล์ Design-System เป็นต้นทาง (รอ designer ยืนยัน)

## อัปเดต token จาก Figma

รันในโฟลเดอร์นี้:

```bash
read -rs FIGMA_TOKEN && export FIGMA_TOKEN   # paste token แล้วกด Enter (scope: Variables Read)
pnpm fetch:figma   # Figma -> figma/variables.json (ไม่ commit)
pnpm tokens        # figma/variables.json -> dtcg/*.json (commit ไฟล์พวกนี้ จะได้เห็น diff)
pnpm build         # dtcg/ -> dist/ และ configs/design-system.bbl.json (commit ไฟล์ config ด้วย)
pnpm test
```

ถ้าแค่ build จาก `dtcg/` ที่มีอยู่แล้ว ไม่ต้องใช้ token: `pnpm build && pnpm test`

## วิธีใช้

**MUI และ React Native:** ใช้ผ่าน SDK ดู [Web](../../docs/web-integration.md) และ [Native](../../docs/native-integration.md)

**ทีมที่ไม่ใช้ MUI:**

```js
// CSS variables: light อยู่ที่ :root ส่วน dark ใช้เมื่อ <html data-theme="dark">
import "@ds/tokens/css/light.css";
import "@ds/tokens/css/dark.css";

// ค่าใน JS/TS
import { light, dark } from "@ds/tokens";
light.semanticColor.surface.action.actionPrimary; // "#0064ff"
```

## โครงสร้าง

| Path | คืออะไร |
|---|---|
| `scripts/fetch-figma.mjs` | ดึง variables จาก Figma API |
| `scripts/figma-to-dtcg.mjs` | แปลงเป็นไฟล์ DTCG แยกตาม collection และ mode |
| `scripts/build.mjs` | Style Dictionary สร้างไฟล์ใน `dist/` |
| `scripts/universal.mjs` | แปลงค่าใน `dist/json/` เป็นรูปแบบของ SDK |
| `scripts/build-config.mjs` | รวมกับ `configs/design-system.bbl.base.json` แล้วเขียน `configs/design-system.bbl.json` |
| `test/` | เช็กตัวแปลงและไฟล์ใน `dist/` |

การจับคู่ชื่อของ SDK กับ token จาก Figma อยู่ใน `configs/design-system.bbl.base.json` ยังเป็นร่าง รอ designer ดู

Primitive Token (`bblPrimative`, `attaPalette`, `eecPalette`, `_typeScale`, `_fontTheme`) ใช้ resolve ค่าภายในเท่านั้น ไม่ได้ export ออกไป
