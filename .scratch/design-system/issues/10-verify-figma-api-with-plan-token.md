# ลองยิง Figma API ด้วย plan token จริง

Type: task
Status: open
Blocked by: -

## Question

Pipeline ที่ตกลงไว้ใน [Pipeline จาก Figma ไปถึง package token](07-token-pipeline.md) ยังมีหลายจุดที่ docs ไม่ยืนยัน ต้องลองยิงจริงก่อนเขียน spec ให้หัวหน้า ถ้าข้อไหนไม่ผ่าน ให้กลับไปทบทวนข้อที่เกี่ยวข้องในตั๋ว 07 (HITL: ต้องให้ org admin ของ Figma ออก plan access token ให้)

Checklist (ใช้ไฟล์ [Design-System](https://www.figma.com/design/HbX8NJjFtlulHkEbhGz1km/Design-System)):
- [ ] org admin ออก plan access token ที่ใช้ได้แค่ไฟล์ DS โดยให้ scope `file_variables:read` + `file_content:read` + `library_content:read` (+ `webhooks:write` ถ้าจะลองข้อ webhook)
- [ ] `GET /v1/files/:key/variables/local` ได้ 200 (personal token ผ่านแล้ว รอลองด้วย plan token) (ดู [CI จะ login เข้า Figma API ด้วยอะไรดี](08-ci-figma-auth.md))
- [ ] ให้ designer แก้ค่า variable สัก 1 ตัวโดยยังไม่ publish แล้วดูว่า `/local` ได้ค่าใหม่มาไหม (ลองแล้วอย่าลืมแก้กลับ)
- [~] `GET /v1/files/:key/styles` แล้วเอา `node_id` ไปเรียก `GET /v1/files/:key/nodes?ids=...` แล้วดูว่าได้ค่า text style (font, size, weight, line height, letter spacing) กับ effect style (สี, offset, blur, spread) ครบไหม
- [x] node ของ style มี `boundVariables` ติดมาด้วยไหม (มี ดู comment #3)
- [ ] (ไม่บังคับ) plan token สร้าง webhook `LIBRARY_PUBLISH` ที่ `context=file` ได้ไหม
- [ ] (Azure DevOps) license Stakeholder กด Run pipeline ได้ไหม

ตอนปิดตั๋ว ให้จดผลของแต่ละข้อ และบอกว่ามีข้อไหนในตั๋ว 07 ที่ต้องเปลี่ยน

## Comments

- 2026-12-04: ลองในเครื่องด้วย personal token ของผู้ใช้ (Dev seat) ผ่าน `experiments/figma-api/check.mjs` (อ่านอย่างเดียว) ยังไม่ได้ลองด้วย plan token
  - `variables/local` **ได้ 200** ค่ามาครบ (เช่น `semanticColor` 257 ตัว Light/Dark, `spacing` 15 ตัว sm/md/lg, `borderWidth` ยังว่าง) สีมาเป็น `{r,g,b,a}` ช่วง 0–1 ต้องแปลงเป็น hex เอง
  - response **มี collection ของ library ไฟล์อื่นติดมาด้วย** 7 ตัว (`Primitive`, `Semantic` ×2, `Size`, `Typography Primitives`, `Semantics`, `Colors`) ทั้งหมดมี `remote: true` script ของ pipeline ต้องข้ามตัวที่ `remote: true` ไป ส่วน variable ในไฟล์ที่ alias ไปหาไฟล์อื่นมี 4 ตัว (`semanticColor` → `Primitive/color`) ตรงกับที่ตรวจไว้ในตั๋ว 03
  - `GET /styles` **ได้ 403** เพราะ endpoint นี้ต้องใช้ scope `library_content:read` (หรือ `files:read` ที่เลิกใช้แล้ว) ไม่ใช่ `file_content:read` ต้องเพิ่ม scope นี้ใน token ทั้งแบบ personal และแบบ plan แล้วลองข้อ styles ใหม่
- 2026-12-04 #2: เพิ่ม scope `library_content:read` แล้วรันใหม่ (ยังเป็น personal token)
  - `GET /styles` ได้ 200 แต่ **list ว่าง** และ `GET /variables/published` ได้ **0 ตัว** แปลว่า**ไฟล์ Design-System ยังไม่เคย publish เป็น library เลย** ทั้ง variables และ styles
  - ขัดกับ flow ในตั๋ว 07 ที่ให้ "designer publish แล้วค่อยกด sync" และเข้ากับที่เจอในตั๋ว 03 ว่า component ในไฟล์นี้บางตัวไปผูกกับ library **ไฟล์อื่น** (`Semantic`, `Primitive`) ซึ่งน่าจะเป็นไฟล์ที่ publish อยู่จริง **ต้องถาม designer ว่าไฟล์ไหนเป็น library ที่ทีม design ใช้จริง** ถ้าไม่ใช่ไฟล์นี้ ต้องกลับไปทบทวนข้อ 1 ในตั๋ว 03
  - `GET /files?depth=1` ได้แค่ 61 หน้า แต่ map ของ style ว่าง เพราะ depth=1 ไม่ได้ส่ง node ที่ใช้ style มาด้วย
  - ไฟล์แก้ล่าสุดเมื่อ 2026-10-30 (`lastModified`)
- 2026-12-04 #3: หา style จากหน้าที่ใช้มันแทน
  - ดึงหน้า Button/Badge/Handbook พร้อมกันทีเดียว**แล้ว script พัง** (`RangeError: Invalid string length`) เพราะ JSON ใหญ่เกินจน Node แปลงเป็น string ไม่ได้ หน้า Button มี variant เป็นพันตัว ตอนเขียน pipeline จริงห้ามดึงทั้งหน้า
  - ดึงทีละหน้า (Badge, Handbook) ได้ text style มา **6 จาก 43 ตัว** (ได้เฉพาะตัวที่หน้านั้นใช้) และไม่เจอ effect style
  - เอา id ไปเรียก `/nodes` ได้ **ค่าจริงครบ 6/6** (เช่น `Label/Small`: BBL Sans 14px, weight 400, line height 20, letter spacing 0) และ **มี `boundVariables` ครบ 6/6** ทุกค่าชี้ไปหา variable ในไฟล์นี้ (`_typeScale/...`, `_fontTheme/fontFamily/...`) ไม่ได้ชี้ไปหาไฟล์อื่น
  - **สรุป:** ถ้ารู้ id ของ style ก็ดึงค่าได้แน่นอน ปัญหาคือการหารายชื่อ style ให้ครบ เพราะไฟล์ยังไม่ publish มี 2 ทาง: (ก) designer publish library แล้วใช้ `/styles` ได้รายชื่อครบ (ข) สร้าง typography token จาก `_typeScale` + `_fontTheme` ตรงๆ ไม่ต้องผ่าน styles เลย เพราะ text style ทุกตัวที่ลองผูกกับ variable หมด ส่วน effect style 5 ตัว (เงา) ยังไม่รู้ว่าผูกกับ variable หรือเปล่า
