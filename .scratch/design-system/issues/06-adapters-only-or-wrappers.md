# ทำแค่ tokens + adapter หรือต้องมี component ห่อของเราเองด้วย

Type: grilling
Status: open
Blocked by: 03, 04

## Question

ทางที่เพื่อน research มา (token JSON + adapter ไปเป็น theme ของ MUI / Ant) ทำให้ "หน้าตา" เหมือนกัน แต่ทีมยังเรียก `<Button>` ของ MUI/Ant ตรงๆ
- แค่ทำ theme พอไหม หรือต้องมี package component ของเรา (เช่น `@bbl/ui`) ห่อ MUI ไว้ เพื่อให้ทุกทีมใช้ API เดียวกันและซ่อน props ที่ไม่ควรใช้
- ต้องรองรับ Ant จริงไหม (ขึ้นกับผลสำรวจทีม)
- component ไหนบ้างที่ theme อย่างเดียวทำให้ตรง Figma ไม่ได้ ต้องเขียนเอง
