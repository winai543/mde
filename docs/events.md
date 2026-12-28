# Events ของ MDE และ MDE UI

ใช้ `addEventListener()` รับการเปลี่ยนแปลงจากเอกสาร เช่น ติ๊ก checklist เปลี่ยนแท็บ กรอง Dashboard หรือเลื่อนสไลด์ ข้อมูลของแต่ละ event อยู่ใน `event.detail` ใช้ตัวอย่างด้านล่างร่วมกับ [Engine API](engine.md) หรือ [Web Component](viewer.md)

## เริ่มรับ Event

วาง `<article id="post"></article>` ในหน้า แล้วลงทะเบียน listener บน `post` ซึ่งเป็น element ครอบเอกสาร เมื่อเรนเดอร์ใหม่ listener ยังคงอยู่ที่เดิม

```js
import { createEngine } from 'mde'
import { mdeUI } from 'mde/ui'

const post = document.querySelector('#post')
const engine = createEngine().use(mdeUI)

post.addEventListener('mde-task-change', ({ detail }) => {
  console.log(detail.line, detail.checked)
})

engine.render('# เตรียมเอกสาร\n\n- [ ] ตรวจคู่มือ', post)
```

Events ด้านล่างเป็น `CustomEvent` ที่มี `bubbles: true` และ `composed: true` จึงรับได้จาก element ครอบเอกสารแม้ปุ่มอยู่ใน Shadow DOM ใช้ `event.currentTarget` อ้าง element ที่ลงทะเบียน และใช้ `event.composedPath()` หากต้องระบุต้นทางภายในเอกสารหลังผ่าน Shadow DOM

ถ้าแอปถอดหน้าหรือเปลี่ยน route สามารถผูก listener กับ `AbortController` แล้วเรียก `controller.abort()` เมื่อถอดหน้า TypeScript รู้จัก `event.detail` เมื่อ import `mde`, `mde/viewer` หรือ `mde/ui` ตามคอมโพเนนต์ที่ใช้

## โหลดและแสดงเอกสาร

สอง event ในส่วนนี้ส่งจาก `<mde-viewer>` วาง `<mde-viewer id="viewer" ui></mde-viewer>` ในหน้าและ import `mde/viewer` หากเรียก `engine.render()` โดยตรง เมธอดคืน root และเขียนผลตรวจใน `env` ทันที

### mde-render

ส่งเมื่อ Viewer นำเอกสารเข้า DOM สำเร็จ ใช้ `detail.root` เข้าถึงเอกสาร และ `detail.env.diagnostics` ตรวจ directive ตัวอย่างนี้แสดงจำนวนคำเตือนเมื่อเอกสารเปลี่ยน ส่วนการไฮไลต์โค้ด สมการ และ Mermaid อาจยังโหลดต่อหลัง event นี้

```js
import 'mde/viewer'

const viewer = document.querySelector('#viewer')
viewer.addEventListener('mde-render', ({ detail: { root, env } }) => {
  console.log(root.querySelector('h1')?.textContent)
  console.log(env.diagnostics?.length ?? 0, 'directive issues')
})
viewer.markdown = '# คู่มือทีม'
```

### mde-error

ส่งเมื่อ Viewer โหลดหรือเรนเดอร์เอกสารล้มเหลว ใช้ `detail.error` แสดงสถานะหรือเก็บข้อมูลสำหรับดีบัก ตัวอย่างนี้รับข้อผิดพลาดจาก URL ที่ไม่มีไฟล์

```js
import 'mde/viewer'

const viewer = document.querySelector('#viewer')
viewer.addEventListener('mde-error', ({ detail: { error } }) => {
  console.error('เปิดเอกสารไม่สำเร็จ', error)
})
viewer.setAttribute('src', '/docs/missing.md')
```

ถ้าเคยกำหนด `viewer.markdown` ให้ตั้งเป็น `null` เพื่อให้ Viewer กลับไปโหลดจาก `src`

## โต้ตอบกับเอกสาร

ตัวอย่างต่อไปนี้ใช้ `post` จากส่วนเริ่มต้น เปลี่ยน Markdown ที่ส่งให้ `engine.render()` ให้มีองค์ประกอบตามที่อธิบาย หรือใช้เอกสารตัวอย่างที่ลิงก์ไว้

### mde-task-change

ส่งเมื่อเปลี่ยนสถานะงานใน checklist เช่น `- [ ] อ่านคู่มือ` ใช้ `title`, `index`, `line` และ `checked` เพื่อซิงก์กับ editor หรือบันทึกสถานะ `line` เริ่มที่ 1 ส่วน `index` เริ่มที่ 0 และนับเฉพาะงานชื่อเดียวกัน

```js
const taskStates = new Map()
post.addEventListener('mde-task-change', ({ detail }) => {
  const { title, index, line, checked } = detail
  taskStates.set(JSON.stringify([title, index]), checked)
  console.log('อัปเดตบรรทัด', line, checked)
})
```

### mde-tab-change

ส่งจากชุด `tabs` เมื่อเลือกแท็บอื่นด้วยเมาส์หรือคีย์บอร์ด ใช้ `label` ระบุชุดแท็บ และใช้ `index`, `previousIndex` กับ `title` จดจำตัวเลือก โดยทั้งสอง index เริ่มที่ 0 ลองใน [Product guide](../examples/product-guide.md)

```js
post.addEventListener('mde-tab-change', ({ detail }) => {
  const { label, previousIndex, index, title } = detail
  console.log(`${label}: ${previousIndex + 1} → ${index + 1} · ${title}`)
})
```

### mde-table-filter

ส่งเมื่อพิมพ์ในช่องค้นหาของตาราง Markdown หรือ `data-table` ใช้ `query`, `visibleRows` และ `totalRows` แสดงผลสรุปใน UI ของแอป

```js
post.addEventListener('mde-table-filter', ({ detail }) => {
  const { visibleRows, totalRows } = detail
  console.log(`แสดง ${visibleRows} จาก ${totalRows} แถว`)
})
```

### mde-table-sort

ส่งเมื่อกดหัวคอลัมน์เพื่อเรียงตาราง `column` เริ่มที่ 0 ส่วน `label` คือชื่อคอลัมน์และ `direction` เป็น `ascending` หรือ `descending` ใช้บอกสถานะการเรียงข้างตาราง

```js
post.addEventListener('mde-table-sort', ({ detail: { column, label, direction } }) => {
  console.log(`เรียงคอลัมน์ที่ ${column + 1} (${label}) แบบ ${direction}`)
})
```

### mde-disclosure-toggle

ส่งเมื่อเปิดหรือพับ `<details>` ใน Markdown หรือบล็อก `::: disclosure` ของ MDE UI ใช้ `open` และ `title` เพื่อปรับข้อมูลข้างแผงหรือติดตามว่าเปิดหัวข้อไหน ลองใน [MDE UI demo](../examples/mde-ui.md)

```js
post.addEventListener('mde-disclosure-toggle', ({ detail: { open, title } }) => {
  if (open) console.log('เปิดรายละเอียด', title)
})
```

### mde-spoiler-toggle

ส่งเมื่อผู้ใช้เผยหรือซ่อนข้อความจาก `:spoiler[คำใบ้]{label="เปิดดู"}` ใช้ `revealed` และ `label` เพื่อปรับสถานะของแบบฝึกหัดที่มีคำใบ้

```js
post.addEventListener('mde-spoiler-toggle', ({ detail: { revealed, label } }) => {
  if (revealed) console.log('ผู้ใช้เปิดคำใบ้', label)
})
```

### mde-copy

ส่งเมื่อคำสั่งคัดลอกเสร็จ `kind` เป็น `code-block`, `inline-code` หรือ `permalink` และ `ok` บอกว่าส่งค่าเข้า Clipboard สำเร็จหรือไม่ ใช้กับ toast ของแอป

```js
post.addEventListener('mde-copy', ({ detail: { kind, ok } }) => {
  console.log(ok ? 'คัดลอกแล้ว' : 'คัดลอกไม่สำเร็จ', kind)
})
```

### mde-image-zoom

ส่งเมื่อเปิดหรือปิดหน้าต่างซูมรูป Markdown ที่สามารถกดซูมได้ มี `open`, `src` และ `alt` ตัวอย่างนี้ปรับสถานะในแอปเมื่อดูภาพเต็ม

```js
post.addEventListener('mde-image-zoom', ({ detail: { open, alt } }) => {
  console.log(open ? 'เปิดภาพเต็ม' : 'ปิดภาพเต็ม', alt)
})
```

### mde-diagram-zoom

ส่งเมื่อปุ่มบวกหรือลบเปลี่ยนอัตราซูม Mermaid `scale` เท่ากับ `1` ที่ 100% ใช้แสดงตัวเลขซูมใน toolbar ของแอป

```js
post.addEventListener('mde-diagram-zoom', ({ detail: { scale } }) => {
  console.log(`ซูม ${Math.round(scale * 100)}%`)
})
```

### mde-demo-action

ส่งจากบล็อก `demo` ที่อนุญาตให้รันด้วย `allowDemos: true` โดย `action` เป็น `run`, `restart`, `stop`, `view` หรือ `resize` ทุกครั้งมี `title` และสองกรณีหลังมี `view` หรือ `width` เพิ่มตามลำดับ ใช้ติดตามการควบคุม preview ตัว event รันเดโมหมายถึงเปิด iframe แล้ว

```js
post.addEventListener('mde-demo-action', ({ detail }) => {
  if (detail.action === 'view') console.log(detail.title, detail.view)
  else if (detail.action === 'resize') console.log(detail.title, detail.width)
  else console.log(detail.title, detail.action)
})
```

## Dashboard และ Presentation

Events ในส่วนนี้ต้องเปิด MDE UI ใช้ [Sales Dashboard](../examples/sales-dashboard.md) และ [Presentation demo](../examples/presentation.md) เป็น Markdown สำหรับทดลองกับตัวอย่าง

### mde-dashboard-change

ส่งหลัง Dashboard คำนวณ KPI ตาราง และกราฟใหม่ `action` เป็น `filter`, `drill`, `clear-selection` หรือ `reset` ส่วน `filters` เป็นรายการตัวกรอง, `selection` คือหมวดที่เลือกจากกราฟหรือ `null` และ `datasets` มีจำนวนแถวที่มองเห็นกับจำนวนทั้งหมดของแต่ละชุด

```js
post.addEventListener('mde-dashboard-change', ({ detail }) => {
  console.log(detail.action, detail.filters, detail.selection)
  for (const { dataset, visibleRows, totalRows } of detail.datasets) {
    console.log(`${dataset}: ${visibleRows}/${totalRows} แถว`)
  }
})
```

### mde-chart-select

ส่งจากกราฟที่เปิด `"drill": true` เมื่อเลือกหรือยกเลิกหมวดหลัง Dashboard อัปเดตแล้ว ใช้ `dataset`, `field`, `value` และ `selected` เพื่อประสานแผงรายละเอียดของแอปเข้ากับการเลือกจากกราฟ

```js
post.addEventListener('mde-chart-select', ({ detail }) => {
  const { dataset, field, value, selected } = detail
  console.log(selected ? 'เลือกหมวด' : 'ยกเลิกหมวด', dataset, field, value)
})
```

### mde-slide-change

ส่งเมื่อเปลี่ยนหน้าจริง มี `index`, `previousIndex`, `total`, `title` และ `source` โดย `source` เป็น `button`, `keyboard`, `overview`, `presenter` หรือ `hash` ใช้ซิงก์ตัวนับหน้าหรือสถานะกับแอป

```js
post.addEventListener('mde-slide-change', ({ detail }) => {
  console.log(`${detail.index + 1}/${detail.total} · ${detail.title}`, detail.source)
})
```

### mde-presentation-mode

ส่งเมื่อสถานะ `presenting`, `overview`, `notesVisible` หรือ `controlsHidden` เปลี่ยน ใช้ปรับ toolbar ของแอปตามโหมดนำเสนอ

```js
post.addEventListener('mde-presentation-mode', ({ detail }) => {
  document.body.classList.toggle('presenting-slides', detail.presenting)
  console.log('โน้ตแสดงอยู่', detail.notesVisible)
})
```

### mde-presentation-action

ส่งเมื่อเปิดหรือโฟกัสหน้าต่าง Presenter view หรือเมื่อเริ่มคำขอพิมพ์ มี `action` เป็น `presenter-open` หรือ `print-request` และ `index` คือสไลด์ปัจจุบัน ใช้แสดงสถานะหรือเก็บสถิติการเรียกคำสั่งพิมพ์

```js
post.addEventListener('mde-presentation-action', ({ detail: { action, index } }) => {
  console.log(action, `สไลด์ ${index + 1}`)
})
```

## พฤติกรรมที่ใช้ Event ของเบราว์เซอร์

ใช้ `click` เพื่อรับการกดลิงก์ Markdown และใช้ `keydown` สำหรับคีย์ลัดของแอป ส่วนการเลื่อน ลาก หรือชี้เมาส์เป็น DOM events ตามปกติ Events ชุด MDE รายงานสถานะหรือคำสั่งของคอมโพเนนต์เพื่อให้ฝั่งแอปไม่ต้องอ้างปุ่มภายใน Shadow DOM

## Forms และ Dialogs

เปิด MDE UI แล้วใช้ [Forms & Dialogs](../examples/forms-and-dialogs.md) เพื่อทดลอง event เหล่านี้

| Event | `event.detail` |
| --- | --- |
| `mde-form-invalid` | `{ formId, errors }` เมื่อการตรวจในหน้าพบข้อผิดพลาด แต่ละรายการมี `name` และ `message` |
| `mde-form-submit` | `{ formId, data, submitter }` หลังตรวจผ่านและก่อนส่ง API ใช้ `event.preventDefault()` เพื่อจัดการส่งเอง `data` เป็น `FormData` และ `submitter` เป็น `{ name, value }` หรือ `null` |
| `mde-form-success` | `{ formId, response }` เมื่อ API ตอบ 2xx หรือฟอร์มที่ไม่มี endpoint ส่งในหน้า `response` เป็น `Response` หรือ `null` ใช้ `event.preventDefault()` เพื่อจัดการผลสำเร็จเอง |
| `mde-form-error` | `{ formId, reason, message, response, errors }` เมื่อส่งไม่สำเร็จ `reason` เป็น `disabled`, `configuration`, `http`, `network`, `timeout` หรือ `canceled` ใช้ `event.preventDefault()` หากแอปจัดการข้อความสถานะหรือ dialog เอง |
| `mde-form-reset` | `{ formId }` ส่งหลังคืนค่าฟิลด์เป็นค่าเริ่มต้น |
| `mde-form-button` | `{ formId, name, value }` เมื่อกด `input` ชนิด `button` |
| `mde-dialog-close` | `{ kind, result }` จาก directive ที่เปิด dialog โดย alert คืน `undefined`, confirm คืน boolean และ prompt คืนข้อความหรือ `null` เมื่อยกเลิก |

```js
post.addEventListener('mde-form-submit', ({ detail }) => {
  if (detail.formId !== 'contact') return
  const email = detail.data.get('email')
  const attachments = detail.data.getAll('attachment')
  // ส่ง email และ attachments ให้ส่วนประมวลผลของแอป
})

post.addEventListener('mde-dialog-close', ({ detail }) => {
  if (detail.kind === 'prompt' && detail.result !== null)
    document.querySelector('#project-name').textContent = detail.result
})
```

ใช้ `getAll()` สำหรับชื่อซ้ำ เช่น checkbox หลายช่องหรือ select แบบ multiple และอ่านไฟล์เป็น `File` จาก `data` MDE UI แสดงข้อผิดพลาดใต้ช่องก่อนส่ง event เว้นแต่เปิด `novalidate=true` เมื่อใช้ `endpoint` สามารถอ่านผลตอบกลับใน `mde-form-success` ผ่าน `detail.response.json()` ตามชนิดข้อมูลที่ API ส่งมา

## Media

เปิด MDE UI แล้วลองกับ [Media UI](../examples/media-ui.md)

| Event | ข้อมูลใน `detail` |
| --- | --- |
| `mde-media-action` | `{ id, kind, action, src }` เครื่องเล่น `audio` และ `video` ส่ง `ready`, `play`, `pause`, `ended` หรือ `error` พร้อม `currentTime` เป็นวินาที รูป `picture` ส่ง `ready` หรือ `error` ส่วน `embed` ส่ง `load` เมื่อเปิดเฟรม รวมถึงเมื่อใช้ `open=true` และส่ง `unload` เมื่อกดปิด |
| `mde-gallery-change` | `{ id, index, previousIndex, total, label }` เมื่อเปลี่ยนรูปในแกลเลอรี ทั้งสอง index เริ่มที่ 0 |

```js
post.addEventListener('mde-media-action', ({ detail }) => {
  if (detail.kind === 'video' && detail.action === 'ended')
    console.log('เล่นวิดีโอจบ', detail.id, detail.currentTime)
})

post.addEventListener('mde-gallery-change', ({ detail }) => {
  console.log(detail.index + 1, detail.total, detail.label)
})
```
