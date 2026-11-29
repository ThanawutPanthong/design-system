# Adapter สำหรับ React Native

Adapter สร้าง preset ชนิดข้อมูลชัดเจนแยก iOS และ Android จาก Universal JSON บน RN 0.85.3 ลำดับ override คือ Native ร่วมกันก่อน แล้วค่อยค่าของระบบปฏิบัติการ SDK ใช้ preset ที่สร้างแล้วกับตัวเลือก recipe ขนาดเล็กขณะรัน

## Provider และ hook

- `useDesignTheme` อ่านธีมและ recipe ที่เลือก ส่วน `useDesignTokens` อ่าน token ที่มี type, value และ source path
- `mode` และ `onModeChange` ใช้เมื่อแอปเลือกเอง ส่วน `defaultMode` ใช้เริ่มการเลือกภายใน provider โหมดระบบอ่าน `useColorScheme` และกลับไปใช้ค่าเริ่มต้นหากระบบไม่ส่งมา `Platform.OS` เลือก preset
- `useDesignRecipe` เลือกสไตล์ตาม state, variant และความกว้างจาก `useWindowDimensions` หรือค่าของ container ที่แอปวัดเอง threshold รวมค่าที่เท่ากับขั้นต่ำ `useDesignViewport` ให้ขนาดหน้าต่าง pixel scale และ font scale
- `getNativeStyle` คืนสไตล์ตามชนิด slot ที่เอาไปใส่ใน style array ได้ `getNativeSlot` ให้สีของไอคอนและ timing เพิ่ม `useDesignReducedMotion` และ `nativeAnimationTiming` ช่วยให้คอมโพเนนต์ใช้การเคลื่อนไหวที่เหมาะกับผู้ใช้

## สิ่งที่แปลงได้

| กลุ่ม | การจัดการ |
| --- | --- |
| สี | sRGB เป็น RGB/RGBA, opacity เป็นตัวเลข และ Display P3 ต้องมี fallback sRGB |
| ขนาด | px เป็นหน่วย logical แบบ 1 ต่อ 1 และ rem ต้องมี px fallback รองรับ flex และ gap ที่ Native มี |
| ตัวอักษร | ใช้ text slot แปลง font family/weight, คำนวณ line height จากขนาดสุดท้าย และปล่อย font scaling ให้ Native |
| เส้นและทิศ | รองรับ solid/dotted/dashed และ start/end ตามทิศการอ่าน |
| เงา | boxShadow ต้องมี New Architecture และ RN 0.76 ขึ้นไป Android ต้องอย่างน้อย API 28 สำหรับ outset หรือ 29 สำหรับ inset ค่า CLI ตั้งต้นไม่สัญญาเรื่องระดับ API ใช้ elevation และ zIndex ตามที่รองรับ |
| Motion | ได้ timing สำหรับ Animated โดยกฎที่เข้าทีหลังแทนค่าเดิม และ reduced motion ทำให้ duration/delay เป็นศูนย์ได้ |
| เฉพาะเว็บ | selector, CSS Grid, cursor, ฟิลเตอร์ซับซ้อน และ gradient ไม่มีตัวแปลงในขอบเขตปัจจุบัน |

Button แยก View สำหรับ root ไอคอน และ loading กับ Text สำหรับ label ส่วน TextInput แยก container, outline, accessories, input, label และ helper Image ใช้ image slot และ ScrollView แยกกรอบกับเนื้อหา Track และ thumb ของ Switch รับเฉพาะสี ช่องอื่นที่ไม่รองรับจะขึ้น diagnostics

สถานะเช่น pressed, focus, disabled และ loading เป็นข้อมูลเลือกสไตล์ การกดจริงและ accessibility ยังทำงานผ่าน Native hover ต้องมีอุปกรณ์ชี้และ event จริง baseline สัมผัสไม่มี hover และ focus-visible แบบเว็บ

## สร้างและตรวจ

`pnpm compile:native` สร้างทั้งสอง preset และ `pnpm test:native:bundle` ตรวจขอบเขต dependency จาก source map ของ Metro Expo playground ใช้ `userInterfaceStyle: automatic` และ expo-system-ui ที่ตรงกับ SDK การตรวจคีย์บอร์ดและการจับต้องยังอยู่ในรอบทดสอบบนเครื่อง

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import { Pressable, Text } from 'react-native';
import { DesignSystemProvider, getNativeStyle, useDesignRecipe } from '@design-system/native';

function SaveControl({ onPress }: { onPress: () => void }) {
  const resolve = useDesignRecipe('button');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => getNativeStyle(resolve({ states: { pressed } }), 'root', 'view')}
    >
      <Text style={getNativeStyle(resolve(), 'label', 'text')}>Save</Text>
    </Pressable>
  );
}

export function App() {
  return (
    <DesignSystemProvider defaultMode="system">
      <SaveControl onPress={() => {}} />
    </DesignSystemProvider>
  );
}
```

## อ่านเพิ่มเติม

- [React Native appearance](https://reactnative.dev/docs/0.85/usecolorscheme)
- [React Native window dimensions](https://reactnative.dev/docs/0.85/usewindowdimensions)
- [React Native accessibility settings](https://reactnative.dev/docs/0.85/accessibilityinfo)
- [React Native View styles](https://reactnative.dev/docs/0.85/view-style-props)
- [React Native Text styles](https://reactnative.dev/docs/0.85/text-style-props)
- [React Native colors](https://reactnative.dev/docs/0.85/colors)
- [คอมโพเนนต์พื้นฐานของ Native](../components/native-foundation.md)
- [คอมโพเนนต์ Native ที่ผู้ใช้โต้ตอบได้](../components/native-interactive.md)
- [React Native Pressable](https://reactnative.dev/docs/0.85/pressable)
- [React Native TextInput](https://reactnative.dev/docs/0.85/textinput)
- [ปุ่ม Button บน React Native](../components/native-button.md)
- [ช่องกรอก TextInput บน React Native](../components/native-text-input.md)
- [Expo appearance configuration](https://docs.expo.dev/develop/user-interface/color-themes/)
- [แผนงานและสถานะการพัฒนา](../implementation-plan.md)
