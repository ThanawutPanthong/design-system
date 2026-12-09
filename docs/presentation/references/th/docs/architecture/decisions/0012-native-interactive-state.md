# ใครดูแล state และสไตล์ของคอมโพเนนต์โต้ตอบ

Switch ใช้ตัวจริงจาก React Native แล้วส่งเฉพาะสี track และ thumb จาก recipe แอปเก็บค่า Boolean ส่วน Checkbox และ Radio ใช้ Pressable พร้อม role และสถานะที่แอปควบคุม

IconButton ใช้การกด accessibility และ loading ของ Button SearchInput ใช้ TextInput เดิมและปุ่มล้างด้านท้าย ref ยังชี้ที่ช่อง Native ถ้าแอปควบคุมค่าจะขอเปลี่ยนค่า ถ้าช่องควบคุมเองจะเรียก clear ของ Native แล้วส่ง event ใช้การหา recipe แบบไม่บังคับ และรายงานพร็อพที่ track/thumb ใช้ไม่ได้ ใช้ schema และ runtime dependencies ชุดเดิม

## อ่านเพิ่มเติม

- [คอมโพเนนต์ Native ที่ผู้ใช้โต้ตอบได้](../../components/native-interactive.md)
