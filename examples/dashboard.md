# Sales Dashboard

::::: dashboard {title="Weekly overview" description="June 8–14, 2026 · Sales across all channels" columns=4}
:::: kpi {label="Net revenue" value="$248,600" change="+12.4%" tone=positive description="vs. last week"}

```chart
{
  "type": "sparkline",
  "labels": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  "values": [27, 31, 29, 37, 34, 43, 47.6]
}
```

::::

:::: kpi {label="Orders" value="1,284" change="+8.2%" tone=positive description="Online and in-store"}
::::

:::: kpi {label="Return rate" value="2.1%" change="+0.4 pts" tone=negative description="vs. last week"}
::::

:::: kpi {label="Average order value" value="$194" change="+3.9%" tone=positive description="Per order"}
::::

:::: panel {title="Revenue vs. target" description="Daily actuals and target in thousands" span=3}

```chart
{
  "type": "combo",
  "labels": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  "yLabel": "USD (k)",
  "series": [
    {"name": "Actual", "type": "bar", "values": [27, 31, 29, 37, 34, 43, 47.6]},
    {"name": "Target", "type": "line", "values": [29, 30, 31, 34, 35, 40, 42]}
  ]
}
```

::::

:::: panel {title="Monthly target" description="Cumulative revenue toward goal"}

```chart
{
  "type": "gauge",
  "value": 72,
  "min": 0,
  "max": 100,
  "target": 80
}
```

::::

:::: panel {title="Orders by channel" span=2}

```chart
{
  "type": "stacked-bar",
  "labels": ["Week 1", "Week 2", "Week 3", "Week 4"],
  "series": [
    {"name": "Online", "values": [640, 690, 720, 780]},
    {"name": "In-store", "values": [415, 428, 466, 504]}
  ]
}
```

::::

:::: panel {title="Top product categories" span=2}

```chart
{
  "type": "horizontal-bar",
  "labels": ["Home goods", "Stationery", "Travel gear", "Gifts"],
  "series": [{"name": "Orders", "values": [425, 346, 288, 225]}]
}
```

::::

:::: panel {title="Peak order hours" description="Darker cells indicate more orders" span=2}

```chart
{
  "type": "heatmap",
  "labels": ["09:00", "12:00", "15:00", "18:00", "21:00"],
  "series": [
    {"name": "Weekdays", "values": [12, 32, 28, 46, 39]},
    {"name": "Saturday", "values": [19, 45, 54, 67, 48]},
    {"name": "Sunday", "values": [17, 38, 50, 73, 52]}
  ]
}
```

::::

:::: panel {title="Order value distribution" description="Sample order totals in USD" span=2}

```chart
{
  "type": "histogram",
  "bins": 5,
  "values": [60, 79, 95, 105, 119, 130, 145, 159, 165, 172, 178, 194, 205, 210, 235, 269, 284, 310, 379, 420]
}
```

::::

:::: panel {title="Channel summary" span=full}

| Channel | Orders | Net revenue | Share |
| --- | ---: | ---: | ---: |
| Online | 780 | $159,250 | 64.1% |
| In-store | 504 | $89,350 | 35.9% |

::::
:::::
