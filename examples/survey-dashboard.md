# Dashboard ผลสำรวจ

::::: dashboard {title="ความพึงพอใจต่อคู่มือ" description="ข้อมูลตัวอย่างจากแบบสำรวจ · คะแนนเต็ม 5" columns=3}

```dataset responses csv
id,segment,channel,score,comment
R-01,ผู้ใช้ใหม่,เว็บ,5,"ค้นหาตัวอย่างได้ง่าย"
R-02,ผู้ใช้ใหม่,เว็บ,4,"อยากได้ตัวอย่างเพิ่ม, โดยเฉพาะกราฟ"
R-03,ผู้ใช้ใหม่,มือถือ,3,"เปิดตารางแล้วต้องเลื่อน"
R-04,ผู้ใช้ประจำ,เว็บ,5,"คัดลอกโค้ดได้สะดวก"
R-05,ผู้ใช้ประจำ,มือถือ,4,"อ่านโหมดมืดสบายตา"
R-06,ผู้ใช้ประจำ,มือถือ,5,"เปิดไฟล์ส่งออกได้ทันที"
```

:::: dashboard-filter {dataset=responses field=segment label="กลุ่มผู้ตอบ"}
::::
:::: dashboard-filter {dataset=responses field=channel label="อุปกรณ์"}
::::

:::: kpi {label="จำนวนผู้ตอบ" dataset=responses aggregate=count}
::::
:::: kpi {label="คะแนนเฉลี่ย" dataset=responses field=score aggregate=avg suffix=" / 5"}
::::
:::: kpi {label="คะแนนสูงสุด" dataset=responses field=score aggregate=max suffix=" / 5"}
::::

:::: panel {title="จำนวนผู้ตอบตามคะแนน" description="กดคะแนนบนกราฟเพื่ออ่านคำตอบของกลุ่มนั้น" span=2}

```chart
{"type":"bar","dataset":"responses","category":"score","aggregate":"count","drill":true}
```

::::

:::: panel {title="คะแนนเทียบเป้าหมาย"}

```chart
{"type":"gauge","dataset":"responses","field":"score","aggregate":"avg","min":0,"max":5,"target":4.5}
```

::::

:::: panel {title="คำตอบแต่ละรายการ" span=full}
::: data-table {dataset=responses columns="id,segment,channel,score,comment"}
:::
::::
:::::
