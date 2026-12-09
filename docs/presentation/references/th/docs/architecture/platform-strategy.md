# แนวทางของแต่ละแพลตฟอร์ม

## เว็บ

สร้างธีม MUI สำหรับสี ตัวอักษร ระยะ มุม เงา breakpoint การเคลื่อนไหว และลำดับซ้อน ใช้ ThemeProvider และ component configuration ของ MUI แอปยังใช้ props, slots, `sx`, `styled`, `useTheme` และ TypeScript augmentation ได้ตามปกติ ตรวจคลาสและลำดับของสถานะที่ซ้อนกัน เช่น focus กับ error และตรวจว่าระยะที่แปลงเสร็จแล้วไม่โดนคูณด้วย spacing ซ้ำ ใน Next.js ต้องตรวจ Emotion cache, CSS จากเซิร์ฟเวอร์, hydration และธีมที่เห็นตอนเปิดหน้า

## iOS และ Android

สร้างสไตล์แยกตามชนิด View, Text และ Image รองรับค่า Native ร่วมกันและ override ของระบบปฏิบัติการตามลำดับ ใช้ event และขนาดจาก Native จริง ๆ เก็บพฤติกรรมการพิมพ์ การเลือกข้อความ คีย์บอร์ด ref callback และ accessibility ไว้ที่ตัวควบคุม แยกกฎการกดหรือแก้ไขออกจากหน้าตา

| จุดที่ต้องระวัง | วิธีรับมือ |
| --- | --- |
| CSS Grid และ selector | ใช้เฉพาะเว็บ หรือระบุ fallback ที่ Native รองรับ |
| หน่วยและขนาดตัวอักษร | รักษาหน่วยใน Core ทดสอบ px เป็น logical unit และ font scaling ใช้ fallback สำหรับ rem |
| สี wide gamut เงาซ้อน และฟิลเตอร์ | ตรวจตามระบบ รุ่น renderer และ slot แล้วบันทึกการแปลงหรือ fallback |
| เมาส์ คีย์บอร์ด และสัมผัส | ใช้สัญญาณที่แพลตฟอร์มให้จริง ทดสอบแยกตามอุปกรณ์ |
| ภาษา RTL และฟอนต์ | ระบุเจ้าของ asset ชื่อฟอนต์สำรอง และตรวจทิศกับขนาดตัวอักษร |

## รุ่นที่เสนอในช่วงวางแผน

แนวตั้งต้นคือ Node 22.x ตั้งแต่ 22.18, pnpm 10, Nx 22, TypeScript 5.9, React/React DOM 19.2 บนเว็บ, MUI 9, Emotion 11, Next.js 16 App Router, RN 0.85 กับ Expo SDK 56 ส่วน Metro ให้ Expo จัดรุ่นที่เข้ากัน ต้องยืนยันรุ่น patch ตาม lockfile และหลักฐาน consumer ปัจจุบัน

## อ่านเพิ่มเติม

- [MUI themed components](https://mui.com/material-ui/customization/theme-components/)
- [MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/)
- [React Native Pressable](https://reactnative.dev/docs/0.85/pressable)
- [React Native TextInput](https://reactnative.dev/docs/0.85/textinput)
- [Nx Node compatibility](https://nx.dev/docs/technologies/node/introduction)
- [pnpm installation](https://pnpm.io/installation)
- [Nx release policy](https://nx.dev/docs/reference/releases)
- [Nx TypeScript compatibility](https://nx.dev/docs/technologies/typescript/introduction)
- [MUI installation](https://mui.com/material-ui/getting-started/installation/)
- [Expo SDK 56](https://docs.expo.dev/versions/v56.0.0/)
- [MUI v9 migration](https://mui.com/material-ui/migration/upgrade-to-v9/)
- [RN 0.85 Metro manifest](https://raw.githubusercontent.com/facebook/react-native/v0.85.0/packages/metro-config/package.json)
- [Next.js 16 guide](https://nextjs.org/docs/app/guides/upgrading/version-16)
