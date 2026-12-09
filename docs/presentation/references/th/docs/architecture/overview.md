# ภาพรวมระบบ

ข้อกำหนดหลักอยู่ใน `PROJECT_SPEC.md` ตอนเริ่มเฟส 0 มีเพียงข้อกำหนดกับ `AGENTS.md` ยังไม่มีโค้ด ประวัติ Git workspace หรือ CI

## เส้นทางจากไฟล์ไปถึง SDK

1. Universal JSON ผ่าน schema และการตรวจความสัมพันธ์ แล้ว Core หาค่าโทเคนจริงและจัดลำดับกฎ
2. ตัวคอมไพล์ส่งข้อมูลกลางชุดเดียวกันให้ตัวแปลง MUI และ Native โดย Native แยก iOS กับ Android
3. Web ได้ธีม MUI ส่วน Native ได้ recipe สำหรับคอมโพเนนต์ แอปยังใช้โทเคนและ schema แยกได้
4. ตัวแพ็กเกจรวมผลลัพธ์เป็น SDK แบบมีเลขรุ่นหนึ่งชุด แอปติดตั้งรุ่นที่ต้องการแล้วบิลด์ใหม่

ตัวคอมไพล์บันทึกเวอร์ชัน schema และ compiler ค่าแฮชของดีไซน์ และรายงานปัญหา ตัว Provider เลือกธีมที่สร้างไว้แล้ว และตอบสนองต่อโหมดของระบบ ขนาดหน้าจอ และการใช้งาน

## ใครรับผิดชอบอะไร

Schema ดูรูปแบบข้อมูล Core ตรวจชื่ออ้างอิงและเงื่อนไข แล้วใช้ค่าธีมก่อนตาม alias ข้อมูลกลางเก็บค่าแบบมีชนิด พาธต้นทาง และเงื่อนไขที่ต้องตัดสินใจตอนรัน ตัวแปลงรับข้อมูลนี้พร้อมรายละเอียดของเป้าหมาย จากนั้นสร้างไฟล์พร้อมรายงาน

Recipe คือกฎสำหรับรูปแบบและสถานะของคอมโพเนนต์ Slot คือส่วนย่อย เช่น ตัวปุ่มหรือขอบช่องกรอก ส่วน theme mode คือชุดค่าที่ทับโทเคน ใช้ system mode เพื่อเลือกตามการตั้งค่าของเครื่อง การผสม brand หรือ density แบบเลือกแยกแกนยังเป็นเรื่องในอนาคต

เริ่มยืนยันจาก Button และ TextInput ชุดเดียว โดย Web ใช้ MUI TextField สำหรับ TextInput ตรวจสถานะร่วม การทับสไตล์ของแอป และการส่งต่อ event กับ ref บน Native แล้วจึงลองติดตั้งไฟล์แพ็กเกจในแอปอิสระก่อนขยายจำนวนคอมโพเนนต์

Universal JSON เป็นสัญญาสำหรับเครื่องมือดึงดีไซน์ในอนาคต แยกเลขรุ่น schema ดีไซน์ คอมไพเลอร์ และ SDK ออกจากกัน Figma ระบบตั้งค่าจากระยะไกล และโครงสร้างพื้นฐานของบริการอยู่นอกขอบเขตปัจจุบัน

## ตัวอย่างโค้ดจากต้นฉบับ

```mermaid
flowchart LR
    JSON[Universal JSON] --> Schema[Structural validation]
    Schema --> Core[Semantic validation and universal resolution]
    Core --> Normalized[Normalized design system]
    Normalized --> MUI[MUI adapter]
    Normalized --> RN[Native adapter]
    MUI --> Web[Generated MUI options and Web SDK]
    RN --> Native[Generated Native recipes and Native SDK]
    Normalized --> Shared[Tokens and schema entry points]
    Web --> SDK[One versioned npm package]
    Native --> SDK
    Shared --> SDK
```

## อ่านเพิ่มเติม

- [ข้อกำหนดหลักของ Universal Design System SDK](../../PROJECT_SPEC.md)
- [แผนงานและสถานะการพัฒนา](../implementation-plan.md)
