# CI จะ login เข้า Figma API ด้วยอะไรดี

Type: research
Status: resolved
Blocked by: -

## Question

ใน Figma Enterprise ถ้า CI ต้องเรียก Variables REST API (`file_variables:read`) ควรใช้ credential แบบไหน จะได้ไม่ผูกกับ account ส่วนตัวของคนใดคนหนึ่ง
- Personal access token: หมดอายุเมื่อไหร่ ต่ออายุยังไง และถ้าเจ้าของ token ออกจากองค์กร token ยังใช้ได้ไหม
- มี service account / bot account / OAuth app หรือ token ระดับองค์กรให้ใช้ไหม และต้องใช้ seat อะไร
- ถ้าต้องมี seat เพิ่มสำหรับ bot ต้องใช้ seat ประเภทไหน และ admin ต้องตั้งค่าอะไรบ้าง

## Answer

- ใช้ **plan access token** (Org/Enterprise, GA ก.ค. 2026): ไม่ผูกกับ account ใคร admin เป็นคนสร้าง อายุนานสุด 365 วัน refresh ได้ (secret เก่ายังใช้ต่อได้อีก 24 ชม.) และล็อกให้เข้าได้เฉพาะไฟล์ design system
- `file_variables:read` ไม่อยู่ในรายการ scope ที่ห้ามใช้ ส่วน write ห้าม แต่ docs ไม่ได้เขียนตรงๆ ว่า GET variables ใช้ได้ ต้องลอง curl ยิงจริงก่อน
- PAT ไม่เหมาะกับ CI: อายุนานสุด 90 วัน (ตั้งแต่ เม.ย. 2025) ทำงานในนามเจ้าของ ถ้าเจ้าของออกจาก org ก็เข้าไฟล์ไม่ได้ และจำกัดไฟล์ไม่ได้
- Figma ไม่มี service account/bot ส่วน OAuth ก็ต้องมีคนกด authorize ถ้าจะเปิด account bot ให้หลายคนใช้ ToS ห้ามแชร์ credential
- Admin ต้องทำ: เป็น org admin เปิด 2FA (หรือบังคับ SSO) แล้วไปที่ figma.com/developers/tokens เลือก scope `file_variables:read` และไฟล์ที่ให้เข้า ตั้งอายุ 365 วัน แล้วมา refresh ทุกปี

รายละเอียด: [../research/ci-figma-auth.md](../research/ci-figma-auth.md)
