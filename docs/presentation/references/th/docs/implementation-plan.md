# แผนงานและสถานะการพัฒนา

ฉบับไทยเรียบเรียงตามลำดับงานในบันทึก ใช้ปุ่ม English เพื่อดูรายละเอียดเดิมทั้งหมด รวมถึงผลทดสอบ ค่า SHA-256 และเกณฑ์ผ่านรายข้อ

## ความคืบหน้าทีละเฟส

| เฟส | งานที่ทำและสถานะ |
| --- | --- |
| 0 วางแผน | เจ้าของยืนยันว่าเริ่มระบบใหม่ ทบทวนขอบเขต บันทึกความเสี่ยงและแนวทาง |
| 1 พื้นฐาน repo | ตรวจผ่านบน Node 22.23.5 และ pnpm 10.34.2 ตั้ง workspace, Nx, TypeScript, lockfile, CI และกฎ dependency |
| 2 JSON contract | ตรวจ schema, template, reference และ semantic diagnostics อนุมัติ DTCG subset, โหมดแบบ snapshot, WCAG 2.2 AA ของเว็บ และการตรวจ Native accessibility |
| 3 Core | ตรวจการ resolve alias, theme, recipe, state และลำดับสไตล์ เจ้าของมอบให้ทีมใช้ลำดับที่บันทึกไว้ |
| 4 Compiler | ตรวจ adapter contract, capability, diagnostics และ artifact ของแต่ละ target |
| 5 Web | ชุดแรก Button กับ TextField ตรวจผ่านบน MUI 9.6.0 ทั้ง Vite/Next.js Mapping เฉพาะตัวสำหรับรายการอื่นยังเปิดอยู่ |
| 6 Native adapter | สร้าง iOS/Android preset, state/responsive resolver, typed styles, theme hooks และตรวจการแยก dependency |
| 7 Native components | พื้นฐานสิบตัวและโต้ตอบเจ็ดตัวทำแล้ว ตรวจอัตโนมัติและ export แล้ว เหลือการทดสอบอุปกรณ์และขอบเขตเพิ่มเติม |
| 8 Playground และภาพ | ชุดแรกผ่านการตรวจในสภาพแวดล้อมที่มี ใช้ fixture ร่วม ตรวจภาพและ computed styles ใน Chromium ตรวจ Expo export กับ Metro ทั้งสองระบบ |
| 9 แพ็กเกจ | ผ่านการแจกแบบไฟล์ local และทดสอบ consumer อิสระ การเผยแพร่ registry ยังรออนุมัติ |

## หลักฐานสำคัญของ Native

จุดตรวจ Button กับ TextInput ดูทั้งพฤติกรรมดั้งเดิมและสไตล์จาก recipe การทดสอบตรวจ props, callbacks, refs, disabled/loading, typing และ composable style ชุดทดสอบอัตโนมัติและ export ครอบคลุมทั้งสองระบบ ส่วนขั้นอุปกรณ์ต้องบันทึก OS/รุ่น เครื่องหรือ simulator ธีมและ font scale แล้วตรวจการกด การโฟกัส การเลื่อน คีย์บอร์ด การเลือกข้อความ VoiceOver และ TalkBack

ต่อมาเพิ่ม View, Text, Pressable, Image, ScrollView, Stack, HorizontalStack, VerticalStack, Spacer และ Divider เป็นรุ่นทดสอบ 1.2.0 เพิ่ม recipe แบบ optional เพื่อให้ config รุ่นเดิมใช้งานได้ schema ยังเป็น 1.0.0

ตัวอย่าง Ember Arcade แสดงการใช้ Universal JSON ทำธีมส้มแบบเกมย้อนยุค ช่วยเห็นผลจากการเปลี่ยน token และ recipe ข้าม Vite, Next.js และ Expo ชุดโต้ตอบเพิ่ม IconButton, Switch, Checkbox, Radio และ SearchInput รวมกับ Button และ TextInput เป็นเจ็ดตัว บันทึกชุดอัตโนมัติครั้งนั้นผ่าน 78 รายการ

## แพ็กเกจและการเปลี่ยนธีม

รุ่นทดสอบในเครื่อง `artifacts/company-design-system-1.4.0.tgz` มี Web, Native, tokens และ schema แยก entry รวม config snapshot และผลที่ compile มา ตัวตรวจติดตั้งใน Node, Vite, Next.js และ Expo แยกจาก workspace ตรวจ types, production builds, Metro dependency isolation, การอัปเกรดธีมและย้อนรุ่น รุ่น 1.5.0 เป็น fixture ทดสอบ ส่วนชื่อแพ็กเกจ สิทธิ์ registry ใบอนุญาต และคำอนุมัติการเผยแพร่ยังรอเจ้าของ

## ผ่านเงื่อนไขก่อนขยับงาน

ใช้ schema ที่อนุมัติก่อนทำ Core ให้ compiler ผ่านก่อนเพิ่ม adapter ให้ adapter กับสัญญาสไตล์ชัดก่อนเพิ่ม component และให้แอปผู้ใช้บิลด์และทดสอบได้ก่อนแพ็ก การเริ่มเฟส 8 ได้รับอนุญาตทั้งที่การตรวจมือถือบนเครื่องยังเลื่อนอยู่ สถานะหลักฐานบนเครื่องจึงยังเปิดแยกจากการตรวจ bundle

คำสั่งที่ใช้บ่อยคือ `pnpm dev:web`, `pnpm dev:next`, `pnpm dev:native`, `pnpm compile:web`, `pnpm compile:native`, `pnpm test:web`, `pnpm test:native:components`, `pnpm test:native:bundle`, `pnpm package:build` และ `pnpm package:verify --out-dir artifacts`

## การตัดสินใจและความเสี่ยงที่ติดตาม

เจ้าของอนุมัติเริ่มจากระบบใหม่ ตกลง DTCG subset โหมดที่ตั้งชื่อได้ และให้ตรวจการเข้าถึงตามแพลตฟอร์ม ประเด็นต่อไปคือขอบเขตคอมโพเนนต์และ dependency ขั้นสูง การรองรับ RTL/ฟอนต์เมื่อมีความต้องการจริง รวมถึงชื่อและนโยบายเผยแพร่แพ็กเกจ

ความเสี่ยงหลักคือ schema กับเครื่องมือไม่ตรงกัน CSS กับ Native ใช้หน่วยหรือ state ต่างกัน ขั้นแรกของ Next.js แสดงคนละธีมกับหลัง hydration แอปสูญเสียพฤติกรรม Native เมื่อเพิ่ม wrapper และ bundle ดึงโค้ดข้ามแพลตฟอร์ม ใช้ tests, fixtures, compatibility report และการตรวจ consumer ควบคู่กับ ADR ด้านล่าง เอกสารนี้เป็นบันทึกความคืบหน้าและหลักฐานของแต่ละช่วง

## อ่านเพิ่มเติม

- [รูปแบบ Universal Design System JSON 1.0.0](specifications/universal-design-system.md)
- [Universal Core](architecture/universal-core.md)
- [ตัวคอมไพล์และสัญญาของตัวแปลง](architecture/compiler.md)
- [Adapter สำหรับเว็บและ Material UI](adapters/mui.md)
- [รายชื่อคอมโพเนนต์ที่ Material UI เปิดให้ใช้](requirements/mui-inventory.md)
- [Adapter สำหรับ React Native](adapters/native.md)
- [ปุ่ม Button บน React Native](components/native-button.md)
- [ช่องกรอก TextInput บน React Native](components/native-text-input.md)
- [ให้ตัวควบคุม Native ดูแลพฤติกรรมหลัก](architecture/decisions/0009-native-control-composition.md)
- [การตรวจหน้าตา Web และ Native](visual-validation.md)
- [ใช้กรณีทดสอบภาพร่วมกันและตรวจแยกตามแพลตฟอร์ม](architecture/decisions/0010-shared-visual-fixtures.md)
- [เริ่มต้นใช้งาน](getting-started.md)
- [การตรวจหน้าตา Web และ Native · ผลวัดในเครื่อง](visual-validation.md#local-performance-baseline)
- [แยกทางเข้า SDK ตามวิธีใช้](architecture/decisions/0002-independent-sdk-entries.md)
- [สร้าง ตรวจ และเผยแพร่แพ็กเกจ](releasing.md)
- [บันทึกการเปลี่ยนแปลง SDK](../distribution/CHANGELOG.md)
- [อัปเดตดีไซน์และย้อนรุ่น](migration-guide.md)
- [คอมโพเนนต์พื้นฐานของ Native](components/native-foundation.md)
- [ให้ recipe พื้นฐานบน Native เป็นตัวเลือก](architecture/decisions/0011-optional-native-foundation-recipes.md)
- [Ember Arcade configuration](../configs/design-system.retro.json)
- [คู่มือดูและแก้ไฟล์ตั้งค่าดีไซน์ · ตัวอย่าง Ember Arcade](configuration-reference.md#orange-pixel-arcade-example)
- [คอมโพเนนต์ Native ที่ผู้ใช้โต้ตอบได้](components/native-interactive.md)
- [ใครดูแล state และสไตล์ของคอมโพเนนต์โต้ตอบ](architecture/decisions/0012-native-interactive-state.md)
- [ข้อกำหนดหลักของ Universal Design System SDK](../PROJECT_SPEC.md)
- [ใช้ข้อมูลดีไซน์ที่จัดรูปแบบแล้วร่วมกัน](architecture/decisions/0001-normalized-design-data.md)
- [รูปแบบ token ที่แลกเปลี่ยนกับเครื่องมืออื่นได้](architecture/decisions/0003-token-interoperability.md)
- [ธีมที่เลือกด้วยชื่อ](architecture/decisions/0004-named-theme-modes.md)
- [กำหนดลำดับของกฎ recipe ไว้ชัดเจน](architecture/decisions/0005-recipe-precedence.md)
- [ข้อมูล recipe ที่ส่งให้ adapter](architecture/decisions/0006-adapter-recipe-input.md)
- [ลำดับสไตล์ของธีม MUI และของแอป](architecture/decisions/0007-mui-style-precedence.md)
- [หน่วยระยะและความสามารถของ Native](architecture/decisions/0008-native-logical-units.md)
