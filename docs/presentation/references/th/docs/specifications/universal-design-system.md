# รูปแบบ Universal Design System JSON 1.0.0

Universal JSON เป็นแหล่งข้อมูลหลัก Schema ใช้ JSON Schema Draft 2020-12 เปิดไฟล์อ้างอิงเพื่อดู Button และ TextInput หรือเริ่มจากเทมเพลตที่ตรวจผ่านแล้ว

| ฟิลด์บนสุด | ความหมาย |
| --- | --- |
| schemaVersion | รุ่นรูปแบบที่ต้องระบุ ปัจจุบันรับ 1.0.0 |
| metadata | ชื่อดีไซน์และเลขรุ่นของไฟล์ เพิ่มคำอธิบายได้ |
| tokens | กลุ่ม primitive, semantic และ component ที่มีข้อมูล |
| themes | โหมดตามชื่อ ค่าเริ่มต้น และการจับคู่โหมดตามระบบ |
| components | สูตรหน้าตาอย่างน้อยหนึ่งรายการ |
| breakpoints | ชื่อเกณฑ์ความกว้างที่อ้างโทเคนขนาด |
| platformOverrides | ค่าโทเคนและสไตล์แยกสำหรับแพลตฟอร์ม |
| extensions | metadata ที่มี namespace แบบกลับชื่อโดเมน |
| $schema | พาธให้ editor ช่วยตรวจ เช่น ./design-system.schema.json |

ชื่อแยกตัวพิมพ์เล็กใหญ่ ใช้อักษร ASCII ตัวเลข ขีดกลาง และขีดล่าง มี 1–64 ตัวและขึ้นต้นด้วยอักษรหรือตัวเลข Alias คั่นชื่อด้วยจุด ระบบกันคีย์อันตรายทุกระดับ รวมทั้งใน extensions ข้อมูลเสริมเป็น JSON สำหรับเก็บ metadata

## การตรวจไฟล์

รัน `pnpm validate:config` จาก root เพื่อตรวจไฟล์ในโปรเจกต์ หรือส่งพาธไฟล์ที่ต้องการตรวจ ถ้าไม่ผ่าน โปรแกรมออกด้วยสถานะผิดพลาดและบอกไฟล์ JSON Pointer รหัสปัญหา โหมด และแพลตฟอร์มที่เกี่ยวข้อง

`parseDesignSystem` รับข้อความ UTF-8 ที่ยังไม่น่าไว้ใจ ส่วน `validateDesignSystem` รับข้อมูล JSON ที่ parse มาแล้ว ระบบกันคีย์ซ้ำ คอมเมนต์ comma ท้ายรายการ และไฟล์ใหญ่เกินไป ฝั่ง object ปฏิเสธวงจร อาร์เรย์ที่มีรู ตัวอ่านค่าแบบ accessor prototype กำหนดเอง และตัวเลขไม่จำกัด ทั้งสองทางจำกัดความลึก จำนวน node, container และโทเคน ผลตรวจคืน input ที่ผ่านตาม reference เดิม ให้ถือเป็น snapshot และตรวจใหม่หลังแก้สำเนา

## สำหรับเครื่องมือส่งออกในอนาคต

เครื่องมือควรส่ง JSON UTF-8 ที่สร้างซ้ำได้ แปลงรหัสคงที่จากต้นทางเป็นพาธโทเคนและ slot ที่ตรวจได้ ระบุ token leaf แบบมีชนิด รักษา alias การอ้างอิง และตัวตนของโทเคน ข้อมูลเฉพาะเครื่องมือให้อยู่ใน extensions เรียงคีย์สม่ำเสมอและรักษาลำดับอาร์เรย์ recipe ใช้ CLI เดิมตรวจข้อมูลได้โดยไม่ต้องติด React หรือโหลดตัวแปลง

## อ่านเพิ่มเติม

- [schema](../../configs/design-system.schema.json)
- [reference configuration](../../configs/design-system.json)
- [editable template](../../configs/design-system.template.json)
- [โทเคนดีไซน์](design-tokens.md)
- [โหมดธีม](theme-modes.md)
- [สูตรกำหนดหน้าตาคอมโพเนนต์](component-recipes.md)
- [ลำดับตัดสินสไตล์เมื่อสถานะเปลี่ยน](state-resolution.md)
- [ค่าที่ใช้เฉพาะแพลตฟอร์ม](platform-overrides.md)
- [เลขรุ่นของ schema และดีไซน์](schema-versioning.md)
