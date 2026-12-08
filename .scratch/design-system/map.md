# Map: Design System กลางของแผนก (Figma → code)

Label: wayfinder:map

## Destination

Spec ไว้คุยกับหัวหน้า: แนวทางที่เลือกและเหตุผล, ขอบเขต MVP, flow ส่งงาน designer → dev, วิธีแจกจ่าย และใครดูแล
หัวหน้าไม่ได้กำหนด deadline แค่บอกให้ research ก่อนแล้วค่อยมาคุยกัน

## Notes

- งานนี้เป็นการวางแผน ยังไม่ลงมือ build lib จริง
- ทีมงาน: ผู้ใช้กับเพื่อน 1 คน (2 คน) เป็นเจ้าของ lib
- ทีม dev: React web (ส่วนใหญ่ใช้ MUI) และ React Native
- มี private npm registry ให้ publish แล้ว
- Figma แพลน Enterprise (ผู้ใช้มี Dev seat): Variables REST API อ่านได้, Code Connect ใช้ได้หลาย framework
- ศัพท์ที่ใช้ร่วมกัน: ดู `GLOSSARY.md` ที่ root ของ folder นี้
- Grilling tickets: เรียก skill `grilling` + `domain-modeling`

ตกลงกันแล้วตอน chart map:
- MVP ทำ web ก่อน RN ได้แค่ tokens ส่วน component ฝั่ง RN เป็นเฟส 2
- Tokens sync จาก Figma อัตโนมัติ ส่วน component เขียนเอง (ให้ AI ช่วยร่างได้) แล้วค่อยผูกกลับไปที่ Figma
- Tokens เก็บเป็น JSON กลางชุดเดียว แล้วใช้ adapter แปลงเป็น theme ของแต่ละ lib (ตามที่เพื่อน research มา)
- เมื่อ token เปลี่ยน ให้เปิด PR อัตโนมัติ dev + designer รีวิว แล้ว publish เป็น version ใหม่ ห้ามแก้แล้ว push ตรง
- ทีมนำร่องคือทีม web ที่กำลังเริ่มโปรเจกต์ใหม่
- ใช้ Storybook เป็นหน้าเอกสารกลาง

ตกลงเพิ่มเมื่อ 2026-12-04 (ผู้ใช้สั่ง):
- **ขอทำ token package ตัวจริงในเครื่องก่อน** (ตอนนี้อยู่ที่ `packages/figma-tokens/`) ข้อนี้ยกเว้นจากหลัก "วางแผนอย่างเดียว" ส่วน Azure pipeline, publish และ component ยังไม่ทำ
- **สมมติไปก่อนว่าไฟล์ Figma "Design-System" เป็นต้นทาง** ยังรอ designer ยืนยัน เพราะไฟล์นี้ยังไม่เคย publish (ดู [ลองยิง Figma API ด้วย plan token จริง](issues/10-verify-figma-api-with-plan-token.md))
- **adapter ทำตาม MUI ตัวล่าสุด (v9)** ส่วน version เก่ายังไม่ได้ทดสอบ
- ชื่อ package ชั่วคราว `@ds/tokens` ค่อยเปลี่ยนเป็น scope ของบริษัทตอน publish

ตกลงเพิ่มเมื่อ 2026-12-08 (ผู้ใช้สั่ง):
- **รวมกับ SDK ของเพื่อน (`yakginbuffet`) เป็น repo นี้ repo เดียว** เพราะดูแลด้วยกัน ดู [spec](../../docs/superpowers/specs/2026-12-08-merge-figma-tokens-and-sdk-design.md)
- **MUI และ React Native ใช้ SDK ทางเดียว** `@ds/tokens` เหลือแค่ CSS กับ JS ข้อนี้แทน output MUI/RN ที่เขียนไว้ในตั๋ว 07

## Decisions so far

<!-- one line per resolved ticket: [title](issues/NN-slug.md): gist -->
- [React web กับ React Native ใช้ component ร่วมกันได้แค่ไหน](issues/02-web-rn-shared-components.md): แชร์แค่ tokens (Style Dictionary + custom transform ฝั่ง RN) แล้วแยก component ตามแพลตฟอร์ม ส่วน universal lib ไม่เข้ากับ MUI และยังเปลี่ยนเร็วเกินไปสำหรับทีม 2 คน
- [Figma แต่ละแพลนดึง token และผูกโค้ดได้แค่ไหน](issues/01-figma-plan-capabilities.md): Variables REST API ได้แค่ Enterprise ส่วนแพลนอื่นดึง token ผ่าน plugin (TokensBrücke ฟรี ได้ DTCG และ push Git ได้ / Tokens Studio ถ้าจะ sync แบบหลายไฟล์ต้องจ่าย) ส่วน Code Connect ใช้ได้ตั้งแต่ Professional แต่ได้แค่ 1 library + 1 framework ที่ active
- [CI จะ login เข้า Figma API ด้วยอะไรดี](issues/08-ci-figma-auth.md): ใช้ plan access token ที่ org admin สร้าง (ไม่ผูกกับคน อายุนานสุด 365 วัน ล็อกให้เข้าแค่ไฟล์ DS ได้) แทน PAT ที่อายุนานสุด 90 วันและผูกกับตัวเจ้าของ แต่ยังต้องลองยิง GET variables ด้วย token จริงก่อน เพราะ docs ไม่ได้ยืนยันตรงๆ
- [ตรวจไฟล์ Figma และแพลนของบริษัทกับ designer](issues/03-audit-figma-with-designer.md): ไฟล์ใช้ Variables เต็มที่และทำ variants ครบ ให้ใช้ไฟล์นี้ไฟล์เดียวเป็นต้นทาง (ต้องแก้จุดที่ผูกกับ library ไฟล์อื่น 9 จุด) theme มีแค่ Light/Dark ไม่ต้องสลับ brand ส่วน mode ของ spacing คือ breakpoint (agent ตัดสินแทน designer ตามที่ผู้ใช้สั่ง ยังต้องให้ designer รับทราบ)
- [Figma หรือ code ที่เป็นต้นฉบับ](issues/05-source-of-truth.md): token ใช้ Figma เป็นต้นฉบับ sync ทางเดียวผ่าน PR, component ให้ Figma ดูแลหน้าตา ส่วน code ดูแล API/พฤติกรรม/a11y, ของที่แก้ใน Figma แต่ยังไม่ merge ถือเป็น draft ส่วนของจริงคือ version ที่ publish แล้ว
- [Pipeline จาก Figma ไปถึง package token](issues/07-token-pipeline.md): designer publish แล้วกด Run pipeline บน Azure DevOps ให้ script ดึง Variables API + styles มาทำเป็นไฟล์ DTCG แล้วเปิด PR พอ merge ก็ publish ขึ้น Azure Artifacts อัตโนมัติ ส่วน Style Dictionary สร้าง CSS vars/TS/MUI/RN ไม่เปิดให้ใช้ Primitive Token ตรงๆ และยังต้องลองยิง API จริงอีกที

## Not yet specified

- **กลยุทธ์ component ฝั่ง RN (เฟส 2)**: จะชัดหลังรู้ผล research เรื่อง web + RN ใช้ component ร่วมกัน
- **โครงสร้าง repo และการออก version**: monorepo ไหม แยก package ยังไง ใช้ semver แบบไหน และจะแจ้งทีมยังไงเมื่อมี breaking change (ตกลงแล้วว่า repo อยู่บน Azure DevOps และ merge = publish อัตโนมัติ ดูตั๋ว 07)
- **Code Connect และ Storybook**: ทำได้แค่ไหนขึ้นอยู่กับแพลน Figma
- **การรับงานจากทีมอื่น**: ทีมอื่นขอ component ใหม่หรือส่ง PR มาได้ยังไง ในเมื่อมีคนดูแลแค่ 2 คน
- **การย้ายโปรเจกต์ MUI เดิม**: จะค่อยๆ ย้ายโปรเจกต์ที่มีอยู่แล้วมาใช้อย่างไร
- **รูปแบบเอกสาร spec**: จะเขียน spec ที่ส่งหัวหน้าออกมาหน้าตาแบบไหน

## Out of scope

- ลงมือ build และ publish lib จริง ทำหลังหัวหน้าอนุมัติ spec แล้ว
- Gen โค้ด component จาก Figma อัตโนมัติ เพราะเครื่องมือที่มีตอนนี้ได้โค้ดคุณภาพไม่ถึงระดับ lib กลาง
- ทำ theme หลาย brand (atta, eec) palette ของสอง brand นี้เป็นแค่แหล่งสีของ `semanticColor` ไม่ได้เป็น theme แยก ดู [ตรวจไฟล์ Figma และแพลนของบริษัทกับ designer](issues/03-audit-figma-with-designer.md)
