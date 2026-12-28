# MDE UI

ชุดปลั๊กอิน UI อย่างเป็นทางการสำหรับ MDE 1.x ใช้ในเบราว์เซอร์ร่วมกับ MDE ที่ติดตั้งไว้แล้ว

```js
import { createEngine } from 'mde'
import { mdeUI } from 'mde-ui'

const engine = createEngine().use(mdeUI)
engine.render(':badge[Ready] กด :kbd[Enter] เพื่อ ==เริ่มต้น==', document.querySelector('#post'), { theme: 'ocean' })
```

ถ้าใช้ MDE รุ่นที่รวม UI แล้ว ให้เปลี่ยนแหล่ง import จาก `mde-ui` เป็น `mde/ui` ได้เลย เลือกใช้เพียงทางเดียวต่อ engine โดยไม่ต้องโหลด CSS เพิ่ม

## รายการปลั๊กอิน

เลือกชื่อปลั๊กอินในตารางเพื่อไปยังตัวอย่าง แล้วกด **Copy** ที่บล็อกโค้ด ตัวอย่าง Markdown ใช้ได้ใน Playground เมื่อเปิด **MDE UI** ที่แผง Preview

| ตัวเลือก | ปลั๊กอิน | วิธีเขียน |
| --- | --- | --- |
| [highlight](#highlight) | `highlightPlugin` | `==ข้อความ==` |
| [flow](#flow) | `flowPlugin` | ใช้ code fence ภาษา `flow` และคั่นขั้นตอนด้วย `->` หรือ `→` |
| [chart](#chart) | `chartPlugin` | ใช้ code fence ภาษา `chart` พร้อมข้อมูล JSON สำหรับกราฟ 13 แบบ |
| [dashboard](#dashboard) | `dashboardPlugin` | `::: dashboard`, `::: panel` และ `::: kpi` สำหรับจัด Dashboard |
| [presentation](#presentation) | `presentationPlugin` | `::: presentation` และ `::: slide` สำหรับชุดสไลด์พร้อมตัวควบคุม |
| [notice](#notice) | `noticePlugin` | `::: notice {variant=warning}` เลือก `accent` หรือ `warning` |
| [badge](#badge) | `badgePlugin` | `:badge[Beta]{variant=muted}` เลือก `accent` หรือ `muted` |
| [kbd](#kbd) | `kbdPlugin` | `:kbd[Ctrl] + :kbd[S]` |
| [card](#card) | `cardPlugin` | `::: card {title="หัวข้อ"}` ต้องระบุชื่อ |
| [disclosure](#disclosure) | `disclosurePlugin` | `::: disclosure {title="คำถาม" open=true}` ต้องระบุชื่อ ค่าเริ่มต้นพับไว้ |
| [hero](#hero) | `heroPlugin` | `::: hero {eyebrow="คู่มือ"}` วางหัวข้อและเนื้อหา Markdown ในบล็อก |
| [grid](#grid) | `gridPlugin` | `::: grid {columns=3}` จัดบล็อกย่อยเป็นสองหรือสามคอลัมน์ตามพื้นที่ |
| [metric](#metric) | `metricPlugin` | `::: metric {label="บทความ" value="12"}` ระบุชื่อและค่าที่แสดง |
| [progress](#progress) | `progressPlugin` | `::: progress {label="ตรวจแล้ว" value=12 max=15}` ค่าเริ่มต้นของ `max` คือ 100 |
| [timeline](#timeline) | `timelinePlugin` | `::: timeline {label="กำหนดการ"}` ใช้ครอบบล็อกเหตุการณ์ |
| [milestone](#milestone) | `milestonePlugin` | `::: milestone {title="เปิดตัว" date=2026-12-28}` ใช้เดี่ยวหรือใน timeline |
| [quote](#quote) | `quotePlugin` | `::: quote {by="ทีมเอกสาร"}` แสดงข้อความอ้างอิงและที่มา |
| [figure](#figure) | `figurePlugin` | `::: figure {caption="ผลการทดสอบ"}` เพิ่มคำบรรยายให้รูป ตาราง หรือแผนภาพ |
| [tag](#tag) | `tagPlugin` | `:tag[Docs]{tone=accent}` เลือก `accent` หรือ `neutral` |
| [samp](#samp) | `sampPlugin` | `:samp[Build complete]` แสดงผลลัพธ์ที่โปรแกรมส่งออก |
| [spoiler](#spoiler) | `spoilerPlugin` | `:spoiler[คำตอบ]{label="เปิดดู"}` ซ่อนข้อความไว้จนกดปุ่ม |
| [forms](#forms) | `formPlugin` | `::: form` พร้อม input, textarea, select และ fieldset |
| [dialogs](#dialogs) | `dialogPlugin` | `:alert[…]`, `:confirm[…]` และ `:prompt[…]` |
| [media](#media) | `mediaPlugin` | `::: audio`, `::: video`, `::: picture`, `::: gallery`, `::: embed` และ `::: file` |
| [outline](#outline) | `documentOutlinePlugin` | อ่าน YAML front matter ใช้ `title` ตั้งชื่อเอกสารและ `toc: true` สร้างสารบัญ H2–H3 |
| [paragraph](#paragraph) | `paragraphPlugin` | เพิ่มเส้นข้างทุกย่อหน้าด้วย component override ปิดไว้ตามค่าเริ่มต้น |

## ตัวอย่างพร้อมคัดลอก

### highlight

เน้นคำหรือวลีในย่อหน้า

```markdown
บันทึกร่างแล้ว สถานะคือ ==พร้อมตรวจสอบ==
```

### flow

สร้างแผนภาพขั้นตอนด้วย code fence ภาษา `flow` ใช้ `->` หรือ `→` คั่นแต่ละขั้น

~~~~markdown
```flow
เขียนร่าง -> ตรวจทาน -> เผยแพร่
```
~~~~

### chart

ใช้บล็อกภาษา `chart` แล้วใส่ JSON ที่มี `type` และข้อมูล กราฟมีคำอธิบายชุดข้อมูลและเมนู **Chart data** สำหรับอ่านค่าดิบ ใช้ใน Playground, `<mde-viewer ui>` และไฟล์ที่ส่งออกด้วย **Export .html**

| ประเภท | ข้อมูลที่ต้องใส่ |
| --- | --- |
| `bar`, `line`, `area`, `horizontal-bar`, `stacked-bar`, `heatmap` | `labels` และ `series` แต่ละชุดมี `name` กับ `values` ที่มีจำนวนค่าเท่ากับป้าย |
| `pie`, `donut` | `labels` และ `values` ที่ยาวเท่ากัน ค่าต้องไม่ติดลบและมีอย่างน้อยหนึ่งค่าที่มากกว่าศูนย์ |
| `scatter` | `series` แต่ละชุดมี `name` กับ `points` ซึ่งเป็นคู่ตัวเลข `[x, y]` |
| `combo` | เหมือนกราฟแท่งและเพิ่ม `type: "bar"` หรือ `"line"` ในแต่ละชุด ทุกชุดใช้แกน Y เดียวกัน |
| `histogram` | `values` เป็นตัวอย่างตัวเลข เพิ่ม `bins` เป็นจำนวนช่วง 1–100 ได้ |
| `sparkline` | `values` เป็นค่าตามลำดับ เพิ่ม `labels` ที่มีความยาวเท่ากันได้ |
| `gauge` | `value` อยู่ระหว่าง `min` และ `max` ค่าเริ่มต้นของช่วงคือ 0 ถึง 100 เพิ่ม `target` ในช่วงเดียวกันเพื่อแสดงเส้นเป้าหมาย |

เพิ่ม `title` เพื่อตั้งชื่อกราฟ และใช้ `xLabel` กับ `yLabel` เพื่อตั้งชื่อแกนในกราฟที่มีแกน ค่าใน JSON ใช้ตัวเลข เช่น `24`

**Bar** แท่งสำหรับเทียบค่าระหว่างหมวด รองรับหลายชุดและค่าติดลบ

~~~~markdown
```chart
{
  "type": "bar",
  "title": "ยอดสั่งซื้อรายเดือน",
  "labels": ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย."],
  "series": [
    {"name": "ออนไลน์", "values": [24, 37, 29, 48]},
    {"name": "หน้าร้าน", "values": [18, 25, 32, 30]}
  ]
}
```
~~~~

**Line** เส้นสำหรับดูแนวโน้มตามลำดับป้ายแกน X

~~~~markdown
```chart
{
  "type": "line",
  "title": "ผู้เข้าชมรายสัปดาห์",
  "labels": ["สัปดาห์ 1", "สัปดาห์ 2", "สัปดาห์ 3", "สัปดาห์ 4"],
  "series": [
    {"name": "ผู้เข้าชม", "values": [140, 180, 165, 230]}
  ]
}
```
~~~~

**Area** เส้นพร้อมพื้นที่สีจากค่าไปถึงเส้นศูนย์

~~~~markdown
```chart
{
  "type": "area",
  "title": "จำนวนเอกสารที่อ่าน",
  "labels": ["จ.", "อ.", "พ.", "พฤ.", "ศ."],
  "series": [
    {"name": "เอกสาร", "values": [18, 25, 22, 33, 43]}
  ]
}
```
~~~~

**Pie** วงกลมสำหรับแสดงสัดส่วนของแต่ละหมวด

~~~~markdown
```chart
{
  "type": "pie",
  "title": "ประเภทเอกสาร",
  "labels": ["คู่มือ", "ตัวอย่าง", "API"],
  "values": [12, 8, 5]
}
```
~~~~

**Donut** วงแหวนสำหรับแสดงสัดส่วน พร้อมยอดรวมตรงกลาง

~~~~markdown
```chart
{
  "type": "donut",
  "title": "ช่องทางการเข้าชม",
  "labels": ["ค้นหา", "ลิงก์ตรง", "แนะนำต่อ"],
  "values": [52, 28, 20]
}
```
~~~~

**Scatter** จุดสำหรับเทียบตัวแปรเชิงตัวเลขสองตัว แต่ละจุดเขียนเป็นคู่ [x, y]

~~~~markdown
```chart
{
  "type": "scatter",
  "title": "เวลาอ่านและความยาวเอกสาร",
  "xLabel": "จำนวนหน้า",
  "yLabel": "นาที",
  "series": [
    {"name": "คู่มือ", "points": [[2, 4], [5, 8], [7, 13], [8, 12]]},
    {"name": "ตัวอย่าง", "points": [[2, 3], [4, 6], [6, 7], [8, 9]]}
  ]
}
```
~~~~

#### กราฟสำหรับ Dashboard

[Sales Dashboard](../examples/dashboard.md) แสดงกราฟด้านล่างในเลย์เอาต์เดียวกัน แก้ข้อมูลในแต่ละบล็อกแล้วนำไปวางใน Dashboard ของคุณได้

**Horizontal bar** เทียบหมวดหมู่ที่มีชื่อยาว และใช้แกน X สำหรับตัวเลข

~~~~markdown
```chart
{"type":"horizontal-bar","title":"ยอดแยกช่องทาง","labels":["ออนไลน์","หน้าร้าน"],"series":[{"name":"ยอดขาย","values":[140,92]}]}
```
~~~~

**Stacked bar** เทียบยอดรวมและองค์ประกอบในแต่ละหมวด ค่าบวกและลบซ้อนแยกกันที่เส้นศูนย์

~~~~markdown
```chart
{
  "type":"stacked-bar",
  "labels":["ม.ค.","ก.พ.","มี.ค."],
  "series":[{"name":"ออนไลน์","values":[28,35,42]},{"name":"หน้าร้าน","values":[18,23,22]}]
}
```
~~~~

**Combo** เปรียบเทียบแท่งกับเส้นบนแกนเดียวกัน เช่น ยอดจริงกับเป้าหมาย

~~~~markdown
```chart
{
  "type":"combo",
  "labels":["ม.ค.","ก.พ.","มี.ค."],
  "series":[
    {"name":"ยอดจริง","type":"bar","values":[46,58,64]},
    {"name":"เป้าหมาย","type":"line","values":[50,55,60]}
  ]
}
```
~~~~

**Histogram** นับตัวอย่างในช่วงที่กว้างเท่ากัน ค่าขอบด้านขวารวมอยู่ในช่วงสุดท้าย

~~~~markdown
```chart
{"type":"histogram","title":"เวลาจัดส่ง (วัน)","values":[1,2,2,2,3,3,4,4,5,6],"bins":5}
```
~~~~

**Heatmap** แต่ละชุดข้อมูลคือหนึ่งแถว ป้ายใน `labels` ใช้เป็นชื่อคอลัมน์

~~~~markdown
```chart
{
  "type":"heatmap",
  "title":"คำสั่งซื้อตามเวลา",
  "labels":["09:00","12:00","18:00"],
  "series":[{"name":"จันทร์","values":[12,32,46]},{"name":"อังคาร","values":[19,28,55]}]
}
```
~~~~

**Gauge** อ่านค่าปัจจุบันเทียบกับช่วงและจุดเป้าหมาย

~~~~markdown
```chart
{"type":"gauge","title":"ยอดสะสม (%)","min":0,"max":100,"value":72,"target":80}
```
~~~~

**Sparkline** เส้นแนวโน้มขนาดเล็กสำหรับวางในการ์ด KPI

~~~~markdown
```chart
{"type":"sparkline","title":"แนวโน้มรายได้","values":[25,32,29,38,35,43]}
```
~~~~

### dashboard

จัด KPI กราฟ และตารางด้วย `dashboard`, `panel` และ `kpi` ใช้ `dataset` ประกาศข้อมูลร่วมกับ `dashboard-filter` และ `data-table` เพื่อโต้ตอบกับข้อมูล ดู [คู่มือพร้อมโค้ดและเทมเพลต Dashboard](../docs/dashboard.md)

```markdown
::::: dashboard {title="สรุปยอดขาย" columns=3}
:::: kpi {label="คำสั่งซื้อ" value="1,284" change="+8.2%" tone=positive}
::::
:::: panel {title="ช่องทางขาย" span=2}
ออนไลน์และหน้าร้าน
::::
:::::
```

### presentation

จัดสไลด์ด้วย `presentation` และ `slide` ใช้ `speaker-notes` ใส่โน้ต และ `slide-column` แบ่งคอลัมน์ ดู [คู่มือพร้อมตัวอย่าง](../docs/presentation.md)

```markdown
::::: presentation {title="สรุปผล" theme=ocean ratio=16:9}
:::: slide {layout=cover title="สรุปผลประจำเดือน"}
สามเรื่องที่ทีมต้องตัดสินใจ
::::
:::: slide {layout=section title="คำถามและข้อเสนอแนะ"}
::::
:::::
```

### notice

ใช้ `variant=warning` สำหรับข้อความเตือน หรือ `variant=accent` เพื่อเน้นข้อมูลทั่วไป

```markdown
::: notice {variant=warning}
ตรวจสอบลิงก์ภายในก่อนเผยแพร่
:::
```

### badge

ติดป้ายสั้น ๆ ข้างชื่อฟีเจอร์หรือสถานะ

```markdown
ระบบค้นหา :badge[Beta]{variant=muted}
```

### kbd

แสดงปุ่มหรือคีย์ลัดในข้อความ

```markdown
กด :kbd[Ctrl] + :kbd[S] เพื่อบันทึก
```

### card

จัดเนื้อหาพร้อมหัวข้อในการ์ด ระบุ `title` ทุกครั้ง

```markdown
::: card {title="เริ่มต้นใช้งาน"}
เลือกเอกสารตัวอย่างแล้วแก้ไขใน Playground
:::
```

### disclosure

พับรายละเอียดที่ผู้อ่านเลือกเปิดเอง เพิ่ม `open=true` เพื่อเปิดไว้ตั้งแต่แรก

```markdown
::: disclosure {title="เปิดไฟล์ HTML ที่ส่งออกอย่างไร?"}
ดับเบิลคลิกไฟล์ HTML เพื่อเปิดในเบราว์เซอร์
:::
```

### hero

ใช้เป็นส่วนเปิดของเอกสาร โดยเขียนหัวข้อและคำอธิบายไว้ในบล็อก

```markdown
::: hero {eyebrow="คู่มือ"}
## เริ่มต้นใช้งาน Workspace

เปิดโปรเจกต์แรกแล้วชวนทีมเข้ามาร่วมงาน
:::
```

### grid

จัดบล็อกย่อยเป็นคอลัมน์ ตัวอย่างนี้ใช้การ์ดสองใบ จึงเปิดและปิดกริดด้วยโคลอนสี่ตัว

```markdown
:::: grid {columns=2}
::: card {title="เขียน"}
ร่างเนื้อหาใน Markdown
:::

::: card {title="แชร์"}
ส่งออกเป็น HTML
:::
::::
```

### metric

แสดงค่าพร้อมป้ายกำกับและคำอธิบาย

```markdown
::: metric {label="บทความ" value="12"}
จำนวนบทความที่เผยแพร่แล้ว
:::
```

### progress

`value` คือค่าปัจจุบัน และ `max` คือค่าสูงสุด ตัวอย่างนี้แสดงความคืบหน้า 12 จาก 15

```markdown
::: progress {label="ตรวจเอกสาร" value=12 max=15}
ตรวจทานแล้ว 12 จาก 15 ฉบับ
:::
```

### timeline

รวมหลายเหตุการณ์ไว้ในลำดับเดียว ใช้ `milestone` เป็นบล็อกย่อย

```markdown
:::: timeline {label="กำหนดการเผยแพร่"}
::: milestone {title="ส่งร่าง" date=2026-12-12}
ส่งให้ทีมตรวจทาน
:::

::: milestone {title="เผยแพร่" date=2026-12-28}
เปิดเอกสารให้ผู้อ่าน
:::
::::
```

### milestone

แสดงเหตุการณ์หนึ่งรายการ ใช้แยกเดี่ยวหรือวางใน `timeline` ได้

```markdown
::: milestone {title="เปิดตัวคู่มือ" date=2026-12-28}
เผยแพร่คู่มือฉบับแรก
:::
```

### quote

แสดงข้อความอ้างอิงและชื่อผู้พูดหรือที่มา

```markdown
::: quote {by="ทีมเอกสาร"}
เพิ่มตัวอย่างสั้น ๆ ให้ผู้อ่านลองทำตามได้ทันที
:::
```

### figure

จัดกลุ่มรูป ตาราง หรือแผนภาพพร้อมคำบรรยาย ตัวอย่างนี้ใช้ตารางที่คัดลอกไปลองได้ทันที

```markdown
::: figure {caption="ผลการตรวจทานเอกสาร"}
| เอกสาร | สถานะ |
| --- | --- |
| คู่มือเริ่มต้น | ผ่าน |
:::
```

### tag

แสดงป้ายชื่อหมวดหมู่ เลือก `tone=accent` หรือ `tone=neutral`

```markdown
หมวดหมู่ :tag[Docs]{tone=accent}
```

### samp

แสดงตัวอย่างข้อความที่โปรแกรมส่งออก

```markdown
เมื่อสร้างไฟล์สำเร็จ ระบบจะแสดง :samp[Build complete]
```

### spoiler

ซ่อนข้อความไว้จนผู้อ่านกดปุ่มที่ตั้งชื่อผ่าน `label`

```markdown
คำใบ้ :spoiler[ใช้ Export .html เพื่อเปิดเอกสารแบบออฟไลน์]{label="เปิดดู"}
```

### outline

วาง YAML front matter ไว้บรรทัดแรกของเอกสาร `title` ตั้งชื่อสำหรับการเข้าถึง และ `toc: true` สร้างสารบัญจากหัวข้อ H2–H3

```markdown
---
title: คู่มือ Workspace
toc: true
---

# คู่มือ Workspace

## เริ่มต้น

สร้าง Workspace แรกของคุณ

### เพิ่มสมาชิก

เชิญเพื่อนร่วมทีมเข้ามาทำงาน

## เผยแพร่

แชร์ลิงก์เอกสารให้ทีม
```

### paragraph

เปิด `paragraph: true` เพื่อเพิ่มเส้นข้างย่อหน้า ใช้ตัวอย่าง JavaScript นี้ในแอปที่ติดตั้ง MDE แล้ว หากแยกติดตั้งแพ็กเกจ UI ให้ import จาก `mde-ui`

```js
import { createEngine } from 'mde'
import { mdeUI } from 'mde/ui'

const engine = createEngine().use(mdeUI, { paragraph: true })
const target = document.body.appendChild(document.createElement('article'))

engine.render('ย่อหน้าแรก\n\nย่อหน้าที่สอง', target)
```

## ใช้หลายปลั๊กอินร่วมกัน

ปิดแต่ละบล็อกด้วย `:::` บนบรรทัดใหม่ เมื่อซ้อนบล็อกให้ใช้ `::::` เปิดและปิดบล็อกชั้นนอก

```markdown
:::: card {title="คู่มือ"}
::: disclosure {title="บันทึกอย่างไร?"}
กด :kbd[Ctrl] + :kbd[S]
:::
::::
```

`value` และ `max` ของ progress รับค่าตัวเลข โดย `max` ต้องมากกว่า 0 ค่านอกช่วงจะแสดงที่ขอบเขต 0 ถึง `max` หากค่าตัวเลขใช้ไม่ได้ คอมโพเนนต์จะแสดงเฉพาะชื่อและข้อความประกอบ

เปิดทุกตัวโดยค่าเริ่มต้นยกเว้น `paragraph` ใช้ตัวเลือก boolean เพื่อปิดบางตัวหรือเปิดเส้นข้างย่อหน้า ถ้าใช้เพียงบางตัวให้ลงทะเบียนทีละตัวได้

```js
import { createEngine } from 'mde'
import { mdeUI, badgePlugin, flowPlugin } from 'mde-ui'

const configured = createEngine().use(mdeUI, { outline: false, paragraph: true })
const minimal = createEngine().use(badgePlugin).use(flowPlugin)
```

ถ้า engine มี `validate` ให้ใช้ `engine.validate(source)` ตรวจตัวเลือก directive ได้ ส่วนการแสดงผลให้ใช้ `engine.render(source, target, { theme: 'dark' })` เพื่อใช้ธีมเดียวกับเอกสาร รองรับ `light`, `dark` และ `ocean`

### Forms

ใช้ `:::: form` ครอบฟิลด์ และเพิ่มจำนวนโคลอนของบล็อกครอบเมื่อมีบล็อกซ้อนอีกชั้น ชื่อ `name` ของฟิลด์เป็นคีย์ใน `FormData` ส่วน `label` คือป้ายที่ผู้ใช้เห็น

```markdown
::::: form {id=contact lang=th title="ติดต่อทีม" submit="ส่งข้อความ" reset="ล้างค่า"}
::: input {type=email name=email label="อีเมล" autocomplete=email required=true}
:::
:::: select {name=topic label="หัวข้อ" required=true}
::: option {value="" label="เลือกหัวข้อ" disabled=true selected=true}
:::
::: option {value=question label="สอบถาม"}
:::
::: option {value=feedback label="ข้อเสนอแนะ"}
:::
::::
::: textarea {name=message label="ข้อความ" rows=4 maxlength=500 required=true}
:::
:::::
```

| บล็อก | ตัวเลือก |
| --- | --- |
| `form` | `id` ระบุฟอร์มใน event, `title` ตั้งหัวข้อ, `submit` ตั้งข้อความปุ่มส่งหรือใช้ `submit=false` เพื่อซ่อนปุ่มที่สร้างอัตโนมัติ, `reset` ตั้งข้อความปุ่มคืนค่า, `lang` เลือกภาษาข้อความเริ่มต้น (`th` หรือ `en`), `novalidate=true` ข้ามการตรวจเมื่อกดส่ง |
| `input` | `type`, `name`, `label`, `help`, `value`, `required`, `disabled`, `readonly`, `placeholder`, `autocomplete`, `inputmode`, `minlength`, `maxlength`, `pattern`, `min`, `max`, `step`, `size`, `checked`, `multiple`, `accept`, `capture`, `max-file-size` เป็นไบต์, `src`, `width`, `height` |
| `textarea` | `name`, `label`, `help`, `value`, `required`, `disabled`, `readonly`, `placeholder`, `autocomplete`, `inputmode`, `minlength`, `maxlength`, `rows`, `cols`, `wrap` |
| `select` | `name`, `label`, `help`, `required`, `disabled`, `autocomplete`, `multiple`, `size` |
| `option` | `label` หรือข้อความในบล็อก, `value`, `selected`, `disabled` |
| `optgroup` | `label`, `disabled` ใช้ภายใน `select` เพื่อจัดกลุ่ม `option` |
| `fieldset` | `label`, `disabled` ใช้จัดกลุ่มฟิลด์ เช่น radio ที่ใช้ `name` เดียวกัน |

Input รองรับ `text`, `search`, `email`, `password`, `tel`, `url`, `number`, `range`, `date`, `time`, `datetime-local`, `month`, `week`, `color`, `file`, `checkbox`, `radio`, `hidden`, `button`, `submit`, `reset` และ `image` ถ้าเว้น `type` จะได้ `text` รูปแบบตัวเลือกวันและเวลาขึ้นกับเบราว์เซอร์ ใช้ `true` หรือ `false` สำหรับตัวเลือกแบบบูลีน และใช้แอตทริบิวต์ตามชนิด input เช่น `checked=true` กับ checkbox หรือ `multiple=true` กับ file ถ้าใส่ `input` ชนิด `submit` หรือ `image` ฟอร์มจะใช้ปุ่มที่เขียนเอง

ช่องที่กำหนด `required=true` มีเครื่องหมาย `*` เมื่อส่งฟอร์ม MDE UI แสดงข้อผิดพลาดใต้ช่องและโฟกัสช่องแรกที่ต้องแก้ ใช้ `required-error` สำหรับข้อความเมื่อขาดค่า และ `invalid-error` สำหรับเงื่อนไขอื่น เช่น รูปแบบ ความยาว หรือชนิดไฟล์ ตั้งค่าได้บน `input`, `textarea` และ `select`

#### ส่งข้อมูลไปยัง API

```markdown
:::: form {id=api-test lang=th endpoint="https://httpbin.org/post" method=POST encoding=json success-message="ส่งข้อมูลสำเร็จ" success-reset=true success-dialog=true}
::: input {name=sample label="ข้อความจำลอง" required=true}
:::
::::
```

| ตัวเลือกบน `form` | พฤติกรรม |
| --- | --- |
| `endpoint` | URL แบบ HTTP(S) ระบุเต็มหรือใช้พาธสัมพัทธ์กับหน้าเว็บที่แสดงฟอร์ม |
| `method` | `GET`, `HEAD`, `POST` (ค่าเริ่มต้น), `PUT`, `PATCH` หรือ `DELETE` |
| `encoding` | `json` (ค่าเริ่มต้น), `multipart` สำหรับไฟล์, `urlencoded` สำหรับข้อมูลข้อความ ส่วน GET และ HEAD ส่งค่าเป็น query string |
| `headers` | JSON object ที่มีค่าชนิด string เช่น `headers='{"Accept":"application/json"}'` ค่านี้อยู่ในเอกสารและผู้เปิดหน้าสามารถอ่านได้ |
| `timeout`, `cancel` | เวลารอเป็นมิลลิวินาที ค่าเริ่มต้น 30000 และข้อความปุ่มยกเลิกระหว่างส่ง ใช้ `cancel=false` เพื่อซ่อนปุ่ม |
| `invalid-message`, `pending-message` | ข้อความสรุปเมื่อข้อมูลยังไม่ผ่าน หรือขณะรอ API |
| `success-message`, `success-reset`, `success-dialog`, `success-redirect` | แสดงข้อความหลังสำเร็จ (`success-message=false` ซ่อนข้อความในฟอร์ม), คืนค่าเมื่อเป็น `true`, เปิด dialog เมื่อเป็น `true` และเปลี่ยนหน้าไปยัง URL ที่กำหนดหลังปิด dialog |
| `error-message`, `error-dialog` | ข้อความเมื่อส่งไม่สำเร็จและตัวเลือกเปิด dialog ค่าที่กรอกยังอยู่เพื่อให้แก้ไขหรือส่งใหม่ได้ |
| `success-title`, `error-title`, `dialog-ok-label` | หัวเรื่องของ dialog หลังสำเร็จหรือผิดพลาด และข้อความปุ่มปิด |

API ตอบ 2xx เพื่อเข้าสู่ขั้นตอนสำเร็จ หาก API ตอบ HTTP error พร้อม JSON เช่น `{"message":"ตรวจข้อมูล","errors":{"sample":["ชื่อนี้ถูกใช้แล้ว"]}}` MDE UI จะแสดงข้อผิดพลาดตาม `name` ของช่อง ใช้ `error-message` เพื่อกำหนดข้อความสรุปเอง ส่วน JSON ที่มีชื่อซ้ำส่งเป็น array และค่าใน `FormData` เป็น string หรือไฟล์ตามชนิดของช่อง

Playground และ HTML ที่ส่งออกเปิดให้ใช้ API จากฟอร์มได้ สำหรับแอปที่ฝัง MDE ให้ส่ง `{ allowFormRequests: true }` ตอนเรียก `engine.render()` หรือใช้ `<mde-viewer ui allow-form-requests>` กับเอกสารที่อนุญาตให้ส่งข้อมูล ปลายทางข้าม origin ต้องรองรับ CORS และเปิด origin ที่จะใช้งาน หากเปิดไฟล์ HTML โดยตรง ให้ใช้ endpoint แบบ URL เต็มและปลายทางที่รองรับ origin ของไฟล์ คำขอใช้ `credentials: 'omit'` และจะหยุดเมื่อ API ตอบ redirect แอปที่ต้องใช้ session, token หรือขั้นตอนเพิ่มเติมจัดการคำขอเองได้จาก event `mde-form-submit` แบบยกเลิกได้

ดู [ตัวอย่างเต็ม](../examples/forms-and-dialogs.md) และ [วิธีรับค่าจากฟอร์ม](../docs/events.md#forms-และ-dialogs)

### Dialogs

```markdown
:alert[แจ้งเตือน]{message="บันทึกแล้ว" ok-label="ปิด"}

:confirm[ยืนยัน]{message="ต้องการส่งข้อมูลไหม" ok-label="ส่ง" cancel-label="ยกเลิก"}

:prompt[ตั้งชื่อ]{message="ป้อนชื่อที่จะแสดง" input-label="ชื่อ" default-value="โปรเจกต์ใหม่" required=true}
```

ทั้งสาม directive รับ `message`, `title` และ `ok-label` ส่วน confirm และ prompt รับ `cancel-label` เพิ่มเติม และ prompt รับ `input-label`, `default-value`, `placeholder`, `required`, `required-error` และ `lang` ใช้ event `mde-dialog-close` เพื่ออ่านผลจากปุ่มในเอกสาร

```js
import { mdeAlert, mdeConfirm, mdePrompt } from 'mde/ui'

const name = await mdePrompt('ป้อนชื่อที่จะแสดง', {
  title: 'ตั้งชื่อโปรเจกต์',
  inputLabel: 'ชื่อโปรเจกต์',
  defaultValue: 'โปรเจกต์ใหม่',
  required: true,
  okLabel: 'ถัดไป',
  cancelLabel: 'ยกเลิก',
})
if (name !== null && await mdeConfirm(`ใช้ชื่อ “${name}” ไหม`)) {
  await mdeAlert('ยืนยันชื่อแล้ว')
}
```

`mdeAlert` คืน `Promise<void>`, `mdeConfirm` คืน `true` เมื่อยืนยันและ `false` เมื่อยกเลิก, `mdePrompt` คืนข้อความเมื่อยืนยันและ `null` เมื่อยกเลิก ข้อความว่าง `""` เป็นค่าที่ยืนยันได้เมื่อ `required` ปิดอยู่ กด Escape เพื่อปิดหรือยกเลิกได้ ใช้ `mount` เพื่อวางกล่องภายใน element หรือ Shadow Root ที่เชื่อมต่ออยู่และรับธีมของบริเวณนั้น ค่าเริ่มต้นคือ `document.body`

### Media

ปลั๊กอิน `mediaPlugin` อยู่ในชุด `mdeUI` ใช้ `.use(mediaPlugin)` เพื่อเปิดเฉพาะสื่อ หรือ `.use(mdeUI, { media: false })` เพื่อปิดสื่อชุดนี้

| บล็อก | การใช้งาน |
| --- | --- |
| `audio`, `video` | เครื่องเล่นเสียงและวิดีโอพร้อมปุ่มควบคุมของเบราว์เซอร์ ระบุ `src`, `type`, `id`, `title`, `caption`, `lang`, `preload` (`none`, `metadata`, `auto`), `autoplay`, `muted`, `loop` และ `crossorigin` ได้ วิดีโอรองรับ `poster` เพิ่มเติม |
| `source` | วางโดยตรงใน `audio`, `video` หรือ `picture` ใช้ `src` และ `type` เรียงตามลำดับที่ต้องการ สำหรับ `picture` ใช้ `media` เพื่อกำหนดเงื่อนไขของหน้าจอ |
| `track` | คำบรรยาย WebVTT ใน `audio` หรือ `video` ใช้ `src`, `kind` (`captions`, `subtitles`, `descriptions`, `chapters`, `metadata`), `srclang`, `label` และ `default` สำหรับไฟล์ข้ามโดเมน ตั้ง `crossorigin=anonymous` ที่เครื่องเล่นและเปิด CORS ที่เซิร์ฟเวอร์สื่อ |
| `picture` | รูป responsive พร้อมรูปสำรองใน `src` ตั้ง `alt`, `width`, `height`, `loading` (`lazy` หรือ `eager`), `title` และ `caption` ได้ |
| `gallery` | แสดงภาพทีละรูป วางรูป Markdown ทีละรูปแยกย่อหน้าหรือบล็อก `picture` ไว้โดยตรง ใช้ปุ่มหรือคีย์ลูกศรเมื่อโฟกัสที่แกลเลอรี ตั้ง `title`, `lang`, `prev-label`, `next-label` และ `wrap=true` สำหรับวนจากรูปสุดท้ายกลับรูปแรก |
| `embed` | ฝัง URL แบบ HTTP(S) และโหลด iframe แบบ sandbox เมื่อผู้ใช้กดเปิด ใช้ `open=true` เพื่อเปิดกรอบทันทีเมื่อเรนเดอร์ ตั้ง `src`, `title`, `ratio` เช่น `16:9`, `provider` (`iframe`, `youtube`, `vimeo`), `load-label` และ `close-label` ได้ มีลิงก์เปิดต้นฉบับให้ใช้เมื่อปลายทางจำกัดการฝัง |
| `file` | ลิงก์เปิด PDF หรือไฟล์แนบทั่วไป ตั้ง `src`, `title`, `caption` และ `download` เป็น `true` หรือชื่อไฟล์เพื่อแสดงลิงก์ดาวน์โหลด ไฟล์ข้ามโดเมนจะดาวน์โหลดหรือเปิดตามนโยบายของเบราว์เซอร์และเซิร์ฟเวอร์ |

```markdown
:::: video {id=walkthrough src="./walkthrough.mp4" type="video/mp4" title="แนะนำขั้นตอน" poster="./cover.webp"}
::: source {src="./walkthrough.webm" type="video/webm"}
:::
::: track {src="./captions-th.vtt" kind=captions srclang=th label="ไทย" default=true}
:::
::::

::: audio {src="./sample.ogg" title="ตัวอย่างเสียง" preload=none}
วาง transcript แบบ Markdown ไว้ในบล็อกได้
:::

::: embed {src="./media/embed.html" title="ตัวอย่างสื่อแบบฝัง" open=true}
:::

::: file {src="./guide.pdf" title="คู่มือ PDF" download="guide.pdf"}
:::
```

เบราว์เซอร์จะลอง `source` ตามลำดับก่อนใช้ `src` ของเครื่องเล่น สำหรับ `picture` เบราว์เซอร์จะเลือกรูปตามชนิดไฟล์และเงื่อนไขหน้าจอ แล้วใช้ `src` เป็นรูปสำรอง ไฟล์ GIF, PNG, JPEG, WebP, AVIF และ SVG แสดงได้ตามชนิดที่เบราว์เซอร์รองรับ อ่าน [Media events](../docs/events.md#media) หรือเปิด [ตัวอย่าง Media UI](../examples/media-ui.md)

URL สัมพัทธ์ของบล็อกสื่ออิง URL ของหน้าเว็บ หรือ `assetBase` ที่ส่งให้ `engine.render()` เมื่อ Viewer โหลด Markdown จาก `src` จะอิงตำแหน่งไฟล์ Markdown สำหรับ HTML ที่ส่งออกจาก Playground ไฟล์เสียง วิดีโอ รูป และคำบรรยายที่มากับตัวอย่าง Media UI ถูกบรรจุใน HTML ส่วน URL สื่ออื่นและ iframe ใช้ไฟล์จากตำแหน่งต้นฉบับ
