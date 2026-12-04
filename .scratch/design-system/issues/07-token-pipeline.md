# Pipeline จาก Figma ไปถึง package token

Type: grilling
Status: resolved
Assignee: me (dev driving the map)
Blocked by: 01, 05

## Question

จะดึง token จาก Figma ไปถึง package ที่ทีม install ได้ด้วยวิธีไหน
- ใช้เครื่องมือไหนดึงออกจาก Figma (Variables API / Tokens Studio / plugin export)
- token JSON ใช้ format อะไร ตั้งชื่อยังไง (เช่น แยก primitive กับ semantic: `blue.500` กับ `color.primary`)
- ใช้ Style Dictionary แปลงออกเป็นอะไรบ้าง (CSS vars, TS, MUI theme, Ant theme, RN theme)
- CI ตรงไหนที่เปิด PR อัตโนมัติ แล้ว publish ไปที่ private npm registry ยังไง

## Answer

> grill กับผู้ใช้เมื่อ 2026-12-04 ผู้ใช้รับตามที่แนะนำทุกข้อ ส่วนรอบสุดท้าย (registry, คนกด sync, เก็บ secret) ผู้ใช้ตอบแค่ว่า "ครบแล้ว" เลยถือว่ารับตามที่แนะนำ

Flow: designer publish library → กด **Run pipeline "sync tokens"** → script ดึงค่าจาก Figma แล้วเปิด PR ที่มีไฟล์ DTCG ที่เปลี่ยน → dev กับ designer รีวิว → merge → CI build แล้ว publish ขึ้น Azure Artifacts

1. **ดึงด้วย script ที่เขียนเอง ไม่ใช้ plugin** เรียก Variables REST API (`GET /v1/files/:key/variables/local`) ใน CI ส่วน script ดัดแปลงจาก `figma/variables-github-action-example` ใช้แค่ logic ของ script เพราะ repo ตัวอย่างเป็น GitHub Actions แต่เราใช้ Azure DevOps
2. **เก็บเป็น DTCG แยกไฟล์ตาม collection และ mode** เช่น `semanticColor.Light.json` แล้ว commit เข้า Git ใน PR อัตโนมัติ รีวิวจะได้เห็น diff ของค่า
3. **แบ่ง token เป็น 3 ชั้น** (ดู `GLOSSARY.md`)
   - Primitive Token (ใช้ภายใน ไม่ export): `bblPrimitive`, `attaPalette`, `eecPalette`, `_typeScale`, `_fontTheme`
   - Semantic Token (เปิดให้ใช้): `semanticColor`, `spacing`, `radius`, `actionSpace`, `borderWidth`, text styles, effect styles
   - Component Token (เปิดให้ใช้): `componentColor`
   - ใน package ที่ publish ให้แทนค่า alias ที่ชี้ไปหา primitive เป็นค่าจริงไปเลย ทีมอื่นจะได้ไปผูกกับ primitive ตรงๆ ไม่ได้
   - ส่วนที่ตกลงไว้ในตั๋ว 03: spacing ใช้แค่ mode เดียว และแปลง `breakPoint/DeviceWidth` เป็น breakpoint token
4. **MVP ให้ Style Dictionary สร้างออกมา 4 อย่าง** คือ CSS variables (Light/Dark สลับด้วย `[data-theme="dark"]`), TS constants, MUI theme (ทำตาม version ที่ทีมนำร่องใช้) และ token object สำหรับ RN ส่วน Ant theme จะทำก็ต่อเมื่อ [สำรวจ stack ของทีม dev ที่จะมาใช้](04-survey-team-stacks.md) เจอว่ามีทีมใช้จริง
5. **CI ใช้ Azure Pipelines (Azure DevOps)**
   - pipeline "sync tokens" ตั้ง `trigger: none` แล้วกด Run เอง พอดึงค่าเสร็จก็ push branch แล้วเปิด PR ด้วย `System.AccessToken` (admin ต้องให้สิทธิ์ build service: Contribute, Create branch, Contribute to pull requests)
   - pipeline publish รันตอน merge เข้า main
6. **merge แล้ว publish อัตโนมัติ** ขึ้น feed ของ **Azure Artifacts** ด้วย task `npmAuthenticate` ไม่ต้องมี npm token เพิ่ม ส่วนเรื่อง bump version ยังไงไปอยู่ใน "โครงสร้าง repo และการออก version" (Not yet specified)
7. **ให้คนกด sync เองหลัง publish (MVP)** API ไม่มีทางดึงเฉพาะค่าที่ publish แล้ว `variables/local` ได้ค่าล่าสุดในไฟล์ ซึ่งน่าจะรวม draft ด้วย ตัวกันจริงเลยเป็น PR review (ตรงกับตั๋ว 05) ส่วน webhook `LIBRARY_PUBLISH` ไว้ทีหลังถ้ากดเองแล้วลืมบ่อย เพราะต้องมี relay HTTPS public กับ debounce เพิ่ม ไม่เลือกแบบตั้งเวลารันทุกวัน เพราะจะเปิด PR จากของที่ยังแก้ไม่เสร็จ
8. **designer เป็นคนกด Run pipeline** โดยมีสิทธิ์รันแค่ pipeline ตัวนี้ตัวเดียว ถ้า license Stakeholder กด run ไม่ได้ ให้ dev กดแทนตอนที่ designer บอก (**ยังไม่ได้เช็ก**)
9. **Styles ดึงด้วย `GET /styles` แล้วต่อด้วย `GET /nodes?ids=...`** แล้วทำเป็น composite token แบบ DTCG `typography` / `shadow` ถ้า node มี `boundVariables` ให้ชี้กลับไปที่ variable ถ้าไม่มีก็ใช้ค่าจริง (`/styles` ให้มาแค่ styles ที่ publish แล้ว)
10. **Figma plan access token เก็บเป็น secret ใน variable group** ของ Azure DevOps ให้ใช้ได้แค่ pipeline sync ตัวเดียว ไม่ต้องใช้ Key Vault คนต่ออายุ (ทุก 365 วัน) คือ org admin ของ Figma และตั้งเตือนในปฏิทินก่อนหมดอายุ 2 สัปดาห์

**ยังไม่ได้ยืนยัน** (ย้ายไปไว้ที่ [ลองยิง Figma API ด้วย plan token จริง](10-verify-figma-api-with-plan-token.md)): plan token เรียก `variables/local` ได้ไหม, ได้ค่า draft มาด้วยจริงไหม, `/nodes` ให้ค่า style จริงไหม, มี `boundVariables` หรือเปล่า และ plan token สร้าง webhook ได้ไหม

Research: [../research/figma-sync-trigger-and-styles.md](../research/figma-sync-trigger-and-styles.md)

## Comments

- 2026-12-04: บริษัทใช้ Figma Enterprise เลยดึง token ด้วย Variables REST API (`file_variables:read`) ใน CI ได้โดยไม่ต้องพึ่ง plugin ส่วนการเขียนกลับเข้า Figma (`file_variables:write`) ต้องใช้ Full seat ดู [ผล research](../research/figma-plan-capabilities.md)
- 2026-12-04: ให้ CI ใช้ plan access token ที่ org admin ออกให้ ไม่ผูกกับคน ดู [CI จะ login เข้า Figma API ด้วยอะไรดี](08-ci-figma-auth.md) ก่อนตัดสินใจ ต้องลองเรียก `GET /v1/files/:key/variables/local` ด้วย token นี้ให้ได้ 200 ก่อน เพราะ docs ยังไม่ยืนยันว่าใช้กับ endpoint นี้ได้
- 2026-12-04: จากการตรวจไฟล์ Figma ([ตรวจไฟล์ Figma และแพลนของบริษัทกับ designer](03-audit-figma-with-designer.md)) มี 3 อย่างที่ pipeline ต้องรองรับ: (1) ตัวอักษรเป็น text style กับเงาเป็น effect style ซึ่ง Variables API ไม่ส่งมา ต้องอ่าน styles เพิ่ม (2) mode sm/md/lg ของ `spacing` คือ breakpoint (3) ต้องแก้จุดที่ผูกกับ library ไฟล์อื่นให้หมดก่อน ไม่อย่างนั้น alias จะ resolve ไม่ได้
