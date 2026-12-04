# Figma หรือ code ที่เป็นต้นฉบับ

Type: grilling
Status: resolved
Assignee: me (dev driving the map)
Blocked by: 01, 03

## Question

ถ้า Figma กับโค้ดไม่ตรงกัน ให้ฝั่งไหนเป็นตัวจริง และแยกตามชนิดของข้อมูลยังไง
- tokens (สี ฟอนต์ spacing): ให้ Figma เป็นต้นฉบับ แล้ว sync ไปที่ code ทางเดียว หรือให้ JSON ใน Git เป็นต้นฉบับแล้ว sync กลับเข้า Figma
- component: หน้าตาและ state ใช้ Figma, ส่วน props / พฤติกรรม / a11y ใช้ code ใช่ไหม
- ถ้า designer แก้ Figma แต่ยังไม่ merge เข้า code ช่วงนั้นถือว่าอะไรคือตัวจริง

## Answer

> ผู้ใช้ตกลงตามข้อเสนอของ agent เมื่อ 2026-12-04 (ไม่ได้ grill ทีละข้อ)

แบ่งต้นฉบับตามชนิดของข้อมูล:

- **Token: Figma เป็นต้นฉบับ** sync ทางเดียวจาก Figma ไปที่ code ผ่าน PR ไม่ sync กลับเข้า Figma เพราะ
  - ตรงกับ flow ที่ตกลงไว้ใน map แล้ว (sync อัตโนมัติ เปิด PR ให้รีวิว แล้ว publish)
  - ถ้าจะเขียนกลับเข้า Figma ต้องใช้สิทธิ์ `file_variables:write` ซึ่งต้องมี Full seat แต่ผู้ใช้มีแค่ Dev seat (ดู [Figma แต่ละแพลนดึง token และผูกโค้ดได้แค่ไหน](01-figma-plan-capabilities.md))
  - ไฟล์ Figma สะอาดพอจะเป็นต้นทางได้ (ดู [ตรวจไฟล์ Figma และแพลนของบริษัทกับ designer](03-audit-figma-with-designer.md))
- **Component: แบ่งกัน**
  - Figma เป็นเจ้าของ **หน้าตา** (สี ขนาด variant) ถ้าโค้ดไม่ตรงกับ Figma ถือว่าโค้ดผิด
  - Code เป็นเจ้าของ **API, พฤติกรรม และ a11y** (ชื่อ prop, keyboard, focus, aria) ถ้าดีไซน์ใน Figma ทำจริงไม่ได้หรือขัดกับ a11y ให้คุยกันแล้วไปแก้ที่ Figma
- **ช่วงที่แก้ Figma แล้วแต่ยังไม่ merge = draft** ของที่ใช้จริงคือ version ที่ publish ไปแล้วบน npm สรุปคือ Figma เป็นที่แก้ ส่วน version ที่ release แล้วคือของที่ทีม dev ใช้จริง และ PR คือด่านกั้นระหว่างสองอย่างนี้
- **ยังไม่ได้เช็ก:** ที่บริษัทเปิดใช้ branching ของ Figma อยู่หรือเปล่า ถ้าเปิดอยู่ ให้ designer แก้ใน branch ก่อนแล้วค่อย merge เข้าไฟล์หลัก PR ฝั่ง token จะได้ไม่รก
