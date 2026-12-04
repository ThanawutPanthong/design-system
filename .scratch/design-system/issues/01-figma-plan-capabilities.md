# Figma แต่ละแพลนดึง token และผูกโค้ดได้แค่ไหน

Type: research
Status: resolved
Blocked by: -

## Question

แต่ละแพลนของ Figma (Professional / Organization / Enterprise) ดึง tokens ออกมาได้ทางไหนบ้าง และผูก component กับโค้ดได้แค่ไหน
- Variables REST API (อ่าน/เขียน) ต้องใช้แพลนอะไร
- Code Connect ต้องใช้แพลนอะไร และรองรับ React / React Native ไหม
- ทางเลือกอื่นที่ไม่ผูกกับแพลน เช่น plugin Tokens Studio (sync ขึ้น Git ได้ไหม, ฟรีหรือเสียเงิน), plugin export variables เป็น JSON
- แต่ละทางได้ JSON รูปแบบอะไร (W3C DTCG format ไหม) และเอาเข้า Style Dictionary ได้เลยไหม

## Answer

- Variables REST API (อ่าน+เขียน) ได้แค่ Enterprise: อ่านต้องเป็นสมาชิก org (guest ใช้ไม่ได้) เขียนต้อง Full seat
- Code Connect ใช้ได้ตั้งแต่ Professional (Dev/Full seat) แต่ Professional ได้แค่ 1 library + 1 framework ที่ active; Org/Enterprise ได้หลายอัน รองรับ React/RN (ตอนนี้แนะนำ template files ที่ไม่ผูก framework)
- ไม่ผูกแพลน: Figma export/import variables เป็น JSON ได้เอง (Professional+, import เป็น DTCG แต่ docs ไม่ยืนยันว่า export เป็น DTCG), TokensBrücke (ฟรี, DTCG 2025.10, push GitHub/GitLab ได้), Tokens Studio (Git ไฟล์เดียวน่าจะฟรี, multi-file/branch/themes ต้องจ่าย Team €39/เดือน)
- Style Dictionary v4+ อ่าน DTCG ได้เลย แต่ยังไม่รองรับ 2025.10 ครบ; Tokens Studio ต้องใช้ `@tokens-studio/sd-transforms` (v2 คู่กับ SD v5)

รายละเอียด + แหล่งอ้างอิง: [../research/figma-plan-capabilities.md](../research/figma-plan-capabilities.md)
