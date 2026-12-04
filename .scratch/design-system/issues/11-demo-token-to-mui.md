# Demo: token จาก Figma ไปเป็น theme ของ MUI

Type: prototype
Status: open
Assignee: me (dev driving the map)
Blocked by: -

## Question

ถ้าเอาค่า variables ที่ดึงจาก Figma มาแปลงเป็นไฟล์ DTCG แล้วส่งเข้า Style Dictionary จะได้ CSS variables และ MUI theme ที่ใช้งานได้จริงไหม หน้าตาออกมาตรงกับ Figma ไหม และระหว่างทางต้องจัดการเรื่องอะไรบ้าง ใช้เป็น demo โชว์หัวหน้าด้วย

- ทำในเครื่องอย่างเดียว ใช้ `experiments/figma-api/out/variables-local.json` ที่ดึงไว้แล้ว ไม่เรียก Figma และไม่แตะ Azure
- โค้ดเป็นของทดลอง ทิ้งได้ ไม่ใช่ pipeline ตัวจริง

## Comments

- 2026-12-04: ทำ prototype เสร็จที่ `experiments/token-demo/` (รันด้วย `pnpm demo` อ่าน README) ใช้ Style Dictionary 5.8.0, MUI 9.6.0, Vite 8 ต่อไปนี้คือสิ่งที่เจอระหว่างทำ
  - **ทำได้ตลอดทาง:** Figma JSON → DTCG 14 ไฟล์ → Style Dictionary → CSS variables + JSON → MUI theme สลับ Light/Dark ได้ทั้งฝั่ง MUI และ CSS variables (ดู screenshot: `.playwright-mcp/token-demo-light.png`, `token-demo-dark.png` ที่ root ของ repo)
  - **ไม่มี Primitive Token หลุดไปใน output** filter ทิ้งตอน build แต่ alias ยัง resolve ได้ (เช็กแล้วว่าใน CSS ไม่มีชื่อ collection primitive เลยสักตัว)
  - **เรื่องที่ script ต้องจัดการเอง:** แปลงสีจาก 0–1 เป็น hex, แปลง fontWeight จากชื่อ ("Medium") เป็นตัวเลข (500), ข้าม collection ที่ `remote: true`, ใส่ค่าลงไปตรงๆ สำหรับ 4 สีที่ชี้ไปหา library ไฟล์อื่น (มี WARN บอก), แปลงสี "alias + opacity" ใน `componentColor/slideBar` เป็นสีจริง (DTCG เขียนแบบนี้ไม่ได้), เอา spacing มาจาก mode เดียว แล้วแปลง DeviceWidth เป็น `breakpoint.sm/md/lg`
  - **Typography สร้างจาก `_typeScale` + `_fontTheme` ได้ครบ 28 ตัวโดยไม่ต้องใช้ text style** (ทาง (ข) ใน comment #3 ของตั๋ว 10) แต่ CSS `font` shorthand ใส่ letter-spacing ไม่ได้ (Style Dictionary เตือน) ถ้าจะใช้จริงต้องแยกเป็น CSS variable ทีละค่า
  - **ฟอนต์สำรอง:** เครื่องที่ไม่มี BBL Sans จะได้ฟอนต์ตัวมีเชิง ฝั่ง MUI ใส่ `sans-serif` สำรองไว้แล้ว แต่ใน CSS variable ยังไม่มี (ปุ่มในส่วนที่ 2 ของหน้า demo ยังเป็นตัวมีเชิงอยู่) ต้องตกลงว่าฟอนต์สำรองจะเก็บไว้ใน token หรือใน adapter
  - **การจับคู่กับ MUI เป็นการเดาของ agent** เช่น `text.primary` ← `content.general.generalSecondary` เพราะ `generalPrimary` เป็นสีน้ำเงิน และ disabled ยังใช้สีตั้งต้นของ MUI ต้องให้ designer ช่วยดู
  - **ชื่อใน Figma มีคำสะกดผิดอีกเยอะ** นอกจาก 2 ชื่อที่รู้แล้ว เช่น `Inverese`, `Preesed`, `Secodary`, `displar`, `actionCardPrimarHovered` ชื่อพวกนี้จะไปโผล่ใน CSS variable ด้วย ควรแก้ก่อน v1
  - **ยังไม่ได้เทียบหน้าตากับ Button ใน Figma** ตอนนี้แค่เช็กว่าสีตรงกับค่าใน token
- 2026-12-04 #2: ผู้ใช้สั่งให้ทำ token package ในเครื่องต่อจาก prototype (ดู Notes ใน map) ได้ `tokens/` ที่ root (`@ds/tokens`) แล้วย้าย demo มาใช้ package ที่ `pnpm pack` แล้ว install จริง
  - เปลี่ยนจาก prototype: typography ใน CSS แยกเป็น variable ทีละค่า (เลยมี letter-spacing ด้วย), ฟอนต์สำรอง `sans-serif` ใส่ไว้ใน token เลย (DTCG fontFamily เป็น array), MUI ใช้ `colorSchemes` + `cssVariables` ที่ selector `[data-theme="%s"]` ตัวเดียวกับ CSS ของเรา และไม่ได้เอา breakpoint จาก Figma ไปทับค่าของ MUI เพราะ DeviceWidth คือความกว้างของ frame ไม่ใช่จุดตัด breakpoint
  - เช็กใน browser แล้ว: กด Dark → MUI ตั้ง `data-theme="dark"` ให้ ปุ่มทั้งฝั่ง MUI และฝั่ง CSS เปลี่ยนเป็น `#357ef8` และค่าในตารางตรงกับ token ครบ 11/11
