# MVP มี component อะไรบ้าง

Type: grilling
Status: open
Blocked by: 06

## Question

designer อยากให้เริ่มที่ Button กับ Badge ซึ่งใน Figma แตกเป็น Button 5 ชุด (`MainButton`, `IconButton`, `CircleIconButton`, `HighlightButton`, `RemoveButton`) และ Badge 4 ชุด (`StatusBadge`, `StatusIconBadge`, `NonStatusBadge`, `NonStatusIconBadge`) ส่วนหน้าที่ designer ติด ✅ ว่าเสร็จแล้วมีราว 39 หน้า (รายการดูใน [ตรวจไฟล์ Figma และแพลนของบริษัทกับ designer](03-audit-figma-with-designer.md))
- MVP เอาชุดไหนบ้าง ต้องครบทั้ง 9 ชุดไหม หรือเอาแค่ `MainButton` + `StatusBadge` พอ
- ทีมนำร่องต้องใช้ component อะไรอีกถึงจะเริ่มโปรเจกต์ใหม่ได้ (เช่น Input Field)
- variant ไหนที่ MUI theme ทำให้ได้เลย ตัวไหนต้องเขียน component เอง (ขึ้นกับผลของตั๋ว "ทำแค่ tokens + adapter หรือต้องมี component ห่อของเราเองด้วย")
