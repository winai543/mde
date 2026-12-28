# Engine API

ใช้ `createEngine()` เมื่อต้องการควบคุมการเรนเดอร์ รับ event หรือติดตั้งปลั๊กอินจาก JavaScript

## ติดตั้งและเรนเดอร์

ในแอป Vite ให้ติดตั้งจากโฟลเดอร์นี้ด้วย `npm install /path/to/MDE` หรือใช้ `npm pack` แล้วติดตั้งไฟล์ tgz ที่ได้ ตัวอย่างนี้ใช้ชื่อแพ็กเกจในเครื่อง ยังไม่ได้เผยแพร่ขึ้น npm

วาง `<article id="post"></article><script type="module" src="/src/main.js"></script>` ใน `index.html` แล้วใส่ตัวอย่างนี้ไว้ใน `src/main.js`

```js
import { createEngine } from 'mde'

const engine = createEngine()

const post = document.querySelector('#post')
const source = '# บันทึกวันนี้\n\n- [ ] อ่านคู่มือ'
const env = {}
const root = engine.render(source, post, {
  theme: 'ocean',
  env,
  anchorPrefix: 'post-42-',
  taskStorageKey: 'post-42',
  dividerVariant: 'gradient',
  dividerLabel: '✦',
  bulletStyle: 'square',
  dropCap: true,
})
console.log(env.diagnostics)

post.addEventListener('mde-task-change', (event) => {
  const { title, index, line, checked } = event.detail
  console.log(title, index, line, checked)
})
```

`engine.render(source, target, options?)` รับสตริงและ DOM Element แทนที่เนื้อหาใน target แล้วคืน `mde-document` ทันที การเน้นโค้ด สมการ และแผนภาพโหลดแยกเมื่อพบในเอกสาร เรียกซ้ำเมื่อ source เปลี่ยน สถานะเปิดปิด การกรองและการเรียงตารางจะเริ่มใหม่

## Render options

| Option         | ค่าเริ่มต้น    | การใช้งาน                                              |
| -------------- | ---------- | ----------------------------------------------------- |
| anchorPrefix   | สตริงว่าง    | แยก ID ของแต่ละเอกสารในหน้าเดียวกัน รวมลิงก์ภายในและเชิงอรรถ |
| theme          | สืบทอด CSS  | เลือก `light`, `dark` หรือ `ocean`                      |
| allowDemos     | false      | เปิดปุ่ม Run demo สำหรับเอกสารที่เชื่อถือได้                    |
| allowFormRequests | false | อนุญาตให้ฟอร์ม MDE UI เรียก API และเปลี่ยนปลายทางหลังส่งสำเร็จ |
| assetBase | URL ของหน้าเว็บ | URL ต้นทางสำหรับพาธสัมพัทธ์ในบล็อก Media ของ MDE UI |
| env            | อ็อบเจ็กต์ใหม่ | อ่าน `env.diagnostics` หลัง render และส่งข้อมูลให้ปลั๊กอิน     |
| taskStorageKey | สตริงว่าง    | ระบุชื่อเอกสารเพื่อเปิด localStorage                        |
| dropCap        | false      | ขยายอักษรแรกของย่อหน้าหลักแรก                             |
| dividerVariant | solid      | เลือก solid, dashed หรือ gradient                       |
| dividerLabel   | สตริงว่าง    | ข้อความกลางเส้นคั่น                                       |
| bulletStyle    | สตริงว่าง    | ค่า CSS list-style-type เช่น circle หรือ square          |

## Checklist events

ดู [Events API](events.md) สำหรับรายการ event และตัวอย่าง JavaScript ของแต่ละตัว

Event ส่งขึ้นไปยัง element แม่เสมอ โดย line เริ่มที่ 1 และ index เริ่มที่ 0 นับเฉพาะงานชื่อเดียวกัน หากเปิด taskStorageKey สถานะที่บันทึกไว้จะมีผลเหนือเครื่องหมายใน source ใช้ key ใหม่เมื่อต้องการแยกชุดข้อมูล การเปลี่ยนชื่องานหรือสลับงานชื่อซ้ำอาจเปลี่ยนการจับคู่ Playground ใช้ event แก้ source จึงปิด taskStorageKey ไว้

## validate(source) และ use(plugin, options?)

ใช้ `validate()` เพื่อตรวจ directive ก่อนเรนเดอร์ ดูรายละเอียดใน [Markdown และบล็อกโต้ตอบ](markdown.md) ใช้ `use()` เพื่อติดตั้งปลั๊กอินและคืน engine สำหรับเรียกต่อกันได้ ดู [คู่มือปลั๊กอิน](plugins.md) สำหรับ API ของ `setup()`
