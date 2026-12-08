# คอมโพเนนต์พื้นฐานของ Native

ใน workspace import จาก `@design-system/native` และในแอปที่ลงแพ็กเกจแล้วใช้ `@company/design-system/native` วางคอมโพเนนต์ไว้ใน `DesignSystemProvider` ทั้ง iOS และ Android ใช้ props และ ref ของ React Native ตามชนิดคอมโพเนนต์

| ตัวที่ใช้ | พร็อพและสไตล์หลัก |
| --- | --- |
| View | `appearance` เริ่มที่ plain ใช้ surface เมื่อต้องการสีพื้นและมุมของธีม สไตล์อยู่ที่ `view.root` |
| Text | `variant` เริ่มที่ body ส่วน eyebrow ใช้ token สำหรับป้ายกำกับ รองรับการขยายฟอนต์ จำนวนบรรทัด และการเลือกข้อความของ Native |
| Pressable | ใช้ state pressed และ disabled แบบ Native ส่ง state เดิมกลับให้ callback และควรกำหนด accessibility role ให้ตรงกับงานของปุ่มหรือลิงก์ |
| Image | `appearance` เริ่มที่ plain และ rounded ใช้มุมจากธีม source ขนาด resizeMode และ event ยังเป็นของ Native |
| ScrollView | `padded` เติมระยะภายใน แยก `root` กับ `content` ให้ปรับด้วย `style` กับ `contentContainerStyle` ได้คนละส่วน |
| Stack | `axis` เริ่มที่ vertical ใช้ horizontal เมื่อจัดเป็นแถว gap มาจาก `stack.root` |
| HorizontalStack / VerticalStack | ของเดิมจาก Stack พร้อมกำหนดแกนให้แล้ว โดยยังใช้ View เดียว |
| Spacer | เริ่มที่ vertical และ small รองรับ medium/large อ่านระยะจาก `primitive.spacing` |
| Divider | เริ่มที่แนวนอน ใช้สีเส้นขอบจากธีม แนวตั้งต้องอยู่ในแถวที่มีความสูงหรือส่งความสูงเอง |

สไตล์ที่แอปส่งชนะค่าใน recipe config เก่ายังใช้ค่า Native เดิม ทิศทางของ Stack และสีเส้นสำรองของ Divider ได้ Spacer อ่าน spacing token เมื่อมี Expo playground มีตัวอย่างครบ ทดสอบ generated styles, คอมโพเนนต์ และ production export แล้ว ส่วนเลย์เอาต์ การเลื่อน และ accessibility บนเครื่องอยู่ใน checklist

## ตัวอย่างโค้ดจากต้นฉบับ

```tsx
import {
  DesignSystemProvider, Divider, HorizontalStack, ScrollView, Spacer, Text, VerticalStack, View,
} from '@company/design-system/native';

export function AccountDetails() {
  return (
    <DesignSystemProvider defaultMode="system">
      <ScrollView appearance="padded">
        <VerticalStack>
          <View appearance="surface">
            <HorizontalStack>
              <Text variant="eyebrow">Account</Text>
              <Text>Profile</Text>
            </HorizontalStack>
          </View>
          <Divider />
          <Spacer size="medium" />
          <Text selectable>Email address</Text>
        </VerticalStack>
      </ScrollView>
    </DesignSystemProvider>
  );
}
```

## อ่านเพิ่มเติม

- [ใช้ธีมกับ React Native และ Expo](../native-integration.md)
- [Expo playground](../../apps/playground-native/App.tsx)
