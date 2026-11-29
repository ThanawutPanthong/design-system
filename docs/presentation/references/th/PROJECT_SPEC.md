# ข้อกำหนดหลักของ Universal Design System SDK

ฉบับภาษาไทยนี้เรียบเรียงตามหัวข้อหลักของสเปกเพื่อให้อ่านได้ง่าย ใช้ปุ่ม English เมื่อต้องการดูข้อกำหนดและตัวอย่างฉบับเต็ม

## 1–7 ภาพรวมและกติกาการพัฒนา

เป้าหมายคือให้ทีมเปลี่ยนดีไซน์จาก Universal JSON ชุดเดียว แล้วสร้าง SDK สำหรับเว็บ React ที่ใช้ Material UI และสำหรับ React Native บน iOS/Android ค่าธีมและหน้าตาต้องมาจากแหล่งเดียวกัน โดยแอปยังใช้ความสามารถของแต่ละแพลตฟอร์มได้ตามปกติ

- เว็บใช้คอมโพเนนต์ MUI, ThemeProvider, props, slots และ `sx` ของจริง มีตัวอย่างทั้ง Vite และ Next.js
- มือถือใช้ React Native primitives เก็บ ref, callback, คีย์บอร์ด, การสัมผัส และ accessibility ไว้ที่ตัวควบคุม ใช้ override ตาม iOS/Android เมื่อจำเป็น
- Schema ตรวจ config, Core ตีความ token/ธีม/recipe และ compiler ส่งข้อมูลไปยัง adapter แยก ผลที่ได้ถูกแพ็กให้แอปติดตั้งและนำไปบิลด์
- ขอบเขตรวม schema, Core, compiler, platform adapters, คอมโพเนนต์ Native, playground, เอกสารและแพ็กเกจ การสร้าง visual editor หรือระบบจัดการดีไซน์ครบวงจรอยู่นอกงานช่วงนี้
- พัฒนาตามลำดับเฟส ตรวจขอบเขต dependency รักษาสัญญาข้อมูล ใช้การทดสอบกับพฤติกรรมสำคัญ และบันทึกการตัดสินใจที่กระทบผู้ใช้ เลือก dependency จากหลักฐานความเข้ากันได้ ใช้ TypeScript และ pnpm/Nx สำหรับ workspace

## เฟส 0 ทำความเข้าใจโจทย์และเลือกแนวทาง

สำรวจ repo และผู้ใช้ก่อนลงมือ เลือกแพลตฟอร์มและช่วงรุ่นเริ่มต้น รูปแบบ token โหมดธีม ขอบเขตคอมโพเนนต์ และการทดสอบ ยืนยันประเด็นที่มีผลใหญ่กับเจ้าของโครงการ บันทึกความเสี่ยง ทางเลือก เกณฑ์รับงาน และสิ่งที่ยังตัดสินไม่ได้ แล้วเสนอแผนก่อนเริ่มเฟส 1

## เฟส 1 ตั้ง workspace

จัดแพ็กเกจ `schema`, `core`, `compiler`, `mui-adapter`, `native-adapter`, `native-components` และ SDK พร้อม playground กำหนดทิศ dependency ให้ Core ไม่ดึง framework ให้ app ไม่ดึงเครื่องมือ build และให้ Web/Native ทำงานแยกกัน ตั้ง lockfile, lint, typecheck, test, build และ CI ให้เริ่มจาก checkout ใหม่ได้

## เฟส 2 นิยาม Universal JSON

กำหนด JSON Schema, TypeScript, ตัวอย่างอ้างอิง, template และกติกา migration จัด token เป็น primitive (สี ระยะ ฟอนต์ motion และค่าออกแบบ), semantic (ชื่อแทนบทบาท) และ component (ค่าเฉพาะที่ใช้ใน recipe) กำหนด alias ชนิดค่าและรูปแบบ DTCG ที่รองรับ ตรวจอ้างอิงหาย วงจร ชนิดและ unit ที่ผิด

ประกาศโหมดธีมด้วยชื่อ รวมค่า base กับ override กำหนด slot, variant, responsive rule, compound และ state ของ recipe ให้ชัด ระบุ override ของแพลตฟอร์มและเวอร์ชัน schema ให้ config รุ่นเก่าได้รับการรองรับหรือข้อความที่บอกวิธีแก้

## เฟส 3 สร้าง Core

แยกส่วนอ่าน token และ alias, เลือกธีม, เลือก recipe ตาม variant/ขนาด/state และรวมสไตล์ตามลำดับที่อธิบายได้ รักษาหน่วยจนถึง adapter ใช้ input เดิมแล้วได้ผลเดิม ตรวจโหมดและค่าที่ผิดด้วย diagnostics และทดสอบกรณีสถานะซ้อนกันโดยไม่ต้องโหลด UI framework

## เฟส 4 สร้าง compiler

ตรวจและ normalize ก่อนเริ่มสร้าง เลือก target กับ profile ความสามารถ ตรวจว่าแต่ละ token/property/slot ใช้ได้ แปลงได้ ใช้ fallback ได้ หรือรายงานว่าไม่รองรับ ค่า optional ที่ข้ามต้องมีข้อมูลตรวจสอบ ค่า required ที่ไม่มีทางใช้ต้องหยุดบิลด์ สร้าง preset, declarations, metadata และ compatibility report ให้ทำซ้ำได้ เผยแพร่ผลเมื่อขั้นตอนทั้งหมดผ่าน

## เฟส 5 เชื่อมกับ Material UI

แปลง palette, typography, spacing, shape, shadows, breakpoints, motion และ z-index ให้ MUI สร้าง registry ที่บอกว่า recipe ลงที่ component key, slot หรือ state ใด เริ่มตรวจ Button กับ TextField และติดตามรายการเพิ่มเติมแยกกัน ธีมต้องส่งผลพร้อมกันใน Vite และ Next.js โดยรองรับ Emotion cache, CSS ที่เซิร์ฟเวอร์สร้าง, hydration, โหมดระบบ และ override จากแอป

## เฟส 6 เชื่อมกับ React Native

สร้าง preset iOS/Android และสไตล์ชนิด View/Text/Image แปลงขนาดเป็นหน่วย logical ให้ native text ขยายตามการตั้งค่าเอง เมื่อค่า CSS ใช้ไม่ได้ให้บันทึกความสามารถและ fallback ใช้ appearance และขนาดจากเครื่อง รวม event เพื่อเลือก pressed/focus/disabled และ state อื่นที่รองรับจริง

## เฟส 7 ทำไลบรารีคอมโพเนนต์ Native

เริ่มจาก Button และ TextInput ที่ใช้งานได้ครบ จากนั้นขยายตามกลุ่มพื้นฐาน โต้ตอบ แสดงผล/แจ้งสถานะ หน้าลอย/นำทาง และขั้นสูง รักษา Native API, refs, callbacks, keyboard, accessibility และความสามารถ override ของแอป ต้องมี type, recipe, ตัวอย่าง และหลักฐาน CSS/Native ตามขอบเขต ปิดการกดโดยตรงเมื่อ Button disabled/loading และแยก read-only กับ disabled ใน TextInput

## เฟส 8 สร้าง playground และตรวจภาพ

ใช้ Vite, Next.js และ Expo กับกรณีอ้างอิงร่วมกัน แยกตรวจ schema, Core, compiler, adapters, Native components และแอปที่ติดตั้ง SDK ตรวจ Web ทั้ง SSR, hydration, หน้าตาและ interaction บน Native ให้เพิ่มหลักฐานจาก iOS/Android เช่น scaling, gesture, คีย์บอร์ด และ screen reader เอกสารต้องพาผู้อ่านเริ่มใช้ ติดตั้ง ปรับ config และวิเคราะห์ข้อผิดพลาดได้

## เฟส 9 แพ็กและออกรุ่น

แยก export web/native/tokens/schema พร้อม type ใช้ dependencies ตามแพลตฟอร์ม เก็บ snapshot กับ SDK เพื่อให้ตรวจย้อนหลังได้ ทดสอบการติดตั้งในแอปอิสระ ตรวจ bundle และทำ upgrade/rollback ด้วยเลขรุ่นคงที่ ใช้ SemVer, changelog และหลักฐานการบิลด์ การเผยแพร่ใช้ registry และสิทธิ์ที่อนุมัติ

## 8–12 ข้อกำหนดที่ใช้ตลอดโครงการ

- ตรวจ config และข้อมูลภายนอกก่อนใช้ จำกัดขนาด และรายงานตำแหน่งที่แก้ได้ รักษาความลับและตรวจ dependency ก่อนปล่อย
- เตรียมค่าคงที่ไว้ตอน compile ลดงานใน runtime และป้องกัน Web/Native หลุดเข้า bundle ของอีกฝั่ง
- แยก error ที่ทำให้บิลด์หยุดจากคำเตือน รายงานรหัส ตำแหน่ง เป้าหมาย และ fallback ที่ใช้
- Universal JSON เป็นแหล่งข้อมูลเดียว Core เป็นอิสระ และแต่ละ adapter คงข้อจำกัดของแพลตฟอร์ม
- ก่อนเรียกว่างานเสร็จ ต้องตรวจ config, ธีม, คอมโพเนนต์, การเข้าถึง, แอปผู้ใช้ และการแพ็กตามขอบเขตที่ตกลง เก็บหลักฐานและงานค้างไว้ด้วย

## 13–16 รายงานและประสบการณ์นักพัฒนา

เมื่อจบเฟส สรุปสิ่งที่ทำ ไฟล์ การตัดสินใจ การทดสอบ ข้อจำกัด คำถาม และเงื่อนไขก่อนขยับต่อ ใช้เอกสารทางการที่สเปกระบุสำหรับ API และเวอร์ชัน ขั้นตอนของคนใช้ SDK คือเลือกหรือแก้ JSON → ตรวจและ compile → ทดลองใน playground → สร้างแพ็กเกจ → ติดตั้งในแอป → ตรวจซ้ำตั้งแต่หน้าตาจนถึง bundle เริ่มงานด้วยการอ่านสเปกและทำเฟส 0 ให้ครบก่อน
