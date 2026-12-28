# Web Component

ใช้ `<mde-viewer>` เพื่อแสดง Markdown จาก HTML หรือไฟล์ โดยให้ component จัดการการโหลดและเรนเดอร์เอกสาร

## ลงทะเบียนและแสดงเอกสาร

ในแอป Vite ที่ติดตั้ง `mde` แล้ว ให้เพิ่ม `import 'mde/viewer'` ในไฟล์ JavaScript หลัก การ import นี้ลงทะเบียน `<mde-viewer>` ให้เบราว์เซอร์

```html
<mde-viewer theme="ocean">
  <script type="text/markdown">
    # คู่มือการใช้งาน

    - [ ] อ่านขั้นตอนติดตั้ง
    - [ ] ทดลองใช้งาน
  </script>
</mde-viewer>

<mde-viewer src="/docs/product-guide.md" ui></mde-viewer>
```

วางไฟล์ให้เว็บเสิร์ฟเป็น Markdown เช่น `public/docs/product-guide.md` ในแอป Vite ลิงก์และรูปภาพที่ใช้พาธสัมพัทธ์จะยึดตำแหน่งของไฟล์ต้นฉบับ ส่วนไฟล์ข้ามโดเมนต้องเปิด CORS ให้กับแอป

บล็อก Media ของ MDE UI เช่น `video`, `audio` และ `track` ใช้ตำแหน่งไฟล์ต้นฉบับเป็นฐานของพาธเช่นกัน เมื่อกำหนด Markdown แบบ inline หรือผ่าน `viewer.markdown` จะใช้ URL ของหน้าเว็บ

`ui` เป็น boolean attribute เพิ่มเมื่อจะใช้ปลั๊กอิน MDE UI เช่น `:badge[Beta]`, `::: card` หรือ code fence ภาษา `flow` คอมโพเนนต์จะโหลดชุดปลั๊กอินเมื่อมีแอตทริบิวต์นี้ หากต้องการปิดให้เอาแอตทริบิวต์ออก

## อัปเดตเอกสารจาก JavaScript

ตั้ง Markdown จาก JavaScript ได้โดยกำหนดพร็อพเพอร์ตี `markdown` ค่านั้นมีลำดับก่อน `src` และ Markdown แบบ inline ตั้งเป็น `null` เพื่อกลับไปใช้ค่าจาก HTML

```js
import 'mde/viewer'

const viewer = document.querySelector('mde-viewer')
viewer.addEventListener('mde-render', ({ detail }) => {
  console.log(detail.env.diagnostics)
})
viewer.addEventListener('mde-error', ({ detail }) => {
  console.error(detail.error)
})
viewer.markdown = '# เอกสารที่อัปเดตแล้ว'
```

## แอตทริบิวต์และพร็อพเพอร์ตี

| ชื่อ                 | การใช้งาน                                 |
| ------------------ | ---------------------------------------- |
| `src`              | URL ของไฟล์ Markdown                      |
| `markdown`         | พร็อพเพอร์ตี JavaScript รับสตริงหรือ `null`    |
| `theme`            | `light`, `dark` หรือ `ocean`              |
| `anchor-prefix`    | คำนำหน้าสำหรับ ID หัวข้อและลิงก์ภายใน          |
| `task-storage-key` | เปิดการบันทึกสถานะ checklist ตามคีย์ของเอกสาร |
| `ui`               | เปิดชุดปลั๊กอิน [MDE UI](ui.md) เมื่อมีแอตทริบิวต์นี้ |
| `allow-form-requests` | ใช้ร่วมกับ `ui` เพื่ออนุญาตให้เอกสารเรียก API และเปลี่ยนหน้าหลังส่งฟอร์ม |

ลำดับแหล่ง Markdown คือ `markdown` → `src` → `<script type="text/markdown">` ภายใน viewer

## Events

ดู [Events API](events.md) สำหรับตัวอย่างรับ event จาก Viewer และองค์ประกอบภายในเอกสาร

| Event             | ข้อมูลใน `detail`                                              |
| ----------------- | ------------------------------------------------------------ |
| `mde-render`      | `{ root, env }` หลังแสดงเอกสาร ใช้ `env.diagnostics` อ่านผลตรวจ |
| `mde-error`       | `{ error }` เมื่อโหลดหรือประมวลผลเอกสารล้มเหลว                   |
| `mde-task-change` | `{ title, index, line, checked }` จาก checklist ภายในเอกสาร  |
