# รายการคอมโพเนนต์และสิ่งที่ตรวจแล้ว

## เว็บ

คอมโพเนนต์ของ MUI 9.6.0 ยัง import ได้โดยตรงทั้งหมด สถานะที่ต้องแยกกันมี เปิดใช้ได้ รับค่าธีมกลาง มี recipe บางส่วน และมี recipe พร้อมทดสอบเฉพาะตัว ตอนนี้ mapping เฉพาะที่ตรวจแล้วคือ Button และ TextField

| หมวด | คอมโพเนนต์ที่สเปกให้ความสำคัญ |
| --- | --- |
| โครงหน้า | Box, Stack, Container, Grid |
| ปุ่มและการกระทำ | Button, ButtonGroup, IconButton, FAB |
| กรอกข้อมูล | TextField, Input, Select, Autocomplete |
| เลือกค่า | Checkbox, Radio, Switch, Slider, Rating |
| แสดงข้อมูล | Typography, Avatar, Badge, Chip, Divider |
| พื้นผิว | Paper, Card, Accordion, AppBar |
| แจ้งผล | Alert, Progress, Skeleton, Snackbar |
| หน้าลอย | Dialog, Modal, Popover, Tooltip |
| นำทาง | Tabs, Menu, Drawer, Breadcrumbs, Pagination, Stepper |
| รายการและตาราง | List, Table และส่วนประกอบ |

MUI X และชุดที่แยกจำหน่ายต้องผ่านการอนุมัติก่อนนำเข้าขอบเขต

## Native

| ระดับ | รายการตามสเปกและสถานะ |
| --- | --- |
| พื้นฐาน | View, Text, Pressable, Image, ScrollView, Stack, HorizontalStack, VerticalStack, Spacer, Divider มี export ครบสิบตัว |
| โต้ตอบ | Button, IconButton, TextInput, Switch, Checkbox, Radio, SearchInput มี export ทั้งเจ็ดตัว สเปกยังเปิดให้เลือก touchables ตามงาน |
| แสดงผลและแจ้งสถานะ | Card, Avatar, Badge, Chip, ActivityIndicator, ProgressBar, Skeleton, Alert/ข้อความแจ้งเตือน และ EmptyState |
| หน้าลอยและนำทาง | Modal, Dialog, BottomSheet, Tooltip, Tabs, SegmentedControl, Snackbar หรือ Toast |
| ขั้นสูง | Select, Slider, Autocomplete, DatePicker, TimePicker และรายการหรือคอมโพเนนต์เฉพาะองค์กร |

สิบตัวพื้นฐานและเจ็ดตัวโต้ตอบออกใน Expo production export แล้ว การทดสอบอัตโนมัติตรวจสไตล์ทั้ง iOS/Android และพฤติกรรมที่เกี่ยวข้อง เช่น กด เลือก loading disabled การส่งต่อ ref การกรอกและล้างข้อมูล ส่วนการโต้ตอบและ accessibility บนเครื่องจริงยังรอตรวจ React Native ยังมี ActivityIndicator, Modal และเครื่องมือเช่น Keyboard กับ AccessibilityInfo จาก upstream ให้ใช้ได้

## ชุดแรกที่ยืนยันร่วมกัน

Button ใช้ MuiButton บนเว็บและ Pressable บนมือถือ ตรวจ variant, ขนาด, intent, ธีม, focus/pressed, disabled/loading และสไตล์จากแอป TextInput ใช้ช่องของ MuiTextField บนเว็บกับตัวกรอก Native บนมือถือ ตรวจ focus+error, read-only, disabled, controlled/uncontrolled, การตั้งแป้นพิมพ์, ref และ accessibility เอกสารความครอบคลุมต้องระบุ slot, variant, state, ข้อจำกัด และหลักฐานตามแพลตฟอร์ม รุ่นที่จะออกครั้งแรกและ dependency เพิ่มยังต้องตัดสินใจ

## อ่านเพิ่มเติม

- [รายชื่อคอมโพเนนต์ที่ Material UI เปิดให้ใช้](mui-inventory.md)
- [Adapter สำหรับเว็บและ Material UI · Recipe ที่ตรวจแล้ว](../adapters/mui.md#recipe-coverage)
- [คอมโพเนนต์พื้นฐานของ Native](../components/native-foundation.md)
- [คอมโพเนนต์ Native ที่ผู้ใช้โต้ตอบได้](../components/native-interactive.md)
- [React Native Core inventory](https://reactnative.dev/docs/0.85/components-and-apis)
- [ปุ่ม Button บน React Native](../components/native-button.md)
- [ช่องกรอก TextInput บน React Native](../components/native-text-input.md)
