# คู่มือดูและแก้ไฟล์ตั้งค่าดีไซน์

เริ่มจากสำเนาไฟล์เทมเพลตที่แก้ได้ ดูไฟล์อ้างอิงถ้าอยากเห็น Button และ TextInput แบบครบ แล้วเปิด JSON Schema เพื่อดูชื่อฟิลด์ ชนิด และรูปแบบค่าที่รองรับ

| ฟิลด์ | ใช้ทำอะไร |
| --- | --- |
| $schema / schemaVersion | พาธ schema สำหรับ editor และเลขรุ่นของรูปแบบข้อมูล |
| metadata | ชื่อ รุ่น และรายละเอียดของดีไซน์ |
| tokens | ค่าที่มีชนิดและชื่ออ้างอิง |
| themes | โหมดตามชื่อ ค่าเริ่มต้น และการจับคู่โหมดสว่างกับมืดของเครื่อง |
| breakpoints | จุดเปลี่ยนตามความกว้างจอ |
| components | slot ค่าตั้งต้น รูปแบบ สถานะ และกฎตามความกว้าง |
| platformOverrides | ค่าที่ใช้เฉพาะแพลตฟอร์ม |

รัน `pnpm validate:config path/to/design.json` เพื่อเช็กทั้งโครงสร้าง alias วงจร โหมด และกฎของคอมโพเนนต์

## ตัวอย่างเกมพิกเซลสีส้ม {#orange-pixel-arcade-example}

Ember Arcade ใช้โทนส้มเข้มและโหมดสว่าง มุมเหลี่ยม ตัวอักษรแบบกว้างเท่ากัน และเงาแข็งที่สั้นลงเมื่อกดปุ่ม TextField มีขอบชัดและสี error แยก ส่วนการจัดหน้าและรูปไฟพิกเซลอยู่ใน playground

รัน `pnpm dev:retro` แล้วเปิด `/retro.html` ตาม URL ของ Vite แก้ JSON แล้วรันใหม่เพื่อสร้าง preset หากอยากกลับตัวอย่างหลัก ให้หยุด Vite แล้วรัน `pnpm dev:web`

## อ่านเพิ่มเติม

- [the editable template](../configs/design-system.template.json)
- [the reference design](../configs/design-system.json)
- [JSON Schema](../configs/design-system.schema.json)
- [รูปแบบ Universal Design System JSON 1.0.0](specifications/universal-design-system.md)
- [เลขรุ่นของ schema และดีไซน์](specifications/schema-versioning.md)
- [Ember Arcade](../configs/design-system.retro.json)
