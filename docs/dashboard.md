# จัด Dashboard ด้วย MDE UI

ใช้ `dashboard` เป็นโครงหน้า วาง `kpi` สำหรับตัวเลขหลัก และวาง `panel` สำหรับกราฟ ตาราง หรือข้อความ กำหนดชุดข้อมูลครั้งเดียวเพื่อให้ตัวกรองอัปเดตทุกองค์ประกอบที่อ้างชุดนั้น

## เทมเพลตพร้อมแก้

| เทมเพลต | ใช้ทำอะไร |
| --- | --- |
| [Sales Dashboard](../examples/sales-dashboard.md) | กรองยอดตามเดือนหรือภูมิภาค กดกราฟเพื่อดูคำสั่งซื้อแยกช่องทาง |
| [Project Dashboard](../examples/project-dashboard.md) | นับงาน ทีม และวันทำงาน พร้อมดูรายการงานตามสถานะ |
| [Survey Dashboard](../examples/survey-dashboard.md) | สรุปคะแนนตามกลุ่มผู้ตอบ แล้วกดกราฟเพื่ออ่านคำตอบ |

เลือก **Sales dashboard**, **Project dashboard** หรือ **Survey dashboard** ใน Playground เพื่อแก้ข้อมูลตัวอย่าง ส่วน **Dashboard** เป็น [ตัวอย่างจัดวางกราฟหลายชนิด](../examples/dashboard.md)

## โครงเริ่มต้นพร้อมคัดลอก

````markdown
# Dashboard ยอดขาย

::::: dashboard {title="สรุปรายเดือน" description="ข้อมูลจากทุกช่องทาง" columns=3}
:::: kpi {label="รายได้สุทธิ" value="฿248,600" change="+12.4%" tone=positive description="เทียบกับเดือนก่อน"}
::::

:::: panel {title="เทียบยอดขายกับเป้าหมาย" span=2}

```chart
{
  "type": "combo",
  "labels": ["ม.ค.", "ก.พ.", "มี.ค."],
  "yLabel": "พันบาท",
  "series": [
    {"name": "ยอดขาย", "type": "bar", "values": [180, 210, 248.6]},
    {"name": "เป้าหมาย", "type": "line", "values": [200, 220, 240]}
  ]
}
```

::::

:::: panel {title="ยอดขายแยกตามช่องทาง" span=full}

| ช่องทาง | รายได้สุทธิ |
| ------ | -------: |
| ออนไลน์ | ฿159,250 |
| หน้าร้าน |  ฿89,350 |

::::
:::::
````

## ตั้งค่าการจัดวาง

| บล็อก        | ตัวเลือก                                                                                                |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| `dashboard` | `title`, `description`, `columns` เป็น 2, 3 หรือ 4 ค่าเริ่มต้นคือ 3                                          |
| `panel`     | `title`, `description`, `span` เป็น 1–4 หรือ `full` ค่าเริ่มต้นคือ 1                                         |
| `kpi`       | ต้องมี `label` และ `value` เพิ่ม `change`, `description` และ `tone=positive`, `negative` หรือ `neutral` ได้ |

บล็อกชั้นนอกใช้เครื่องหมายโคลอนมากกว่าบล็อกชั้นใน จำนวนคอลัมน์ปรับตามความกว้างที่มี และการ์ดเรียงเป็นคอลัมน์เดียวบนจอแคบ `span=full` ขยายการ์ดเต็มแถว

## ใช้ชุดข้อมูลร่วม

ใส่บล็อก `dataset` ภายใน Dashboard แล้วตั้งชื่อ เช่น `sales` รองรับ CSV ที่มีหัวคอลัมน์ หรือ JSON ที่เป็นอาร์เรย์ของอ็อบเจ็กต์แบบแบน ใน JSON ให้เขียนค่าที่จะคำนวณเป็นตัวเลข เช่น `1200` ใน CSV เขียนตัวเลขได้โดยตรง และใช้เครื่องหมายคำพูดครอบข้อความที่มีเครื่องหมายจุลภาค

~~~~markdown
# Dashboard รายได้

::::: dashboard {title="ยอดขาย" columns=2}

```dataset sales csv
order,month,channel,revenue
S-001,2026-06,ออนไลน์,1200
S-002,2026-06,หน้าร้าน,800
S-003,2026-07,ออนไลน์,1750
```

:::: dashboard-filter {dataset=sales field=month label="เดือน"}
::::

:::: kpi {label="ยอดขายรวม" dataset=sales field=revenue aggregate=sum prefix="฿"}
::::

:::: panel {title="ยอดขายตามช่องทาง"}

```chart
{
  "type": "bar",
  "dataset": "sales",
  "category": "channel",
  "field": "revenue",
  "aggregate": "sum",
  "drill": true
}
```

::::

:::: panel {title="คำสั่งซื้อ" span=full}
::: data-table {dataset=sales columns="order,month,channel,revenue"}
:::
::::
:::::
~~~~

| องค์ประกอบ | วิธีผูกข้อมูล |
| --- | --- |
| `kpi` | ใช้ `dataset`, `field`, `aggregate`, `prefix` และ `suffix` สำหรับค่าที่คำนวณจากข้อมูล |
| `dashboard-filter` | ใช้ `dataset`, `field` และ `label` เพื่อสร้างรายการค่าของคอลัมน์นั้น |
| `data-table` | ใช้ `dataset` และระบุ `columns` คั่นด้วยจุลภาคได้ หากละไว้จะแสดงทุกคอลัมน์ ตารางยังค้นหาและเรียงได้ |
| `chart` | ใช้ `dataset` และกำหนดคอลัมน์ตามประเภทกราฟ ดูตารางด้านล่าง |

`aggregate` รองรับ `count` นับแถว, `sum` รวม, `avg` เฉลี่ย, `min` ค่าต่ำสุด, `max` ค่าสูงสุด และ `distinct` นับค่าที่ไม่ซ้ำ ตัวเลขที่ใช้รวมและเฉลี่ยมาจากเซลล์ตัวเลขในคอลัมน์ที่เลือก ค่าเริ่มต้นคือ `sum` เมื่อระบุ `field` และ `count` เมื่อไม่ระบุ

| กราฟที่อ้างชุดข้อมูล | คอลัมน์และตัวเลือก |
| --- | --- |
| Bar, Horizontal bar, Stacked bar, Line, Area, Pie, Donut, Heatmap | `category` เป็นหมวดบนกราฟ และ `field` เป็นค่าที่ใช้คำนวณ เพิ่ม `group` เพื่อแยกชุดข้อมูลหรือแถว Heatmap ได้ Pie และ Donut ใช้หนึ่งค่าต่อหมวด |
| Combo | `category` เป็นหมวด และ `series` แต่ละรายการระบุ `name`, `type`, `field` และ `aggregate` ของตัวเอง |
| Scatter | `x` และ `field` เป็นคอลัมน์ตัวเลขของแกน X และ Y เพิ่ม `group` เพื่อแบ่งสีได้ |
| Histogram | `field` เป็นคอลัมน์ตัวเลขของตัวอย่าง |
| Sparkline | `field` เป็นคอลัมน์ตัวเลขตามลำดับแถว เพิ่ม `category` เมื่อต้องการสรุปตามหมวด |
| Gauge | ใช้ `field` และ `aggregate` คำนวณค่าปัจจุบัน และกำหนด `min`, `max`, `target` ตามหน่วยของข้อมูล |

### ตัวกรองและการกดดูรายละเอียด

ตัวกรองหลายตัวของชุดข้อมูลเดียวกันทำงานร่วมกัน เช่น เลือกเดือนและภูมิภาคพร้อมกัน กราฟแบบหมวดหมู่ที่ตั้ง `"drill": true` ให้กดแท่ง จุด หรือส่วนของวงกลมเพื่อกรองชุดข้อมูลตามหมวดนั้นได้ ใช้ Tab แล้วกด Enter หรือ Space เพื่อเลือกด้วยคีย์บอร์ด

กราฟต้นทางยังแสดงหมวดอื่นไว้ให้สลับได้ ส่วน KPI กราฟอื่น และตารางของชุดเดียวกันแสดงเฉพาะข้อมูลที่เลือก ใช้ **Clear selection** เพื่อล้างหมวดที่เลือก หรือ **Reset filters** เพื่อล้างทั้งหน้า เมื่อเปลี่ยนตัวกรองแบบรายการ การเลือกจากกราฟจะถูกล้าง

ชื่อชุดข้อมูลมีขอบเขตภายใน Dashboard แต่ละอัน ข้อมูลและการโต้ตอบฝังอยู่ในไฟล์ HTML ที่ส่งออก เมื่อเปิดไฟล์จะเริ่มจากมุมมองที่แสดงทุกแถว

## เลือกกราฟตามข้อมูล

| งาน                                   | ประเภทกราฟ                             |
| ------------------------------------- | -------------------------------------- |
| เทียบหมวดหรือแยกส่วนของยอดรวม            | `bar`, `horizontal-bar`, `stacked-bar` |
| ดูแนวโน้มหรือเทียบกับเป้าหมาย               | `line`, `area`, `combo`, `sparkline`   |
| แสดงสัดส่วนหรือความคืบหน้า                 | `pie`, `donut`, `gauge`                |
| วิเคราะห์ความสัมพันธ์ การกระจาย และความเข้ม | `scatter`, `histogram`, `heatmap`      |

ดู [รูปแบบข้อมูลและโค้ดพร้อมคัดลอก](../ui/README.md#chart) ของกราฟทุกแบบ `combo` ใช้แกน Y เดียวกันทั้งแท่งและเส้น จึงเหมาะกับข้อมูลที่ใช้หน่วยเดียวกัน

## ใช้ในเว็บและส่งออก

Playground เปิด MDE UI ไว้ตามค่าเริ่มต้น ใช้ **Export .html** เพื่อนำ Dashboard ไปเปิดออฟไลน์พร้อมกราฟและตาราง ใช้ `<mde-viewer ui>` เมื่อต้องการฝังในเว็บ หรือเปิดเฉพาะปลั๊กอินที่ต้องใช้จาก JavaScript

```js
import { createEngine } from 'mde'
import { chartPlugin, dashboardPlugin } from 'mde/ui'

const engine = createEngine().use(dashboardPlugin).use(chartPlugin)
engine.render(markdown, document.querySelector('#dashboard'))
```
