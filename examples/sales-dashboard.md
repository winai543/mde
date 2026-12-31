# Sales Dashboard

::::: dashboard {title="Sales report" description="Filter by month and region, or click a bar to inspect orders for that channel" email-description="Revenue and orders across each month, region, and sales channel." columns=3}

```dataset sales csv
order,month,region,channel,revenue
S-001,2026-06,Bangkok,Online,1200
S-002,2026-06,Bangkok,In-store,800
S-003,2026-06,Chiang Mai,Online,640
S-004,2026-06,Chiang Mai,In-store,950
S-005,2026-07,Bangkok,Online,1750
S-006,2026-07,Bangkok,In-store,1050
S-007,2026-07,Chiang Mai,Online,920
S-008,2026-07,Chiang Mai,In-store,1100
S-009,2026-08,Bangkok,Online,1920
S-010,2026-08,Bangkok,In-store,1320
```

:::: dashboard-filter {dataset=sales field=month label="Month"}
::::
:::: dashboard-filter {dataset=sales field=region label="Region"}
::::

:::: kpi {label="Total sales" dataset=sales field=revenue aggregate=sum prefix="$"}
::::

:::: kpi {label="Order count" dataset=sales aggregate=count}
::::

:::: kpi {label="Average order value" dataset=sales field=revenue aggregate=avg prefix="$"}
::::

:::: panel {title="Sales by channel" description="Click a bar to view orders in that channel" span=2 email-description=""}

```chart
{"type":"bar","dataset":"sales","category":"channel","field":"revenue","aggregate":"sum","drill":true}
```

::::

:::: panel {title="Order share"}

```chart
{"type":"donut","dataset":"sales","category":"channel","aggregate":"count"}
```

::::

:::: panel {title="Monthly revenue by channel" span=full}

```chart
{"type":"stacked-bar","dataset":"sales","category":"month","group":"channel","field":"revenue","aggregate":"sum"}
```

::::

:::: panel {title="Order details" span=full}
::: data-table {dataset=sales columns="order,month,region,channel,revenue"}
:::
::::
:::::
