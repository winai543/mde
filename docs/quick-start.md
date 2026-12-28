# เริ่มต้นใช้งาน

ลอง Markdown ใน Playground แล้วนำ MDE ไปใช้กับเว็บของคุณตาม [คู่มือ Web Component](viewer.md) หรือ [Engine API](engine.md)

## เปิด Playground บนเครื่อง

ใช้ Node.js 22.14 ขึ้นไป และ npm ในโฟลเดอร์โปรเจกต์

```sh
npm ci
npm run dev
```

เปิด URL ที่ Vite แสดง แล้วเลือก **Quick start** เพื่อแก้ตัวอย่างได้ทันที หรือเลือก **Blank document** แล้ววาง Markdown ด้านล่าง บนจอแคบสลับระหว่าง **Editor** และ **Preview** ได้

````markdown
# Release notes

::: callout {type=tip title="Before publishing"}
Run the tests and review the changes.
:::

:::: tabs {label="Installation commands"}
::: tab {title="npm"}

```sh
npm install
```

:::
::: tab {title="pnpm"}

```sh
pnpm install
```

:::
::::

- [ ] Publish the release
````

เลือก **Product guide** เพื่อลองคู่มือการตั้งค่า workspace ที่มีขั้นตอน วิธีเชิญสมาชิกแบบแท็บ ตัวทดลองเลือกสิทธิ์ checklist และตารางสถานะที่กรองได้ ไฟล์ต้นฉบับอยู่ใน [examples/product-guide.md](../examples/product-guide.md)

## ใช้ Editor และ Preview

- **Sync scroll** เลื่อนสองฝั่งตามสัดส่วนความยาวเอกสาร
- ติ๊กงานใน Preview เพื่อแก้เครื่องหมายในต้นฉบับทันที
- **Reset** คืนต้นฉบับของตัวอย่างปัจจุบัน ใช้ Undo เพื่อย้อนกลับ
- **Export .md** ดาวน์โหลดต้นฉบับปัจจุบัน ภาพที่อ้างด้วย URL ยังเป็นลิงก์เดิม
- **Export .html** ดาวน์โหลด HTML ไฟล์เดียวพร้อม CSS และ JavaScript เปิดได้โดยตรงในเบราว์เซอร์
- เก็บร่างแต่ละตัวอย่างไว้ในหน่วยความจำจนกว่าจะโหลดหน้าใหม่ ควรส่งออกก่อนปิดหน้า

## สร้างและทดสอบเว็บ

ใช้ `npm run build` เพื่อสร้างเว็บใน `dist/` และ `npm test` เพื่อทดสอบผ่าน Playwright หลังติดตั้ง Chromium ด้วย `npx playwright install chromium` ชุดทดสอบตรวจ keyboard navigation, accessibility tree, การกรอง HTML และการเปิดไฟล์ HTML ที่ส่งออกโดยตรงจากเครื่อง
