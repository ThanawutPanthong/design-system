# ตรวจไฟล์ Figma และแพลนของบริษัทกับ designer

Type: task
Status: resolved
Assignee: me (dev driving the map)
Blocked by: -

## Question

ต้องรู้สภาพไฟล์ Figma จริงก่อนถึงจะตัดสินใจเรื่อง pipeline และ MVP ได้ (HITL: ผู้ใช้นั่งดูกับ designer)

Checklist:
- [x] บริษัทใช้ Figma แพลนอะไร: **Enterprise** (ผู้ใช้มี Dev seat, ผู้ใช้ยืนยัน 2026-12-04)
- [x] designer ใช้ Variables เก็บสี ฟอนต์ spacing radius แล้วหรือยัง หรือยังเป็น Styles / ใส่ค่าตรงๆ
- [x] มี mode เช่น light/dark หรือหลาย brand ไหม
- [x] component (button, text field ฯลฯ) ทำเป็น component + variants (size/state/disabled) แล้วหรือยัง
- [x] มี component อะไรบ้างแล้ว ทำเป็นรายการไว้
- [x] designer โอเคไหมที่จะทำตามข้อตกลงร่วมกัน (ตั้งชื่อ token, ใช้ variants)
- [x] เก็บลิงก์ไฟล์ Figma ไว้ (ดู comment 2026-12-04 #2)

## Answer

> ผู้ใช้สั่งให้ agent ตัดสินใจแทน designer (สวมบท senior designer) เมื่อ 2026-12-04 ยังไม่ได้คุยกับ designer ตัวจริง **ข้อตกลงด้านล่างจึงเป็นข้อเสนอที่ต้องให้ designer รับทราบก่อนเริ่ม sync token ครั้งแรก**

ไฟล์: [Design-System](https://www.figma.com/design/HbX8NJjFtlulHkEbhGz1km/Design-System) สภาพพร้อมทำ pipeline แล้ว คือใช้ Variables เต็มที่ ทำ variants ครบ และ Button กับ Badge ไม่มีค่าที่ใส่ตรงๆ (ผลตรวจละเอียดดู comment 2026-12-04 #2)

1. **ใช้ไฟล์นี้ไฟล์เดียวเป็นต้นทางของ token** ห้ามผูกกับ library ไฟล์อื่น ตอนนี้มีหลุดอยู่ 9 จุด ทุกจุดค่าเท่ากับตัวในไฟล์นี้ เปลี่ยนไปผูกตัวในไฟล์นี้แล้วหน้าตาไม่เปลี่ยน
   - `NonStatusIconBadge`: `Semantic/spacing/gap/xs` กับ `spacing/padding/xs` (4) เปลี่ยนเป็น `general/space1`, `radius/full` (100) เปลี่ยนเป็น `radius25`
   - `HighlightButton`: `sizing/generic/4xl` (40) เปลี่ยนเป็น `actionSpace/height/small`, `stroke/strokeWeight/m` (1) ให้สร้างตัวแปรใหม่ค่า 1 ใน collection `borderWidth` (ตอนนี้ว่างอยู่) แล้วผูกกับตัวนั้น
   - `semanticColor` (Light) 4 ตัวชี้ไปที่ `Primitive/color/corporate/...` ของไฟล์อื่น: `generallDefaultInverse`, `generalRisedInverse`, `selectionPrimaryChecked`, `selectionSecondaryChecked` ให้ชี้ไปที่สีใน `bblPrimative` ที่ค่าตรงกันแทน ถ้าไม่มีก็เพิ่มเข้าไป
2. **Theme มีแค่ Light/Dark ไม่ต้องสลับ brand** palette `attaPalette`/`eecPalette` เป็นแค่แหล่งสีที่ `semanticColor` ดึงไปใช้บางตัว (Light ใช้ 7+2 ตัว) ไม่ได้เป็น theme แยกของแต่ละ brand ฝั่งโค้ดใช้แค่ `semanticColor` + `componentColor` ส่วน palette ดิบเก็บไว้ใช้ภายใน ไม่เปิดให้ทีมอื่นใช้ตรงๆ
3. **mode sm/md/lg ของ `spacing` คือ breakpoint ไม่ใช่ความหนาแน่น** ค่า space ทุกตัวเท่ากันทุก mode มีแค่ `breakPoint/DeviceWidth` ที่ต่างกัน (393/768/1440) ฝั่ง pipeline ให้เอา spacing มาจาก mode เดียว แล้วแปลง DeviceWidth เป็น breakpoint token ฝั่ง Figma ไม่ต้องแก้อะไร
4. **Variant ใน Figma กับ prop ในโค้ดไม่จำเป็นต้องตรงกันหมด** `state` = hovered/pressed/focused ให้ CSS จัดการ ไม่ต้องเป็น prop ส่วน `state=disable` เปลี่ยนเป็น boolean `disabled` ที่เหลือ (hierarchy, style, size, isInverse, isNegative) เป็น prop ตามเดิม ส่วนชื่อ prop ในโค้ดจะตั้งยังไงค่อยตัดสินตอนทำ component
5. **ข้อตกลงกับ designer**
   - component ผูกได้แค่ Variables / text style / effect style ของไฟล์นี้ ห้ามใส่ค่าตรงๆ (ตอนนี้ก็ทำแบบนี้อยู่แล้ว)
   - ใช้ชื่อ token เดิม ไม่ต้องเปลี่ยนชื่อยกชุด ยกเว้นคำที่สะกดผิดให้แก้ก่อน sync ครั้งแรก เพราะยังไม่มีใครใช้ ได้แก่ `bblPrimative` เป็น `bblPrimitive` และ `generallDefaultInverse` เป็น `generalDefaultInverse`
   - หลังออก v1 ไปแล้ว ถ้าเปลี่ยนชื่อหรือลบ token ถือว่าเป็น breaking change ต้องผ่าน PR ที่ dev กับ designer รีวิวร่วมกัน (ตามที่ตกลงไว้ใน map)
   - สีใน `semanticColor` ที่ใส่ hex ตรงๆ ประมาณ 103/255 ตัว ปล่อยไว้ได้ ไม่ต้องรีบเก็บ เพราะไม่ทำให้ export พัง
   - ตัวอักษรใช้ text style (ข้างในผูกกับ Variables) และเงาใช้ effect style ต่อไปเหมือนเดิม pipeline ต้องไปอ่าน styles มาด้วย

## Comments

- 2026-12-04: ได้ลิงก์ไฟล์ Figma จาก designer แล้ว (ยังไม่ได้แปะลงตั๋ว) designer บอกให้เริ่มที่ **Button** กับ **Badge** ก่อน ยังไม่ได้เช็กเรื่อง Variables, modes, variants และยังไม่ได้ถามว่า designer โอเคกับข้อตกลงไหม
- 2026-12-04 #2: ตรวจไฟล์ผ่าน Figma MCP แบบอ่านอย่างเดียว (ยังไม่ได้คุยกับ designer)
  - ไฟล์: [Design-System](https://www.figma.com/design/HbX8NJjFtlulHkEbhGz1km/Design-System) หน้า Button = node `4033:149`, หน้า Badge = node `4033:152`
  - **Variables ใช้เต็มที่แล้ว** มี collection ในไฟล์: `semanticColor` (255 สี, mode Light/Dark), `componentColor` (5 สี, Light/Dark), `spacing` (15, mode sm/md/lg), `radius` (9), `actionSpace` (6), `_typeScale` (136, ซ่อน), `_fontTheme` (7, ซ่อน), palette แยกตาม brand: `bblPrimative` (86), `attaPalette` (20), `eecPalette` (2), และ `borderWidth` ที่ยังว่าง
  - Typography เป็น text style 43 ตัว ที่ข้างในผูกกับ Variables (`_typeScale`/`_fontTheme`) ฟอนต์ BBL Sans ส่วนเงาเป็น effect style 5 ตัว (`elevation01`–`05`) ไม่มี paint style
  - **Button กับ Badge สะอาด**: fill, padding, gap, radius, ข้อความ ผูกกับ Variables/text style หมด ไม่เจอค่าที่ใส่ตรงๆ เลย (stroke ที่ไม่ได้ผูกเป็นเส้นข้างใน icon ไม่ใช่ตัว component)
  - **Variants ครบ** ตั้งชื่อ prop เป็น camelCase
    - Button มี 5 ชุด: `MainButton` (375 variants: hierarchy primary/secondary × style filled/outlined/ghost/linkText × size xs/sm/md/lg × state enable/hovered/pressed/focused/disable × isInverse × isNegative), `IconButton` (320), `CircleIconButton` (340, มี hierarchy primaryTonal + style tonal เพิ่ม), `HighlightButton` (5, state อย่างเดียว), `RemoveButton` (5)
    - Badge มี 4 ชุด: `StatusBadge` (30: size sm/md/lg × hierarchy primary/secondary/positive/negative/warning × type statusBadge/headerBadge), `StatusIconBadge` (15), `NonStatusBadge` (15: style green/grey/orange/pink/purple), `NonStatusIconBadge` (15: style blue/green/grey/red/yellow)
  - **ข้อสังเกตที่ต้องถาม designer**
    1. `HighlightButton` กับ `NonStatusIconBadge` ผูก spacing/radius กับ collection ชื่อ `Semantic` จาก **library อีกไฟล์** (ชื่อแบบ `spacing/padding/xs`, `radius/full`) ซึ่งคนละระบบชื่อกับในไฟล์นี้ (`general/space1`, `radius25`) ถ้า pipeline ดึงแค่ไฟล์นี้จะไม่ได้ค่าพวกนี้
    2. มี palette 3 brand (BBL, atta, eec) แต่ไม่ได้ทำเป็น mode ไม่รู้ว่า dev ต้องสลับ brand ไหม
    3. `spacing` มี mode sm/md/lg หมายถึงอะไร (ความหนาแน่น? ขนาดจอ?)
    4. `state` (hovered/pressed/focused/disable) เป็น variant ใน Figma แต่ในโค้ดปกติเป็น CSS state ไม่ใช่ prop ต้องตกลงตอนผูก Code Connect
  - หน้า component ที่ติด ✅ (designer ถือว่าเสร็จ): Bottom sheet, Button, Search, Toggle, Numpad, List Menu, Card, Image, Checkbox, Checkbox Card, Chips, Date Picker, Input Field, Radio, Radio Card, Drop Down, Accordion, Thumbnail, Avatar, Badge, Tooltip, Progress, Stepper, Display Card, Data Display, Header, Bottom Navigation, Carousel, Tab, Top Navigation, Alert, Inline Message, Divider, Skeleton Load, Nested Layer, Scroll Bar, Overlay Surface, Overflow, iOS asset (ยังไม่ติด ✅: Loading, Page Handling > Error/Loading)
  - ยังเหลือ: คุยกับ designer เรื่องข้อตกลงร่วมกัน + 4 ข้อข้างบน แล้วค่อยปิดตั๋ว
