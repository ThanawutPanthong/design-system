# สร้างคอมโพเนนต์เอง

บน Web ใช้ `styled`, `useTheme`, `sx` และ slot API ของ MUI ถ้าต้องอ่านชื่อโทเคนโดยตรงใช้ `useDesignTokens()` แอปยังทับสไตล์ผ่านพร็อพของ MUI ได้

บน Native ให้ใช้ primitive ของ React Native เรียก recipe ผ่าน `useDesignRecipe()` ส่งสถานะจริงจาก Pressable แล้วเอาสไตล์จากแอปไว้ท้ายอาร์เรย์เพื่อให้ทับได้

ถ้าต้องการปุ่มมาตรฐานพร้อม loading, focus, accessibility และ accessory ใช้ SDK Button ได้เลย ส่วน hook ระดับล่างเหมาะเมื่อโครงสร้างของคอมโพเนนต์ต่างออกไป เมื่อเพิ่มชื่อ recipe ให้แก้ Universal JSON และบิลด์ SDK ใหม่เพื่อให้ชื่อเข้าไปในชนิดข้อมูลที่สร้าง

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import { getNativeStyle, useDesignRecipe } from '@design-system/native';
import { Pressable, Text, type PressableProps } from 'react-native';

export function Confirm({ style, ...props }: Omit<PressableProps, 'children'>) {
  const resolve = useDesignRecipe('button');
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      style={(state) => [
        getNativeStyle(resolve({ states: { pressed: state.pressed, disabled: props.disabled === true } }), 'root', 'view'),
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <Text style={getNativeStyle(resolve(), 'label', 'text')}>Confirm</Text>
    </Pressable>
  );
}
```

## อ่านเพิ่มเติม

- [Web playground example](../apps/playground-web/main.tsx)
- [ให้ตัวควบคุม Native ดูแลพฤติกรรมหลัก](architecture/decisions/0009-native-control-composition.md)
