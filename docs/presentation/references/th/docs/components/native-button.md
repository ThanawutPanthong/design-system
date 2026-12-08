# ปุ่ม Button บน React Native

Button ใช้ React Native Pressable รับการกดและกดค้าง ref ชี้ไปยัง View ข้างใต้ เลือก `appearance` เป็น solid, outline หรือ ghost, `size` เป็น small, medium หรือ large และ `intent` เป็น primary หรือ neutral ค่าที่ไม่ส่งจะใช้ค่าเริ่มต้นจาก recipe

children ที่เป็นข้อความหรือตัวเลขได้สไตล์ label ส่วน React element ที่ส่งเองรักษา props เดิมและใช้ callback ของ Pressable ได้ พร็อพไอคอนต้นและท้ายรับ React element หรือฟังก์ชันที่รับสีจาก slot ปรับเฉพาะส่วนด้วย `labelStyle`, `leadingIconStyle`, `trailingIconStyle` และ `indicatorStyle` สไตล์ root ที่ส่งผ่าน `style` ใช้หลัง recipe และรับ state ของ Pressable จริงใน callback

ระหว่าง loading ป้ายข้อความยังอยู่ มี ActivityIndicator และแจ้ง busy กับ disabled ผ่าน accessibility ทั้ง loading และ disabled ปิดการกดและกดค้างโดยตรง hover ทำงานเมื่ออุปกรณ์และ event รองรับ การทดสอบใน workspace ตรวจเหตุการณ์ ref สถานะ loading ลำดับสไตล์และการเปลี่ยนธีม ส่วนการใช้กับอุปกรณ์ช่วยเหลืออยู่ในแผนตรวจบนเครื่อง

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import { Button } from '@design-system/native';

<Button appearance="solid" size="medium" onPress={save} loading={saving}>
  Save
</Button>
```

## อ่านเพิ่มเติม

- [React Native Pressable](https://reactnative.dev/docs/0.85/pressable)
- [แผนงานและสถานะการพัฒนา](../implementation-plan.md)
