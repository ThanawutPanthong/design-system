# ติดตั้ง workspace และนำ SDK ไปใช้

ใช้ Node รุ่น 22 ตั้งแต่ 22.18 ขึ้นไป และ pnpm ตาม `package.json` จากโฟลเดอร์หลักรัน `pnpm install --frozen-lockfile` แอปตัวอย่างมี SDK ภายในและ peer ของแพลตฟอร์มอยู่ในรายการแล้ว

| แอป | ทางนำเข้าใน workspace | รุ่นที่ทดสอบ |
| --- | --- | --- |
| Vite / React | @design-system/web | React และ React DOM 19.2.3, MUI 9.6.0 และ Emotion |
| Next.js App Router | @design-system/web | ไลบรารี Web, Next.js 16.4.6 และ MUI v16-appRouter |
| Expo / Native | @design-system/native | React 19.2.3 และ RN 0.85.3 ผ่าน Expo SDK 56 |

ติดตั้ง Chromium เพื่อทดสอบด้วย `pnpm exec playwright install --with-deps chromium --only-shell` การทดสอบ Native บนอุปกรณ์หรือตัวจำลองต้องมีสภาพแวดล้อม iOS หรือ Android ที่เข้ากัน

ถ้าใช้กับแอปภายนอกให้รัน `pnpm package:build` ที่นี่ แล้วไปที่โฟลเดอร์แอปเพื่อรัน `npm install /absolute/path/to/company-design-system-1.4.0.tgz` นำเข้าจาก `@company/design-system/web` หรือ `@company/design-system/native` และติดตั้ง peer ของฝั่งนั้นเอง ทาง `/tokens` และ `/schema` ใช้ใน Node ESM เปล่าได้

## อ่านเพิ่มเติม

- [แพ็กเกจ Design System SDK](../distribution/README.md)
- [สร้าง ตรวจ และเผยแพร่แพ็กเกจ](releasing.md)
