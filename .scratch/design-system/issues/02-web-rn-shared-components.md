# React web กับ React Native ใช้ component ร่วมกันได้แค่ไหน

Type: research
Status: resolved
Blocked by: -

## Question

ถ้าต้องให้ทั้ง React web (ส่วนใหญ่ใช้ MUI) และ React Native ใช้ design system เดียวกัน มีทางเลือกอะไรบ้าง แต่ละทางได้อะไรเสียอะไร
- ใช้แค่ tokens ร่วมกัน ส่วน component แยก package ตามแพลตฟอร์ม
- ใช้ universal UI lib เช่น Tamagui, gluestack-ui, React Native Web, NativeWind
- เอา token JSON ชุดเดียวไปทำเป็น theme ของ RN ได้ยังไง (มี adapter หรือ Style Dictionary format สำหรับ RN ไหม)
- ทีม 2 คนดูแลแต่ละทางไหวไหม

## Answer

- ทางที่เหมาะสุดคือ **แชร์แค่ tokens แล้วแยก component package ตามแพลตฟอร์ม** เพราะ MUI ใช้ได้แค่บน web อยู่แล้ว และทางนี้ทีม web ไม่ต้องเลิกใช้ MUI
- Universal lib ไม่เข้ากับโค้ด MUI เดิมเลย: Tamagui ออก major ปีนี้ 2 รอบ (v2, v3), gluestack-ui v5 เลิกซัพพอร์ต Next.js/web ไปแล้ว, NativeWind v5 ยังเป็น RC, ส่วน RN Web กับ React Strict DOM ยังเป็น 0.x
- Token → RN: Style Dictionary มี transform group `react-native` ให้ แต่ไม่มี format สำหรับ RN ใช้ `javascript/esm` + `.d.ts` แทน และต้องเขียน custom transform เองสำหรับ size (ตัวเลขเปล่าๆ), typography, shadow (`boxShadow` ใช้ได้แค่บน New Arch)
- ทีม 2 คน: MVP ไหวสบาย แต่ RN component ในเฟส 2 จะหนักเท่าดูแล lib อีกตัว ควรตั้งบน lib RN ที่มีอยู่แล้ว (เช่น React Native Paper) หรือให้ทีม RN มาช่วยดูแลด้วย

รายละเอียด + แหล่งอ้างอิง: [../research/web-rn-shared-components.md](../research/web-rn-shared-components.md)
