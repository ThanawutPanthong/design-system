# คอมโพเนนต์ Native ที่ผู้ใช้โต้ตอบได้

Import จาก `@company/design-system/native` ในแอป หรือ `@design-system/native` ใน workspace ใช้ใต้ `DesignSystemProvider` config อ้างอิง template และ Ember Arcade มี recipe ของชุดนี้ config เก่าก็ใช้ได้ด้วยค่าพื้นฐานของ Button, TextInput, Pressable หรือ Native control

| ตัวควบคุม | วิธีใช้และจุดแต่ง |
| --- | --- |
| IconButton | ส่ง `icon` และ `accessibilityLabel` ไอคอนรับ element หรือฟังก์ชันที่รับสี ใช้พฤติกรรม size, loading, disabled และ ref ของ Button slot คือ root กับ icon และปรับผ่าน `style` กับ `iconStyle` |
| Switch | แอปถือ `value` และรับ `onValueChange` ยังใช้ `onChange` และ ref ของ Native ได้ slot track/thumb แปลงเฉพาะสี พร็อพ `trackColor`, `thumbColor` และ `ios_backgroundColor` จากแอปชนะค่าธีม |
| Checkbox | ส่ง `label`, `checked` และ `onCheckedChange` รองรับ true, false และ mixed กด mixed จะขอเปลี่ยนเป็น true ใช้ slot root, indicator, mark และ label |
| Radio | ส่ง `label`, `selected` และ `onSelect` แอปเก็บค่าของทั้งกลุ่ม กดตัวที่เลือกอยู่ยังคงเลือก ใช้ slot เดียวกับ Checkbox |
| SearchInput | รับ props และ ref ของ TextInput ค่าเริ่มต้นใช้ปุ่มค้นหาบนแป้นพิมพ์ ปุ่มล้างแสดงเมื่อมีข้อความและแก้ไขได้ ใช้ `clearable={false}` ซ่อน หรือ `clearAccessibilityLabel` กำหนดข้อความให้อ่านตามภาษา |

Checkbox และ Radio ส่งต่อ props ของ Pressable และปรับ `style`, `indicatorStyle`, `markStyle` และ `labelStyle` ได้ ควรจัด Radio ให้ผู้ใช้เข้าใจว่าเป็นกลุ่มเดียวกันและตั้งชื่อแต่ละตัวชัดเจน SearchInput ล้างแล้วเรียก `onChangeText('')` และ `onClear()` เมื่อส่งไว้ แอปต้องอัปเดต `value` เองหากใช้แบบควบคุม รูปทรง Switch ใช้ของระบบ iOS อาจเปลี่ยนเงาเมื่อกำหนดสี thumb เอง

Expo playground แสดงตัวอย่างทั้งห้าตัว รวมถึง Radio เป็นกลุ่ม Checkbox แบบ mixed และปุ่มไอคอนรีเซ็ต คีย์บอร์ด การโฟกัส และเสียงประกาศของ screen reader ยังต้องตรวจบนเครื่อง

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import { useState } from 'react';
import { Checkbox, SearchInput, Switch, VerticalStack } from '@company/design-system/native';

export function Preferences() {
  const [notifications, setNotifications] = useState(false);
  const [archived, setArchived] = useState(false);
  const [query, setQuery] = useState('');

  return (
    <VerticalStack>
      <Switch accessibilityLabel="Notifications" value={notifications} onValueChange={setNotifications} />
      <Checkbox label="Include archived items" checked={archived} onCheckedChange={setArchived} />
      <SearchInput label="Search items" value={query} onChangeText={setQuery} />
    </VerticalStack>
  );
}
```

## อ่านเพิ่มเติม

- [React Native Switch reference](https://reactnative.dev/docs/0.85/switch)
- [Expo playground](../../apps/playground-native/App.tsx)
