# การตรวจหน้าตา Web และ Native

Vite, Next.js และ Expo ใช้รหัสตัวอย่างและค่าอ้างอิงร่วมกัน Web แสดงคอมโพเนนต์ MUI โดยตรง Expo แสดง Button กับ TextInput จาก Native SDK

| สถานการณ์ | ค่าที่ดู |
| --- | --- |
| ปุ่มหลักและตอนกด | สีพื้น สีเติม ความสูงขั้นต่ำ มุมโค้ง ตัวอักษร และระยะด้านข้าง |
| ปุ่ม disabled | กดไม่ทำงานและความทึบตาม config |
| ปุ่ม outline | เห็นเส้นขอบ พื้นใสบน Web และตรวจสี/ความหนาขอบ Native แยกสอง OS |
| ช่องกรอกได้รับโฟกัส | สีขอบ focus และความสูงขั้นต่ำ Web 44 CSS px, iOS 44 dp, Android 48 dp |
| ช่องกรอกมี error และโฟกัส | ขอบสี error หนา 2 หน่วย ฝั่ง Expo ลองกรอกอีเมลผิดแล้วคงโฟกัสไว้ |

## ภาพ Web จาก Chromium

ใช้ `DESIGN_SYSTEM_SCREENSHOTS=/tmp/design-system-screenshots pnpm test:web` ระบบตรวจแอป production ทั้งสอง ธีมสว่าง/มืด ขนาด 390 × 800 และ 1024 × 800 และ 4 สถานะ รวม 32 ภาพ PNG ตัวแปรใช้เก็บรูปเท่านั้น CI ยังตรวจค่าเสมอ

พิกเซลทึบที่สุ่มวัดคลาดเคลื่อนสี RGB ได้ไม่เกิน 2 ต่อช่อง ส่วนขนาดและ CSS ที่คำนวณต้องตรงค่า ทดสอบโดยปิด animation และซ่อน touch ripple ชั่วคราวเพื่อวัดสีปุ่มตอนกด เมื่อแก้ฟอนต์หรือการจัดวางให้ดูภาพรวมเพิ่มด้วยตา

## การตรวจ Native

`pnpm test` ตรวจค่าที่แปลงแล้วใน iOS/Android `pnpm test:native:components` ใช้ Jest mock ทดสอบ interaction ส่วน `pnpm test:native:bundle` ตรวจ production export ทั้งสอง ภาพบนอุปกรณ์ แป้นพิมพ์ VoiceOver TalkBack และขนาดตัวอักษรยังอยู่ในรายการตรวจจริง

## ตัวเลขประสิทธิภาพที่วัดในเครื่อง {#local-performance-baseline}

บน Node 22.23.5 สร้างผล MUI, iOS และ Android พร้อมกันใช้มัธยฐาน 21.58 ms และเปอร์เซ็นไทล์ 95 ที่ 25.29 ms จาก 20 รอบหลังวอร์ม 5 รอบ โดยไม่รวม I/O

| ไฟล์ production | ขนาดก่อนบีบอัด |
| --- | --- |
| Vite JavaScript entry | 437,950 ไบต์ |
| Next.js client ทั้งหมด | 826,187 ไบต์ |
| iOS Hermes | 1,609,938 ไบต์ |
| Android Hermes | 1,614,976 ไบต์ |

ขนาดรวมไลบรารีของแอปตัวอย่าง การวัดเวลาเปิดแอป เฟรม และหน่วยความจำ Native ยังต้องใช้อุปกรณ์

## อ่านเพิ่มเติม

- [Fixtures](../packages/visual-fixtures/fixtures.json)
- [แผนงานและสถานะการพัฒนา](implementation-plan.md)
