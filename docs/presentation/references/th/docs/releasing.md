# สร้าง ตรวจ และเผยแพร่แพ็กเกจ

ชื่อชั่วคราวของแพ็กเกจในเครื่องคือ `@company/design-system` มีทางเข้า ESM แยก Web, Native, tokens และ schema พร้อม declaration ไฟล์ดีไซน์ และผลคอมไพล์ Manifest ตั้ง private และ UNLICENSED จนมีการอนุมัติ

## บิลด์และทดสอบ

ค่าเริ่มต้นอ่านเวอร์ชันจาก manifest ฝั่ง distribution และสร้าง `artifacts/company-design-system-1.4.0.tgz` ถ้าดีไซน์เปลี่ยนใช้ `--config path/to/design.json --version 1.4.1 --out-dir path/to/artifacts` ถ้าไฟล์มีเลขรุ่นเดิมแต่เนื้อหาต่างกัน ระบบจะรักษาของเก่าและแจ้ง error ถ้า byte เหมือนเดิมใช้ซ้ำได้ รายงานค่า integrity กับรายชื่อไฟล์ทุกครั้ง

CI ตรวจ config, compiler, lint, TypeScript, unit/integration, บันเดิล Native และภาพบน Chromium ก่อน `pnpm package:verify` ตัวตรวจสร้างไฟล์ฐานสองรอบเทียบกัน ติดตั้งจริงใน Node, Vite, Next.js และ Expo นอก workspace ตรวจ peer, declarations และบันเดิล แล้วบิลด์รุ่นฐาน รุ่นอัปเกรดสีม่วง และรุ่นย้อนกลับโดยคงโค้ดแอปเดิม เก็บไฟล์ด้วย `--out-dir` ได้

## เลือกเลขรุ่นและขออนุมัติ

ใช้ SemVer พิจารณาทั้งชนิดข้อมูล TypeScript พร็อพ ไลบรารีที่ต้องติด พฤติกรรม และหน้าตาที่เปลี่ยน การเพิ่ม token หรือ variant ที่เข้ากันได้อาจเป็น minor การแก้บั๊กที่เข้ากันได้อาจเป็น patch การลบ token เปลี่ยน peer ที่จำเป็น หรือเปลี่ยน layout เกินข้อตกลงอาจต้อง major บันทึกผลใน changelog และอธิบาย migration เมื่อแอปต้องแก้ตาม

ก่อนเผยแพร่ อนุมัติชื่อปลายทาง registry สิทธิ์เข้าถึง ใบอนุญาต รุ่น และไฟล์แน่นอน แล้วตรวจใหม่ เก็บ hash และบันทึกรุ่น ใช้ระบบยืนยันตัวตนของ registry ที่อนุมัติ ตรวจหลักฐานบนอุปกรณ์และขอบเขตของคอมโพเนนต์เสมอ ผู้ใช้ติดตั้งไฟล์หรือรุ่นที่อนุมัติแล้วบิลด์แอปใหม่

## ตัวอย่างโค้ดจากต้นฉบับ

```sh
pnpm install --frozen-lockfile
pnpm package:build
pnpm package:verify --out-dir artifacts
```

## อ่านเพิ่มเติม

- [distribution version](../distribution/package.json)
- [บันทึกการเปลี่ยนแปลง SDK](../distribution/CHANGELOG.md)
- [อัปเดตดีไซน์และย้อนรุ่น](migration-guide.md)
- [แผนงานและสถานะการพัฒนา](implementation-plan.md)
