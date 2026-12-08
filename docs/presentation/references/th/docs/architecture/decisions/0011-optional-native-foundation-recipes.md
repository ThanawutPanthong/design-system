# ให้ recipe พื้นฐานบน Native เป็นตัวเลือก

คอมโพเนนต์ใช้ View, Text, Pressable, Image และ ScrollView ของ React Native slot แต่ละตัวมีชนิดตายตัว ScrollView แยกกรอบกับเนื้อหา ให้สไตล์ของแอปชนะ และให้ Pressable คงเหตุการณ์กดของระบบ

คอมโพเนนต์พื้นฐานหา recipe แบบไม่บังคับเพื่อรองรับ config เก่า ส่วน useDesignRecipe ยังตรวจแบบเข้ม Stack คงทิศเดิม Divider ใช้สีเส้นสำรองได้ Spacer ใช้ spacing พร้อมแกนที่รับมา เพิ่ม recipe ใน config อ้างอิงและ template โดยใช้ schema เดิม mapping ที่ MUI ไม่รองรับยังแสดงใน diagnostics

## อ่านเพิ่มเติม

- [คอมโพเนนต์พื้นฐานของ Native](../../components/native-foundation.md)
