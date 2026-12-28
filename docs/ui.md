# MDE UI

เพิ่มองค์ประกอบสำหรับคู่มือและเอกสารผลิตภัณฑ์ เช่น badge, card, grid และ timeline

## ใช้ใน Playground

ช่อง **MDE UI** ที่หัวแผง **Preview** เปิดไว้ตามค่าเริ่มต้น จึงใช้ `card`, `disclosure`, `:kbd[…]` และองค์ประกอบอื่นได้ทันที เอาติ๊กออกได้เมื่อต้องการปิด Playground จะจำการตั้งค่าแยกตามร่างระหว่างสลับตัวอย่าง และ **Export .html** ใช้สถานะเดียวกับ Preview

## เปิดชุดปลั๊กอิน

เปิดชุดปลั๊กอิน UI อย่างเป็นทางการด้วย `.use(mdeUI)` บน engine ที่มีอยู่ หรือสร้าง engine ใหม่ตามตัวอย่างนี้

```js
import { createEngine } from 'mde'
import { mdeUI } from 'mde/ui'

const engine = createEngine().use(mdeUI)
engine.render(
  ':badge[Ready] กด :kbd[Enter] เพื่อ ==เริ่มต้น==',
  document.querySelector('#post'),
)
```

ชุดนี้มีปลั๊กอิน 26 ตัว ครอบคลุมสไลด์นำเสนอ แผนภาพ กราฟข้อมูล กล่องเนื้อหา เลย์เอาต์การ์ด ตัวเลขสรุป แถบความคืบหน้า ไทม์ไลน์ และข้อความที่กดเปิดดูได้ หากต้องการเส้นข้างย่อหน้าหรือปิดสารบัญ ให้ใช้ `.use(mdeUI, { paragraph: true, outline: false })` หากต้องการเฉพาะแผนภาพ ให้ import `flowPlugin` จาก `mde/ui` แล้วเรียก `.use(flowPlugin)` ดู [รายการปลั๊กอินและตัวเลือกทั้งหมด](../ui/README.md)

สำหรับโปรเจกต์ที่ติดตั้ง MDE 1.x อยู่แล้วและต้องการแยกแพ็กเกจ ให้รัน `npm pack ./ui` จากโฟลเดอร์ MDE แล้วติดตั้งไฟล์ที่ได้ด้วย `npm install /path/to/mde-ui-1.0.0.tgz` ในแอป จากนั้นเปลี่ยน import เป็น `import { mdeUI } from 'mde-ui'` ตัวเสริมใช้ engine เดิมผ่าน peer dependency

## Dashboard

ใช้ `dashboard`, `panel` และ `kpi` เพื่อจัดหน้าแบบหลายคอลัมน์ แล้วให้กราฟ ตาราง และ KPI อ่านชุดข้อมูลร่วมและอัปเดตตามตัวกรอง เริ่มจาก [คู่มือจัด Dashboard](dashboard.md) หรือเลือก **Sales dashboard**, **Project dashboard** หรือ **Survey dashboard** ใน Playground

## Presentation

ใช้ `presentation` และ `slide` เขียนชุดสไลด์ด้วย Markdown พร้อมเลย์เอาต์ ธีม โหมดเต็มจอ โน้ตผู้พูด และหน้าต่าง Presenter view เริ่มจาก [คู่มือทำสไลด์นำเสนอ](presentation.md) หรือเลือก **Presentation** ใน Playground

## กราฟข้อมูล

ใช้ code fence ภาษา `chart` เพื่อแสดงกราฟ 13 แบบ ดู [โค้ดสำหรับคัดลอก](../ui/README.md#chart), [ตัวอย่างกราฟพื้นฐาน](../examples/mde-ui.md#charts) และ [กราฟสำหรับ Dashboard](../examples/dashboard.md) เปิดใช้เฉพาะกราฟด้วย `.use(chartPlugin)` จาก `mde/ui`

## ตัวอย่างที่ใช้ได้ทันที

เปิด [ตัวอย่างพร้อมคัดลอกของปลั๊กอินทั้ง 26 ตัว](../ui/README.md#ตัวอย่างพร้อมคัดลอก) เพื่อเลือกโค้ดตามองค์ประกอบที่ต้องการใช้

```markdown
:badge[Beta] กด :kbd[Enter] เพื่อเริ่ม

::: card {title="ตั้งค่าโปรเจกต์"}
เปิด Playground เพื่อทดลอง Markdown
:::
```

สำหรับ `<mde-viewer>` ให้เพิ่มแอตทริบิวต์ `ui` ดู [Web Component](viewer.md) และ [ตัวอย่าง MDE UI แบบโต้ตอบ](../examples/mde-ui.md)

## Forms และ Dialogs

เลือก **Forms & Dialogs** ใน Playground หรือเปิด [ตัวอย่างใน Reader](../examples/forms-and-dialogs.md) ฟอร์มรองรับ input ทั้ง 22 ประเภทของ HTML รวมถึง `textarea`, `select`, `optgroup` และ `fieldset` ช่องบังคับมีเครื่องหมาย `*` และฟอร์มแสดงข้อผิดพลาดใต้ช่องพร้อมย้ายโฟกัสไปจุดแรกที่ต้องแก้ ตั้ง `endpoint` เพื่อส่งไปยัง API และกำหนดการแสดงข้อความ เปิด dialog คืนค่าฟอร์ม หรือเปลี่ยนหน้าหลังส่งสำเร็จ ตัวอย่าง **ทดสอบ HTTP POST** ใช้ httpbin สำหรับข้อมูลจำลอง ดู [ตัวเลือกฟอร์มและ API](../ui/README.md#forms)

ใช้ `:alert[…]`, `:confirm[…]` และ `:prompt[…]` เพื่อสร้างปุ่มเปิดกล่องโต้ตอบใน Markdown หรือ import `mdeAlert`, `mdeConfirm` และ `mdePrompt` เพื่อเรียกจาก JavaScript กล่องโต้ตอบอยู่ในหน้าเว็บและรองรับคีย์บอร์ด ดู [ไวยากรณ์ฟอร์ม](../ui/README.md#forms), [Dialog API](../ui/README.md#dialogs) และ [Events](events.md#forms-และ-dialogs)

## Media

เลือก **Media UI** ใน Playground เพื่อทดลองเครื่องเล่นเสียงและวิดีโอพร้อมคำบรรยาย WebVTT, รูป responsive, แกลเลอรี, สื่อแบบฝัง และไฟล์แนบ บล็อก `audio` และ `video` รองรับแหล่งสื่อสำรองหลายรูปแบบ ส่วน `embed` โหลดเฟรมเมื่อผู้ใช้งานกดเปิด หรือใช้ `open=true` เพื่อโหลดทันทีเมื่อเรนเดอร์ ดู [ตัวอย่าง](../examples/media-ui.md), [ตัวเลือกแต่ละบล็อก](../ui/README.md#media) และ [Media events](events.md#media)
