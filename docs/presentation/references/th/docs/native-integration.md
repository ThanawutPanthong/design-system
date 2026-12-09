# ใช้ธีมกับ React Native และ Expo

ครอบหน้าจอด้วย `DesignSystemProvider` แล้วนำเข้าคอมโพเนนต์จาก Native SDK Provider เลือก preset iOS หรือ Android ให้ตามเครื่อง

| API | ใช้ทำอะไร |
| --- | --- |
| DesignSystemProvider | รับ children, mode, defaultMode และ onModeChange(mode) แล้วส่ง context ของ Native |
| useDesignSystem() | คืน mode, theme ที่ใช้จริง และ setMode(mode) |
| useDesignTheme() / useDesignTokens() | คืนธีม Native หรือชุดโทเคนของธีมนั้น |
| useDesignViewport() | คืนขนาดหน้าต่าง รวม scale ของจอและ fontScale |
| useDesignRecipe(name) | คืนฟังก์ชันหาสไตล์แยก slot รับ variants, states, width, RTL และ reduced motion ได้ หากละ width และ RTL ใช้ของ Native |
| getNativeSlot / getNativeStyle | คืน slot หรือสไตล์ตามประเภท view, text หรือ image ถ้าหาไม่เจอหรือคนละประเภทจะได้ undefined |
| useDesignReducedMotion / nativeAnimationTiming | อ่านค่าลดการเคลื่อนไหว และแปลงเวลาเป็น duration, delay และ easing สำหรับ React Native |

Theme hook กับ recipe hook ต้องอยู่ใต้ Provider ดูพร็อพ ref การทับสไตล์ และ accessibility ของแต่ละคอมโพเนนต์ในคู่มือประกอบ ปัจจุบันหลักฐานครอบคลุม Expo export ของ iOS/Android และการทดสอบจำลองพฤติกรรมคอมโพเนนต์

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import { Button, DesignSystemProvider, TextInput } from '@design-system/native';
import { View } from 'react-native';

export function ContactScreen() {
  return (
    <DesignSystemProvider defaultMode="system">
      <View>
        <TextInput label="Email" keyboardType="email-address" autoCapitalize="none" />
        <Button appearance="outline" onPress={() => console.log('Save')}>Save</Button>
      </View>
    </DesignSystemProvider>
  );
}
```

## อ่านเพิ่มเติม

- [คอมโพเนนต์พื้นฐานของ Native](components/native-foundation.md)
- [คอมโพเนนต์ Native ที่ผู้ใช้โต้ตอบได้](components/native-interactive.md)
- [ปุ่ม Button บน React Native](components/native-button.md)
- [ช่องกรอก TextInput บน React Native](components/native-text-input.md)
- [Adapter สำหรับ React Native](adapters/native.md)
