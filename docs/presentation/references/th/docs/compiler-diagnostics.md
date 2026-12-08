# อ่านข้อความแจ้งปัญหาจากคอมไพเลอร์

ใช้ `pnpm validate:config path/to/design.json` เพื่อดูข้อผิดพลาดในไฟล์ต้นทาง คำสั่งคอมไพล์จะแจ้งเพิ่มว่ากฎส่วนไหนใช้กับเป้าหมายได้

| รหัส | ความหมายและวิธีทำต่อ |
| --- | --- |
| FALLBACK_APPLIED | ใช้ค่าทดแทนที่ตั้งไว้ เปิดรายงานดูค่าที่ถูกสร้าง |
| REQUIRED_PROPERTY_UNSUPPORTED | ไม่มีวิธีแปลงค่าจำเป็นให้เป้าหมายนี้ แก้ค่าหรือใส่ fallback ที่รองรับ |
| UNSUPPORTED_PROPERTY / UNSUPPORTED_COMPONENT_STATE / UNSUPPORTED_NATIVE_TOKEN | ข้ามค่าที่เป็นตัวเลือก ดูแพลตฟอร์ม property และพาธที่เกี่ยวข้อง |
| MUI_SYSTEM_GLOBAL_VALUES | ค่ากลางของโหมดตามระบบที่อยู่นอก palette ต่างกัน ใน system mode ใช้ค่าฝั่งสว่าง ถ้าเลือกโหมดตามชื่อจะใช้ค่าของโหมดนั้น |

รายงานแสดงระดับความรุนแรง รหัส พาธต้นทาง และเป้าหมายเมื่อเกี่ยวข้อง ดูไฟล์ `reports/compilation-report.json` กับ `reports/compatibility-report.json` เมื่อต้องการอ่านด้วยโปรแกรม

## อ่านเพิ่มเติม

- [ตัวคอมไพล์และสัญญาของตัวแปลง](architecture/compiler.md)
