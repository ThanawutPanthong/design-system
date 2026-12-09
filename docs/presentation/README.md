# Yakginbuffet presentation · สไลด์อธิบาย Yakginbuffet

## English

Open [index.html](index.html) in a browser. The deck and its Markdown reader work offline. Select a Markdown link on a slide to open the reference over the slide. Use **ไทย** or **English** in the reader to switch the reference language, **Back** to return to the previous reference, or **Back to slides** to close the reader.

- `content.json` and `content.th.json` contain the slide content.
- `references/en/` contains the original Markdown copies. `references/th/` contains Thai editions in the same folder structure, with a guide to each major part of the project specification and implementation plan.

After editing a Markdown copy, run `python3 docs/presentation/sync-references.py` from the repo root to update the embedded library in `index.html`.

## ภาษาไทย

เปิด [index.html](index.html) ในเบราว์เซอร์เพื่อดูสไลด์และเอกสารได้แม้ไม่มีอินเทอร์เน็ต กดลิงก์เอกสารบนสไลด์เพื่อเปิดหน้าต่างอ่านในสไลด์เดิม กด **ไทย** หรือ **English** ในหน้าต่างเพื่อเปลี่ยนภาษา กด **ย้อนกลับ** เพื่อกลับไปเอกสารก่อนหน้า หรือกด **กลับไปที่สไลด์** เพื่อปิดหน้าต่าง

- `content.json` และ `content.th.json` เก็บเนื้อหาสไลด์สองภาษา
- `references/en/` เก็บเอกสารต้นฉบับ ส่วน `references/th/` เก็บฉบับภาษาไทยในโครงโฟลเดอร์เดียวกัน สเปกกับแผนงานฉบับไทยเรียบเรียงตามหัวข้อหลัก และสลับไปดูต้นฉบับภาษาอังกฤษได้ในหน้าต่างเดียวกัน

หลังแก้เอกสาร Markdown ให้รัน `python3 docs/presentation/sync-references.py` จากโฟลเดอร์หลักของโปรเจกต์เพื่ออัปเดตเอกสารที่ฝังอยู่ใน `index.html`
