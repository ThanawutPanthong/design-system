# แยกทางเข้า SDK ตามวิธีใช้

ใช้ ESM tarball เดียว แยก web, native, tokens และ schema เป็น subpath แต่ละทางเข้ามี JavaScript และ declarations ของตัวเอง อ้างไฟล์ JavaScript แบบระบุชัดเพื่อให้ NodeNext และ bundler หา type ได้ Web declarations มี MUI augmentation และ Native มีชนิดของ resolver

React และ framework เป็น peer ตามแพลตฟอร์ม จึงเปิดอ่าน tokens/schema จาก Node ได้โดยไม่ลง React ส่วน schema ใช้ Ajv และ jsonc-parser คอมไพเลอร์สร้าง Web, iOS และ Android จาก config identity เดียวกัน archive ตัด source map ของ SDK ออก การตรวจใช้ map ที่แอปผู้ใช้สร้าง เก็บ Next.js client boundary และใส่ config, metadata และรายงานไว้ให้ตรวจ ชื่อ registry สิทธิ์ ใบอนุญาต และอนุมัติ publish เป็นการตัดสินใจแยก

## อ่านเพิ่มเติม

- [สร้าง ตรวจ และเผยแพร่แพ็กเกจ](../../releasing.md)
