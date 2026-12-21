# @ds/tokens

Design tokens ที่ดึงมาจากไฟล์ Figma **Design-System** แล้วแปลงเป็น CSS variables, JS/TS และ config ของ SDK (`configs/design-system.bbl.json`)

> สถานะ: ทดลองใช้ในเครื่อง ยังไม่ได้ publish ชื่อ `@ds/tokens` เป็นชื่อชั่วคราว
> และยังสมมติว่าไฟล์ Design-System เป็นต้นทาง (รอ designer ยืนยัน)

## อัปเดต token จาก Figma

ต้องใช้ token ที่มี scope `file_variables:read`, `file_content:read` และ `library_content:read` ถ้าไฟล์ Design-System ยังไม่ publish เป็น library API จะไม่ส่ง text style กับ effect style มา script จะเตือนแล้วข้ามไป typography ยังสร้างจาก variables ได้ตามปกติ ส่วนเงายังใช้ค่าที่เขียนไว้ใน `configs/design-system.bbl.base.json`

รันในโฟลเดอร์นี้:

```bash
read -rs FIGMA_TOKEN && export FIGMA_TOKEN   # paste token แล้วกด Enter
pnpm fetch:figma   # Figma -> figma/ (variables, styles, component, รูปของทุก variant; ไม่ commit) ใช้เวลาราว 4-5 นาที
pnpm tokens        # figma/ -> dtcg/*.json และ snapshot/components.json (commit ทั้งคู่ จะได้เห็น diff)
pnpm build         # dtcg/ -> dist/ และ configs/design-system.bbl.json (commit ไฟล์ config ด้วย)
pnpm test
```

ถ้าแค่ build จาก `dtcg/` ที่มีอยู่แล้ว ไม่ต้องใช้ token: `pnpm build && pnpm test`

`pnpm pull` ทำ `pnpm tokens` กับ `pnpm build` ให้ แล้วบอกว่าไฟล์ที่ commit ไว้เปลี่ยนจาก commit ปัจจุบันไหม ค่าที่ Figma แค่ส่งมาสลับลำดับไม่นับว่าเปลี่ยน `pnpm fetch:figma --skip-images` ไม่โหลดรูป (และลบรูปที่มีอยู่) เหมาะกับตอนที่ไม่ได้ใช้หน้าเทียบกับ Figma

## ดึงจาก Figma ด้วยปุ่มบน GitHub

เมื่อ designer บอกว่างานใน Figma เสร็จแล้ว ให้ developer เปิด Actions > **Pull from Figma** > Run workflow workflow จะเช็ก `FIGMA_TOKEN` ก่อน (ถ้าหมดอายุจะบอกวิธีต่ออายุ) แล้วรัน `fetch:figma --skip-images` กับ `pull`

- ไม่มีอะไรเปลี่ยน: จบแบบผ่าน ไม่สร้าง branch หรือ PR
- มีการเปลี่ยน: commit ลง branch `figma/pull` แล้วเปิด PR "Design values from Figma" หรืออัปเดต PR เดิมถ้ายังเปิดอยู่ branch นี้สร้างใหม่จาก main ทุกครั้ง อย่า push งานมือเข้าไป เพราะจะถูกทับ
- body ของ PR บอกว่าเปลี่ยนอะไรจาก main ถ้าค่าใหม่ validate ไม่ผ่าน PR จะเป็น draft และ body เป็นรายงานว่าผิดตรงไหน (code, path, ข้อความ) ให้ designer แก้ใน Figma แล้วกดดึงใหม่ รอบที่ผ่านจะเอา PR ออกจาก draft เอง ถ้าแปลงค่าไม่ได้เลย เช่นลบ variable ที่สีของปุ่มต้องใช้ run จะแดงโดยไม่มี PR ให้ดู error ใน log ของ run
- Design Version: `design-version.json` เก็บเลข Design Version ปัจจุบัน เริ่มที่ 0 คือยังไม่มี PR จาก Figma ถูก merge PR จาก Figma ตั้งเลขเป็นของ main + 1 และเขียนเลขนี้ใน body กดดึงซ้ำกี่รอบก็ได้เลขเดิม พอ merge เลขจึงเพิ่มทีละ 1 PR แรกจึงเป็น Design Version 1 งาน code อย่างเดียวไม่แตะไฟล์นี้ อย่าแก้เลขด้วยมือ
- PR ที่ workflow เปิดจะยังไม่รัน CI จนกว่าคนที่มีสิทธิ์เขียน repo จะกด **Approve workflows to run** ในกล่อง merge

ครั้งแรกเจ้าของ repo ต้องเพิ่ม secret `FIGMA_TOKEN` และเปิด Settings > Actions > General > **Allow GitHub Actions to create and approve pull requests**

## หน้าเทียบกับ Figma

รัน `pnpm dev:storybook` ที่ root ของ repo แล้วเปิด http://localhost:6006 หน้า **Tokens** แสดง token ทั้งหมด ส่วนหน้า **Figma variants** แสดงทุก variant ของ component ใน `figma-components.json` โดยวางรูปจาก Figma คู่กับสิ่งที่ SDK วาดบน Web ช่องที่ SDK ยังไม่มีจะบอกเหตุผล

- รูปจาก Figma อยู่ใน `figma/images/` (ไม่ commit) ต้องรัน `pnpm fetch:figma` ก่อน
- รูปเป็นโหมด Light เสมอ เพราะ Figma API วาดตามโหมดตั้งต้นของไฟล์
- hover กับ pressed บังคับแสดงค้างไม่ได้ ช่องพวกนี้เป็นปุ่มจริงให้ชี้หรือกดดู
- ถ้าเครื่องไม่มีฟอนต์ BBL Sans ตัวอักษรจะไม่เหมือนรูป

## ตรวจ component กับ Figma

รัน `pnpm check:figma` ที่ root ของ repo จะเทียบ `snapshot/components.json` กับรีซิพีใน config แล้วพิมพ์รายงานว่าตรงไหนไม่ตรง (ไม่ทำให้ CI fail) ดู [ADR 0014](../../docs/architecture/decisions/0014-figma-component-check.md)

component ที่จะดึงและวิธีจับคู่ variant ของ Figma กับ SDK อยู่ใน `figma-components.json` ตัวที่มี `recipe` จะถูกดึงมาเทียบ ตัวที่ยังไม่มี `props` จะขึ้นในรายงานว่า "ยังไม่ได้จับคู่"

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
| `scripts/fetch-figma.mjs` | ดึง variables, text/effect style และ component จาก Figma API |
| `scripts/check-figma-token.mjs` | เช็กว่า `FIGMA_TOKEN` ยังใช้ได้ ถ้าไม่ได้บอกวิธีต่ออายุ |
| `scripts/pull.mjs` | แปลงและ build แล้วบอกว่าไฟล์ที่ commit ไว้เปลี่ยนไหม ถ้าเปลี่ยนจะตั้ง Design Version ถัดไป |
| `scripts/figma-to-dtcg.mjs` | แปลงเป็นไฟล์ DTCG แยกตาม collection และ mode, typography จาก variables ของ `_typeScale`, elevation จาก effect style (เมื่อ publish แล้ว) |
| `scripts/components.mjs` | ย่อ component แต่ละ variant ให้เหลือค่าที่เทียบกับรีซิพีได้ |
| `figma-components.json` | รายชื่อ component ของ Figma และการจับคู่กับรีซิพีของ SDK |
| `scripts/build.mjs` | Style Dictionary สร้างไฟล์ใน `dist/` |
| `scripts/universal.mjs` | แปลงค่าใน `dist/json/` เป็นรูปแบบของ SDK |
| `scripts/build-config.mjs` | รวมกับ `configs/design-system.bbl.base.json` แล้วเขียน `configs/design-system.bbl.json` |
| `test/` | เช็กตัวแปลงและไฟล์ใน `dist/` |

การจับคู่ชื่อของ SDK กับ token จาก Figma อยู่ใน `configs/design-system.bbl.base.json` ยังเป็นร่าง รอ designer ดู

Primitive Token (`bblPrimative`, `attaPalette`, `eecPalette`, `_typeScale`, `_fontTheme`) ใช้ resolve ค่าภายในเท่านั้น ไม่ได้ export ออกไป
