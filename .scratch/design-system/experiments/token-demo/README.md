# PROTOTYPE: Figma tokens → Style Dictionary → MUI

ของทดลองสำหรับตั๋ว `issues/11-demo-token-to-mui.md` ทิ้งได้ ไม่ใช่ pipeline ตัวจริง

```bash
pnpm install
pnpm demo        # แปลง token แล้วเปิดหน้า demo (Vite)
pnpm tokens      # แปลง token อย่างเดียว
```

ลำดับการทำงาน:
1. `scripts/figma-to-dtcg.mjs` อ่าน `../figma-api/out/variables-local.json` (ไม่เรียก Figma) แล้วเขียนไฟล์ DTCG ลง `tokens/`
2. `scripts/build-tokens.mjs` ส่ง `tokens/` เข้า Style Dictionary ได้ `build/css/{light,dark}.css` กับ `build/json/{light,dark}.json`
3. `src/theme.js` เอา `build/json` มาสร้าง MUI theme ส่วน `src/App.jsx` เป็นหน้า demo
