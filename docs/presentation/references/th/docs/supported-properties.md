# พร็อพสไตล์ที่แต่ละแพลตฟอร์มรองรับ

Schema กำหนดชื่อพร็อพส่วนกลาง ส่วน adapter ตรวจว่าพร็อพนั้นใช้กับแพลตฟอร์มและ slot ที่เลือกได้หรือไม่ ให้ดู compatibility report ของ config ที่บิลด์จริง

| กลุ่ม | เว็บ | Native |
| --- | --- | --- |
| สีและตัวอักษร | palette, typography และ CSS ของ slot | sRGB, text slot และการจับคู่ชื่อฟอนต์ |
| ขนาดและการจัดวาง | CSS sizing, logical spacing และ breakpoint แบบตั้งชื่อได้ | หน่วย logical, flex และการเทียบความกว้าง |
| เส้นขอบและเงา | CSS ตาม mapping | เส้นแบบ Native, Android elevation และ boxShadow ตามความสามารถเครื่อง |
| โฟกัสและการกด | คลาสของ MUI และ CSS pseudo-class | event ของ Native และความสามารถของอุปกรณ์ชี้เมื่อจำเป็น |
| การเคลื่อนไหว | CSS เมื่อ slot รองรับ | ค่า timing ให้คอมโพเนนต์เอาไปเล่นเอง |

ตรวจจาก component และ slot ที่ใช้จริง ถ้าพร็อพที่จำเป็นรองรับต่างกัน ให้ระบุ fallback ที่แสดงผลได้บนเป้าหมายนั้น

## อ่านเพิ่มเติม

- [สูตรกำหนดหน้าตาคอมโพเนนต์](specifications/component-recipes.md)
- [Adapter สำหรับเว็บและ Material UI](adapters/mui.md)
- [Adapter สำหรับ React Native](adapters/native.md)
- [รายการคอมโพเนนต์และสิ่งที่ตรวจแล้ว](requirements/component-coverage.md)
