# รวม Figma tokens กับ SDK เป็นโปรเจกต์เดียว

วันที่: 2026-12-08 · สถานะ: รออนุมัติ

## เป้าหมาย

เราสองคนดูแล design system กลางของแผนกด้วยกัน แต่แยกกันไป research ตอนนี้จะรวมเป็น repo เดียว ให้ค่าจาก Figma ไหลไปถึง MUI และ React Native ทางเดียว

```
Figma ─► dtcg/*.json ─► Style Dictionary ─┬─► CSS / JS  (ทีมที่ไม่ใช้ MUI)
                                          │
                                          └─► ตัวแปลง ─► configs/design-system.bbl.json ─► SDK ─► MUI / RN
                                                 ▲
                         configs/design-system.bbl.base.json (เขียนมือ)
```

**เสร็จเมื่อ**
- เปลี่ยนสีใน `dtcg/` แล้วรันคำสั่ง build สีใน playground ฝั่ง web เปลี่ยนตาม ทั้ง light และ dark
- compile config ของ BBL สำหรับ web, iOS และ Android ผ่าน ไม่มี error
- เช็กทุกตัวใน CI เดิมของ SDK ยังผ่าน

**ยังไม่ทำรอบนี้:** Azure pipeline, publish package, Storybook, component ใหม่, ทำ component ให้ตรง Figma ทุก variant, ทดสอบบนมือถือจริง

**ห้ามพลาด:** ข้อมูล BBL (สี, token, เอกสารใน `.scratch/`) หลุดไป repo `bigstth/yakginbuffet` ซึ่งเป็น public

## แนวทางที่คุยกัน

| ทาง | ผล |
|---|---|
| **รวมเข้า repo `design-system` (private)** | **เลือกทางนี้** เป็น private อยู่แล้ว และเราเป็น admin |
| รวมเข้า `yakginbuffet` | ไม่เลือก เพราะเป็น public และเรายังไม่มีสิทธิ์ push |
| แยก repo แล้วส่งไฟล์ให้กัน | ไม่เลือก เพราะดูแลด้วยกันอยู่แล้ว |

ตกลงแล้วด้วยว่า MUI และ RN ใช้ทางของ SDK ทางเดียว เลิกใช้ `@ds/tokens/mui` และ `@ds/tokens/rn` เก็บแค่ CSS กับ JS

ข้อที่เหลือในเอกสารนี้เป็น**ข้อเสนอ** แก้ได้ทุกข้อ

## 1. รวม repo

- ทำบน branch ใหม่ใน `design-system`
- ย้าย `tokens/` ไป `packages/figma-tokens/` แล้ว merge `main` ของ `yakginbuffet` (commit `a55574e`) พร้อม history ด้วย `--allow-unrelated-histories`
- ดึงโค้ดจาก URL ตรงๆ **ไม่เพิ่มเป็น remote** จะได้ไม่มีใครเผลอ push ข้อมูล BBL กลับไป
- ไฟล์ที่ชนกันมี 2 ไฟล์: `.gitignore` และ `GLOSSARY.md` รวมเนื้อหาทั้งสองฝั่ง
- `.gitignore` ต้องเปลี่ยน `tokens/figma/` เป็น `packages/figma-tokens/figma/` ไม่งั้นไฟล์ดิบจาก Figma จะโดน commit
- ใช้ lockfile ที่ root ไฟล์เดียว ลบ `tokens/pnpm-lock.yaml`
- ให้ ESLint ข้าม `.scratch/` และเพิ่ม Nx tag `layer:figma-tokens` ที่ห้าม import project อื่น
- ลบ `.scratch/design-system/experiments/token-demo` เพราะใช้ `@ds/tokens/mui` ที่จะเลิกใช้ และมี playground แทนแล้ว (ยังดูย้อนได้ใน git history)

## 2. แก้บั๊กชื่อ text style ชนกัน

`figma-to-dtcg.mjs` ใช้ชื่อ style อย่างเดียวโดยไม่ดูกลุ่ม ทำให้ text style 31 ตัวเหลือ 28 ตัว:

| ชื่อ | กลุ่มปกติ | กลุ่ม onCard | ตอนนี้ได้ |
|---|---|---|---|
| `titleSmall` | 16px | 8px | **8px (ผิด)** |
| `labelLarge` | 18px | 6px | **6px (ผิด)** |
| `titleLarge` | 20px | 12px | 20px (ถูก แต่ตัว onCard หาย) |

แก้โดยเติม `onCard` หน้าชื่อทุกตัวในกลุ่มนั้น เช่น `onCardTitleSmall` และให้ script หยุดพร้อม error ถ้าชื่อชนกันอีก

สร้าง `dtcg/` ใหม่จาก `tokens/figma/variables.json` ที่มีอยู่ในเครื่องแล้ว ไม่ต้องใช้ Figma token ไฟล์นี้ไม่ได้อยู่ใน git จึงต้องย้ายตามไปที่ `packages/figma-tokens/figma/` เองด้วย

## 3. ตัวแปลง

Script เดียวใน `packages/figma-tokens/scripts/` อ่านค่าที่ Style Dictionary resolve แล้ว (`dist/json/light.json`, `dark.json`) จึงไม่มี Primitive Token ของ Figma หลุดไปถึงทีมอื่น ตรงกับตั๋ว 07

สิ่งที่ทำ:
1. แปลงค่าให้ตรง schema ของ SDK: hex เป็น sRGB components + alpha, `"8px"` เป็น `{ value, unit }`, line-height จาก px เป็นอัตราส่วนต่อ font size
2. ใส่ token ใต้ชื่อ collection เดิม เช่น `semantic.semanticColor.surface.action.actionPrimary`, `semantic.spacing.general.space2` ส่วน `componentColor` อยู่ใต้ `component`
3. ใส่ค่า dark เฉพาะตัวที่ต่างจาก light
4. คำนวณสีปุ่มตอนกด (ดูหัวข้อ 4)
5. รวมกับ `design-system.bbl.base.json` แล้วเขียน `design-system.bbl.json` ถ้า path ซ้ำกันให้หยุดพร้อม error

`design-system.bbl.json` commit ไว้ใน repo จะได้เห็น diff ตอนรีวิว CI จะสร้างใหม่แล้วเช็กว่าตรงกับที่ commit ห้ามแก้ไฟล์นี้ด้วยมือ

## 4. ไฟล์ base และการจับคู่ชื่อ

`design-system.bbl.base.json` เริ่มจากสำเนาของ `configs/design-system.json` เก็บ recipe ของ component, ค่าที่ Figma ไม่มี (opacity, motion, สีโปร่งใส) และการจับคู่ชื่อ ซึ่งเป็น alias ธรรมดา ไม่ต้องมีโค้ดจับคู่แยก:

| ชื่อใน SDK | มาจาก Figma | Light / Dark |
|---|---|---|
| `color.action` | `surface.action.actionPrimary` | `#0064ff` / `#357ef8` |
| `color.actionPressed` | `actionPrimary` + `overlaySurface.action.actionPrimaryPressed` | คำนวณ |
| `color.inverse` | `content.action.onActionPrimary` | `#ffffff` / `#ffffff` |
| `color.secondary` | `surface.action.actionSecondary` | `#e3e3e5` / `#323238` |
| `color.background.default` | `surface.general.generalDefault` | `#fafafa` / `#17171a` |
| `color.background.surface`, `color.surface` | `surface.general.generalRised` | `#ffffff` / `#28282d` |
| `color.text` | `content.general.generalSecondary` | `#323238` / `#f5f5f5` |
| `color.border` | `border.input.inputInactive` | `#939399` / `#c8c8cc` |
| `color.divider` | `border.general.generalPrimary` | `#ededed` / `#323238` |
| `color.focus` | `border.input.inputActive` | `#0064ff` / `#357ef8` |
| `color.error` | `surface.negative.negativePrimary` | `#e21056` / `#ef3c67` |
| สีของ `semantic.shadow` | `utilities.shadow.shadow` | `#17171a0d` / `#17171a4d` |
| `typography.body` / `body2` | `bodyMedium` / `bodySmall` | |
| `typography.button` / `h6` / `caption` / `eyebrow` | `labelMedium` / `titleMedium` / `captionMedium` / `labelSmall` | |
| `primitive.radius` | `radius2` | 8px |
| `primitive.spacing.small / medium / large` | `space2` / `space4` / `space6` | 8 / 16 / 24px |
| `component.button.minHeight` | `actionSpace.height.medium` | 44px |
| `breakpoints.sm / md / lg` | `breakpoint.*` | 393 / 768 / 1440px |

ชื่อสีฝั่ง SDK อยู่ใต้ `semantic.` ส่วนฝั่ง Figma อยู่ใต้ `semantic.semanticColor.`

จุดที่ต่างจากสำเนาเดิม:
- **สีปุ่มตอนกด:** Figma ใช้สีโปร่งใสทับบนปุ่ม แต่ SDK ใช้สีทึบแทนสีปุ่ม ถ้า alias ตรงๆ ปุ่มจะเกือบโปร่งใสตอนกด ตัวแปลงเลยต้องผสมสองสีเป็นสีทึบให้
- **ปุ่ม neutral:** ใช้พื้น `actionSecondary` คู่กับตัวอักษร `onActionSecondary` เพราะของเดิมใช้ตัวอักษรขาว ซึ่งอ่านไม่ออกบนพื้นเทาอ่อน
- **ตัวอักษรบนปุ่ม:** ใช้ `typography.button`
- **Breakpoint:** recipe ที่ใช้ `tablet` เปลี่ยนเป็น `md`
- **Theme:** มีแค่ light กับ dark ตัด `studioLight` ออก

ข้อจำกัดที่รู้อยู่แล้ว: `color.text` และ `color.action` เป็นค่าเดี่ยวใน SDK เลยใส่ `text.secondary` หรือ `action.hover` ใต้ชื่อเดียวกันไม่ได้ รอบนี้ MUI จะใช้ค่า default ของมันเองสำหรับสองตัวนี้ รวมถึง success, warning และ info

## 5. แก้ฝั่ง SDK

- **ขยาย limit ของ override** ใน `design-system.schema.json` (`tokenOverrides`) จาก 256 เป็น 1024 เพราะ dark ต้องใช้ 252 ตัวแล้ว (251 จาก Figma + สีปุ่มตอนกด) config เดิมยังใช้ได้เหมือนเดิม
- **เก็บ `configs/design-system.json` ไว้ตามเดิม** เพราะ test ของ SDK อ้างค่าในไฟล์นี้
- **เพิ่มคำสั่งที่ root:** `pnpm tokens:build` (สร้าง CSS/JS และ config ของ BBL) และ `pnpm dev:bbl` (เปิด playground web ด้วย config ของ BBL ทำแบบเดียวกับ `dev:retro`)
- **ให้ `pnpm validate:config` ตรวจ** `design-system.bbl.json` ด้วย
- **สร้าง package ของ BBL** ด้วยคำสั่งที่มีอยู่แล้ว: `pnpm package:build --config configs/design-system.bbl.json`

## 6. เอกสาร

- `AGENTS.md`, `PROJECT_SPEC.md` และ `docs/requirements/functional-requirements.md` เขียนว่า Figma อยู่นอก scope แก้เป็น: งาน Figma อยู่ใน `packages/figma-tokens` เท่านั้น และส่งต่อผ่าน Universal JSON ส่วน core, compiler และ adapter ยังห้ามรู้จัก Figma
- เพิ่ม ADR 0013 บันทึกการตัดสินใจนี้
- อัปเดต README ของ root และของ `figma-tokens` รวมถึง `.scratch/design-system/map.md`
- ไม่แก้สไลด์ใน `docs/presentation/` รอบนี้

## 7. การทดสอบ

- ย้าย test เดิมจาก vitest เป็น `node --test` ให้เหมือนทั้ง repo และเอา test ของ MUI/RN adapter เก่าออกพร้อมกับโค้ด
- test ตัวแปลง: แปลงสีที่มี alpha, px, line-height, dark เก็บเฉพาะค่าที่ต่าง, ผสมสีปุ่มตอนกด, path ซ้ำแล้วต้อง error
- test ว่า text style ครบ 31 ตัว และ `titleSmall` เป็น 16px
- compile config ของ BBL ครบทั้ง web, iOS และ Android แล้วอ่าน warning ทุกตัว
- เปิด playground ดู light/dark ด้วยตาและเก็บ screenshot
- รันทุกเช็กใน `.github/workflows/ci.yml` ก่อนและหลัง ถ้ามีตัวที่พังอยู่ก่อนจะได้แยกออก

## ลำดับงาน

1. รวม repo แล้วให้เช็กเดิมผ่านทั้งหมด โดยยังไม่เปลี่ยนพฤติกรรม
2. แก้บั๊ก text style
3. ทำตัวแปลง ไฟล์ base และขยาย limit
4. ต่อเข้า playground และลองสร้าง package
5. เมื่อข้อ 4 ใช้ได้แล้ว ค่อยถอด output MUI/RN เก่า และอัปเดตเอกสาร

## เรื่องที่คนต้องทำ

**เพื่อน**
- โอเคกับการย้ายมาทำที่ repo นี้ และหยุด push ที่ `yakginbuffet`
- โอเคกับการขยาย limit และการแก้ scope เรื่อง Figma

**เรา**
- เชิญเพื่อนเข้า repo
- เป็นคนสั่ง push และ merge

**Designer** (ไม่ต้องรอ เริ่มงานได้เลย)
- ตรวจตารางจับคู่สี
- ยืนยันว่า 393 / 768 / 1440 เป็น breakpoint จริง ไม่ใช่แค่ความกว้างของ frame
- เช็กค่า dark ของ `generalNegativeInverse` (`#aa9518` ออกเหลือง) กับ `generalWarningInverse` (`#a30c42` ออกแดง) ดูเหมือนสลับกัน
- app ฝั่ง RN ต้องมีไฟล์ฟอนต์ BBL Sans เอง ต้องรู้ว่าเอามาจากไหนและใช้ได้ตาม license ไหม
