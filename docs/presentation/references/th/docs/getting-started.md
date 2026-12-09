# เริ่มต้นใช้งาน

ระบบใช้ Universal JSON ไฟล์เดียวเพื่อสร้างธีม Material UI กับสูตรหน้าตา React Native เริ่มจากติดตั้ง workspace แล้วเปิดไฟล์อ้างอิงประกอบ

1. รัน `pnpm validate:config` จากโฟลเดอร์หลัก
2. ลอง `pnpm dev:web`, `pnpm dev:next` หรือ `pnpm dev:native` เพื่อเปิดแอปตัวอย่าง
3. เปลี่ยนโทเคนแล้วใช้ `pnpm compile:web` และ `pnpm compile:native` ก่อนโหลดแอปใหม่ ถ้าจะสร้างผลลัพธ์กลางใช้ `pnpm compile:design-system`
4. ตรวจหน้าตาของ Web ด้วยชุดทดสอบตัวอย่าง แล้วเทียบสิ่งที่เห็นกับค่าที่ตั้งไว้

ใช้เอกสารข้างล่างเป็นทางลัดสำหรับการติดตั้ง ตั้งค่าดีไซน์ นำไปใช้กับแอป สร้างคอมโพเนนต์เอง หา diagnostics หรือเช็กขอบเขตงานและการออกแพ็กเกจ

## อ่านเพิ่มเติม

- [ติดตั้ง workspace และนำ SDK ไปใช้](installation.md)
- [reference configuration](../configs/design-system.json)
- [การตรวจหน้าตา Web และ Native](visual-validation.md)
- [คู่มือดูและแก้ไฟล์ตั้งค่าดีไซน์](configuration-reference.md)
- [โทเคนดีไซน์](specifications/design-tokens.md)
- [สูตรกำหนดหน้าตาคอมโพเนนต์](specifications/component-recipes.md)
- [โหมดธีม](specifications/theme-modes.md)
- [ค่าที่ใช้เฉพาะแพลตฟอร์ม](specifications/platform-overrides.md)
- [ใช้ธีมกับ React และ Material UI](web-integration.md)
- [ใช้ธีมกับ Next.js App Router](nextjs-integration.md)
- [ใช้ธีมกับ React Native และ Expo](native-integration.md)
- [สร้างคอมโพเนนต์เอง](custom-components.md)
- [พร็อพสไตล์ที่แต่ละแพลตฟอร์มรองรับ](supported-properties.md)
- [อ่านข้อความแจ้งปัญหาจากคอมไพเลอร์](compiler-diagnostics.md)
- [แก้ปัญหาตรงไหนก่อน](troubleshooting.md)
- [รายการคอมโพเนนต์และสิ่งที่ตรวจแล้ว](requirements/component-coverage.md)
- [อัปเดตดีไซน์และย้อนรุ่น](migration-guide.md)
- [สร้าง ตรวจ และเผยแพร่แพ็กเกจ](releasing.md)
