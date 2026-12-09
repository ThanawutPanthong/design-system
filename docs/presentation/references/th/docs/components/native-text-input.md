# ช่องกรอก TextInput บน React Native

ในกรอบของ SDK มี React Native TextInput ตัวเดียว ref จึงใช้ `focus`, `blur` และ `clear` ของ Native ได้โดยตรง `value`, `defaultValue`, `onChangeText`, `onSubmitEditing`, `keyboardType`, `secureTextEntry`, `multiline` และ selection ส่งให้ input ตัวนั้น SDK ติดตาม focus พร้อมส่งต่อ event เดิม

เลือก outline หรือ plain สไตล์จาก `style` ปรับตัว input และชนะ recipe ส่วน `containerStyle`, `outlineStyle`, `labelStyle`, `helperTextStyle`, `leadingIconStyle` และ `trailingIconStyle` ปรับแต่ละ slot ไอคอนรับ React element หรือฟังก์ชันที่รับสีจากธีม ถ้า recipe สร้างเส้นกรอบ SDK ใช้เส้นใต้ Android แบบโปร่งใสตามค่าเริ่มต้น ผู้ใช้กำหนดสีเส้นใต้เองได้

`readOnly` และ `editable` ใช้ความหมายเดิมของ Native `disabled` ปิดการแก้ไขและประกาศสถานะให้ accessibility ป้ายและข้อความช่วยเหลือใช้เป็น accessibility label/hint ถ้าแอปไม่ได้ส่งเอง `error` กับ `required` เลือกสไตล์ตามผลตรวจข้อมูลที่แอปทำ

การทดสอบครอบคลุมค่าที่แอปควบคุมและ Native ควบคุม พร็อพคีย์บอร์ด หลายบรรทัด focus พร้อม error การอ่านอย่างเดียว การปิดใช้งาน style array และ ref ส่วนการทำงานกับคีย์บอร์ดบนเครื่อง VoiceOver และ TalkBack ยังต้องตรวจ

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import { TextInput } from '@design-system/native';

<TextInput
  label="Email"
  value={email}
  onChangeText={setEmail}
  keyboardType="email-address"
  error={invalid}
  helperText={invalid ? 'Enter a valid email address.' : undefined}
/>
```

## อ่านเพิ่มเติม

- [React Native TextInput](https://reactnative.dev/docs/0.85/textinput)
- [แผนงานและสถานะการพัฒนา](../implementation-plan.md)
