# Dashboard ยอดขาย

::::: dashboard {title="รายงานยอดขาย" description="เลือกเดือนและภูมิภาค หรือกดแท่งกราฟเพื่อดูรายการของช่องทางนั้น" columns=3}

```dataset sales csv
order,month,region,channel,revenue
S-001,2026-06,กรุงเทพฯ,ออนไลน์,1200
S-002,2026-06,กรุงเทพฯ,หน้าร้าน,800
S-003,2026-06,เชียงใหม่,ออนไลน์,640
S-004,2026-06,เชียงใหม่,หน้าร้าน,950
S-005,2026-07,กรุงเทพฯ,ออนไลน์,1750
S-006,2026-07,กรุงเทพฯ,หน้าร้าน,1050
S-007,2026-07,เชียงใหม่,ออนไลน์,920
S-008,2026-07,เชียงใหม่,หน้าร้าน,1100
S-009,2026-08,กรุงเทพฯ,ออนไลน์,1920
S-010,2026-08,กรุงเทพฯ,หน้าร้าน,1320
```

:::: dashboard-filter {dataset=sales field=month label="เดือน"}
::::
:::: dashboard-filter {dataset=sales field=region label="ภูมิภาค"}
::::

:::: kpi {label="ยอดขายรวม" dataset=sales field=revenue aggregate=sum prefix="฿"}
::::

:::: kpi {label="จำนวนคำสั่งซื้อ" dataset=sales aggregate=count}
::::

:::: kpi {label="ยอดเฉลี่ยต่อรายการ" dataset=sales field=revenue aggregate=avg prefix="฿"}
::::

:::: panel {title="ยอดขายตามช่องทาง" description="กดแท่งเพื่อดูคำสั่งซื้อในช่องทางนั้น" span=2}

```chart
{"type":"bar","dataset":"sales","category":"channel","field":"revenue","aggregate":"sum","drill":true}
```

::::

:::: panel {title="สัดส่วนคำสั่งซื้อ"}

```chart
{"type":"donut","dataset":"sales","category":"channel","aggregate":"count"}
```

::::

:::: panel {title="รายได้รายเดือนตามช่องทาง" span=full}

```chart
{"type":"stacked-bar","dataset":"sales","category":"month","group":"channel","field":"revenue","aggregate":"sum"}
```

::::

:::: panel {title="รายละเอียดคำสั่งซื้อ" span=full}
::: data-table {dataset=sales columns="order,month,region,channel,revenue"}
:::
::::
:::::
