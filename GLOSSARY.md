# Design System กลางของแผนก

ระบบที่รับค่าดีไซน์จาก Figma ของ designer แล้วทำเป็น package ที่ทีม dev หลายทีมในแผนก install ไปใช้ได้ เพื่อให้ UI ของทุกทีมเป็นไปในทางเดียวกัน

## Language

**Design Token**:
ค่าดีไซน์ที่มีชื่อเรียกและมีชนิด เช่น สี ฟอนต์ spacing radius ซึ่งเก็บรวมเป็น JSON กลางชุดเดียว และอ้างถึง token ตัวอื่นได้ ในเอกสารของ SDK เรียกสั้นๆ ว่า **Token**
_Avoid_: style, ค่า config, variable (ใน Figma เรียกว่า Variable แต่ฝั่งเราเรียก token)

**Adapter**:
ตัวแปลง Design Token ให้เป็น theme ของ UI lib ตัวใดตัวหนึ่ง เช่น MUI, Ant, React Native
_Avoid_: converter, mapper, theme generator

**Pilot Team**:
ทีม dev ทีมแรกที่เอา design system ไปใช้ในโปรเจกต์ใหม่ เพื่อหาปัญหาก่อนให้ทีมอื่นใช้
_Avoid_: ทีมทดลอง, early adopter

**Primitive Token**:
Design Token ชั้นล่างสุดที่เก็บค่าดิบ เช่น palette สีของแต่ละ brand หรือ scale ของตัวอักษร ใช้ภายใน design system เท่านั้น ไม่ได้เปิดให้ทีม dev ใช้ตรงๆ
_Avoid_: base token, core token, palette (ถ้าหมายถึงตัว token)

**Semantic Token**:
Design Token ที่ตั้งชื่อตามหน้าที่ เช่น สีของ action หลัก หรือระยะห่างมาตรฐาน มีค่ามาจาก Primitive Token เป็นชั้นที่ทีม dev ใช้เป็นหลัก
_Avoid_: alias token, theme token

**Component Token**:
Design Token ที่ใช้กับ component ตัวใดตัวหนึ่งเท่านั้น ทีม dev ใช้ได้เหมือน Semantic Token
_Avoid_: local token

**Design Version**:
เลขนับ 1, 2, 3 ของชุดค่าจาก Figma ที่ designer อนุมัติแล้ว เพิ่มทีละ 1 ทุกครั้งที่ค่าใหม่จาก Figma ถูกรับเข้า เป็นเลขที่ใช้คุยกับ designer
_Avoid_: version เฉยๆ, Figma version (Figma มี version history ของตัวเอง), design release

**Release**:
package หนึ่งตัวที่ปล่อยแล้ว มีเลข semver เช่น 1.6.0 แก้ไม่ได้ และเป็นของที่ทีม dev install ไปใช้ ทุก Release มี Design Version อยู่ข้างในหนึ่งตัว และหลาย Release อาจใช้ Design Version เดียวกันได้
_Avoid_: version เฉยๆ, build, publish

**Design Catalog**:
เว็บเอกสารของ design system สำหรับ designer, PM, QA และทีม dev แสดง token, component, วิธีใช้ และสิ่งที่เปลี่ยนไปของทุก Release ที่ปล่อยแล้ว
_Avoid_: portal, showcase, playground, docs site

**Theme mode**:
A named set of overrides to **Token** values.

**Component recipe**:
A declaration of styles for a component's **Slots**, including variations based on design options and states.

**Slot**:
A logical part of a component addressed by a **Component recipe**. A slot can correspond to different rendered structures on different platforms.

**Normalized design system**:
The validated, platform-independent representation of design decisions consumed by adapters.
