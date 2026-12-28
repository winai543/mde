# Dashboard ติดตามโครงการ

::::: dashboard {title="สถานะงานของทีม" description="เลือกทีมและรอบงานเพื่อดูภาระงานในช่วงที่สนใจ" columns=3}

```dataset tasks json
[
  {"task":"ออกแบบหน้าแรก","team":"Design","sprint":"รอบ 1","status":"เสร็จแล้ว","days":3},
  {"task":"ทบทวนฟอร์มค้นหา","team":"Design","sprint":"รอบ 2","status":"กำลังทำ","days":2},
  {"task":"เพิ่มหน้า Dashboard","team":"Engineering","sprint":"รอบ 1","status":"เสร็จแล้ว","days":5},
  {"task":"เพิ่มตัวกรอง","team":"Engineering","sprint":"รอบ 2","status":"กำลังทำ","days":4},
  {"task":"ตรวจบนมือถือ","team":"QA","sprint":"รอบ 1","status":"เสร็จแล้ว","days":2},
  {"task":"ทดสอบไฟล์ออฟไลน์","team":"QA","sprint":"รอบ 2","status":"รอเริ่ม","days":3}
]
```

:::: dashboard-filter {dataset=tasks field=team label="ทีม"}
::::
:::: dashboard-filter {dataset=tasks field=sprint label="รอบงาน"}
::::

:::: kpi {label="จำนวนงาน" dataset=tasks aggregate=count}
::::
:::: kpi {label="จำนวนทีม" dataset=tasks field=team aggregate=distinct}
::::
:::: kpi {label="วันทำงานที่ประเมิน" dataset=tasks field=days aggregate=sum suffix=" วัน"}
::::

:::: panel {title="งานตามสถานะ" description="เลือกสถานะบนกราฟเพื่อดูงานในตาราง" span=2}

```chart
{"type":"horizontal-bar","dataset":"tasks","category":"status","aggregate":"count","drill":true}
```

::::

:::: panel {title="ภาระงานของแต่ละทีม"}

```chart
{"type":"donut","dataset":"tasks","category":"team","field":"days","aggregate":"sum"}
```

::::

:::: panel {title="รายการงาน" span=full}
::: data-table {dataset=tasks columns="task,team,sprint,status,days"}
:::
::::
:::::
