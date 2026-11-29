# การทำงานของ Universal Core

`@design-system/core` เป็นแพ็กเกจภายในที่รันใน Node ได้ ใช้ตัวประเมินโทเคนร่วมกับ schema เพื่อให้ตอนตรวจและตอนหาค่าจริงใช้กฎเดียวกัน ทั้งชื่ออ้างอิง ค่าผสม ลำดับการพึ่งพา และวงจร

## ใช้ Engine ยังไง

- `validateDesignSystem` เรียกแยกได้ ตอนสร้าง engine ระบบตรวจและเก็บสำเนาค่าที่ใช้ ผลลัพธ์อ่านอย่างเดียว และแก้ข้อมูลต้นทางภายหลังแล้ว engine เดิมจะไม่เปลี่ยน
- `resolveToken` คืนค่าแบบมีชนิด พาธต้นทาง และชื่อโทเคนที่อ้างโดยตรง ส่วน `resolveTokens` คืนทั้งชุด
- `resolveTheme` คืนชื่อโหมด เป้าหมาย metadata โทเคน และ breakpoint หากไม่ระบุโหมดจะใช้ค่าเริ่มต้น โหมด system ใช้ค่าที่ส่งมาจากระบบหรือถอยไปค่าเริ่มต้น
- `resolveComponent` ใช้ค่า default รูปแบบที่เลือก สถานะ ความกว้าง (ถ้ามี) และเป้าหมาย คืนผลแยก slot พร้อมต้นทาง ค่าทดแทน และ required ของกฎที่ชนะ
- `prepareComponent` เตรียมกฎตามลำดับโดยเก็บเงื่อนไขไว้เพื่อคอมไพล์ ส่วน `createDesignSystemEngineFromJson` ใช้เส้นทางอ่าน JSON แบบเข้มงวด
- `getInteractionEligibility` คำนวณสิทธิ์กดหรือแก้ไขแยกจากสีและหน้าตา Disabled ปิดทั้งสองอย่าง ส่วน read-only ปิดการแก้ และ integration เลือกปิดการกดตอน loading ได้
- สร้าง engine ไม่สำเร็จจะได้ diagnostics ส่วน parameter ที่ผิดตอน query จะเกิด `ResolutionError` พร้อม diagnostic ของครั้งนั้น `getDiagnostics` คืนผลการตรวจตอนสร้าง

Engine จำค่าโทเคน ชุดธีม และ breakpoint แยกตามโหมดกับเป้าหมาย หลังตรวจต้นทางแล้วจะอ่านเฉพาะกฎและโทเคนที่จำเป็นต่อผลลัพธ์ ส่วนคอมไพเลอร์เป็นคนตัดสินว่าแพลตฟอร์มใช้ค่าหลัก ค่าทดแทน หรือควร error

## ตัวอย่างโค้ดจากต้นฉบับ

```ts
import { createDesignSystemEngine } from '@design-system/core';

const result = createDesignSystemEngine(untrustedInput);
if (!result.ok) {
  throw new Error(JSON.stringify(result.diagnostics));
}

const button = result.engine.resolveComponent('button', {
  mode: 'system',
  systemAppearance: 'dark',
  platform: 'android',
  width: 800,
  states: { pressed: true },
});
```

## อ่านเพิ่มเติม

- [ลำดับตัดสินสไตล์เมื่อสถานะเปลี่ยน](../specifications/state-resolution.md)
- [ค่าที่ใช้เฉพาะแพลตฟอร์ม](../specifications/platform-overrides.md)
