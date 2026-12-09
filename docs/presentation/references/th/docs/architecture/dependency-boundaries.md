# ขอบเขตการพึ่งพาระหว่างแพ็กเกจ

| โมดูล | ส่วนที่นำเข้าได้ |
| --- | --- |
| Schema | ทำงานได้ด้วยตัวเองในกลุ่มโมดูลโปรเจกต์ |
| Core | Schema |
| Compiler | Schema และ Core |
| MUI adapter และ Native adapter | Core และสัญญากลางของ compiler |
| โค้ดประกอบงานบิลด์ | Compiler และตัวแปลงที่เลือก |
| Native components | รันไทม์ Native และธีม/recipe ที่สร้างแล้ว |
| SDK Web | ผลลัพธ์ Web, Provider และ peer ฝั่ง Web |
| SDK Native | ผลลัพธ์ Native, คอมโพเนนต์/Provider และ peer ฝั่ง React Native |
| SDK tokens และ schema | ผลลัพธ์กลางหรือโมดูล schema ที่เกี่ยวข้องเท่านั้น |
| Playground | SDK ของแพลตฟอร์ม ไลบรารีของแอป และ fixture ภายใน |
| Visual fixtures | ไม่พึ่งโมดูลอื่นในโปรเจกต์ |

แยกการเลือกตัวแปลงไว้ในโค้ดบิลด์ งานอ่านเขียนไฟล์อยู่ฝั่งเครื่องมือ ตรวจแม้แต่ type-only import เพราะไฟล์ชนิดข้อมูลที่ส่งออกอาจอ้างไลบรารีผิดฝั่งได้

## วิธีจัดส่งและตรวจ

ใช้ ESM แยก `/web`, `/native`, `/tokens` และ `/schema` พร้อม declaration แยก เก็บคำสั่ง client ของ Next.js ให้ถูกขอบเขต แยก React และเฟรมเวิร์กเป็น peer ตามแพลตฟอร์ม และกำหนดรายการไฟล์ที่แพ็กให้ชัด

ใช้ Nx tags และ lint บังคับทิศทางการนำเข้า ตรวจกราฟรันไทม์และ declaration รวมถึงบันเดิล Vite, Next.js และ Metro จริง ติดตั้ง tarball ในแอปนอก workspace ที่มีเฉพาะ peer ฝั่งนั้น ลองใช้งาน tokens/schema แบบไม่โหลดเฟรมเวิร์ก และตรวจการติดตั้ง React ซ้ำ การเข้าถึง entry point กับการปะปนของเครื่องมือบิลด์

## อ่านเพิ่มเติม

- [npm package metadata](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)
- [Metro package exports](https://metrobundler.dev/docs/package-exports/)
- [Node package exports](https://nodejs.org/api/packages.html)
