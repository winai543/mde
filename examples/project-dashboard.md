# Project Tracking Dashboard

::::: dashboard {title="Team task status" description="Filter by team and sprint to inspect workload" email-description="Task status and estimated workdays across teams and sprints." columns=3}

```dataset tasks json
[
  {"task":"Design homepage","team":"Design","sprint":"Sprint 1","status":"Done","days":3},
  {"task":"Review search form","team":"Design","sprint":"Sprint 2","status":"In progress","days":2},
  {"task":"Add Dashboard view","team":"Engineering","sprint":"Sprint 1","status":"Done","days":5},
  {"task":"Add filter controls","team":"Engineering","sprint":"Sprint 2","status":"In progress","days":4},
  {"task":"Verify mobile layout","team":"QA","sprint":"Sprint 1","status":"Done","days":2},
  {"task":"Test offline HTML export","team":"QA","sprint":"Sprint 2","status":"To do","days":3}
]
```

:::: dashboard-filter {dataset=tasks field=team label="Team"}
::::
:::: dashboard-filter {dataset=tasks field=sprint label="Sprint"}
::::

:::: kpi {label="Total tasks" dataset=tasks aggregate=count}
::::
:::: kpi {label="Teams" dataset=tasks field=team aggregate=distinct}
::::
:::: kpi {label="Estimated workdays" dataset=tasks field=days aggregate=sum suffix=" days"}
::::

:::: panel {title="Tasks by status" description="Click a status bar to filter the table below" span=2 email-description=""}

```chart
{"type":"horizontal-bar","dataset":"tasks","category":"status","aggregate":"count","drill":true}
```

::::

:::: panel {title="Workload by team"}

```chart
{"type":"donut","dataset":"tasks","category":"team","field":"days","aggregate":"sum"}
```

::::

:::: panel {title="Task list" span=full}
::: data-table {dataset=tasks columns="task,team,sprint,status,days"}
:::
::::
:::::
