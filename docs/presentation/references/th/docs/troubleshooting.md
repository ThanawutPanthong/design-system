# แก้ปัญหาตรงไหนก่อน

| อาการ | สิ่งที่ควรเช็ก |
| --- | --- |
| คอมไพเลอร์ไม่รับไฟล์ | ใช้ pnpm validate:config ตามด้วยพาธ ดู JSON path และชนิดโทเคน ชื่ออ้างอิง หรือชื่อโหมด |
| แก้แล้วไม่เห็น recipe | สร้างผลลัพธ์ของเป้าหมายอีกครั้ง แล้วบิลด์หรือรีสตาร์ตแอป ตรวจว่าชี้ไฟล์ config ถูกตัว |
| SDK hook ขึ้น error ตอน render | ให้หน้าจออยู่ใต้ DesignSystemProvider ของฝั่งนั้น ใน Next.js ให้เรียก hook ใน client component |
| Next.js โหลดหน้าครั้งแรกแล้วสไตล์ช้า | ตรวจว่า App Router cache provider ครอบ Provider ธีม และค่าเริ่มต้น CSS กับโหมดที่ต้องการตรงกัน |
| Chromium เปิดไม่ได้ | ติดตั้ง Chromium และไลบรารีเครื่องตามคู่มือติดตั้ง |
| Native ไม่ขึ้นสไตล์ | ตรวจชนิด slot กับรายงานความสามารถของ iOS/Android ถ้าเป็นไปได้ให้เปิดบนเครื่องทดสอบ |
| ใช้ได้ใน workspace แต่แอปอื่นพัง | ลองติดตั้ง tarball ในแอปอิสระ ตรวจ declaration, peer และทางเข้าของแพลตฟอร์ม |

## อ่านเพิ่มเติม

- [ติดตั้ง workspace และนำ SDK ไปใช้](installation.md)
- [อ่านข้อความแจ้งปัญหาจากคอมไพเลอร์](compiler-diagnostics.md)
- [ใช้ธีมกับ Next.js App Router](nextjs-integration.md)
- [ใช้ธีมกับ React Native และ Expo](native-integration.md)
