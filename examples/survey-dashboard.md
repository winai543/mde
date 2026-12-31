# Survey Dashboard

::::: dashboard {title="Documentation satisfaction" description="Sample survey responses · Score out of 5" columns=3}

```dataset responses csv
id,segment,channel,score,comment
R-01,New user,Web,5,"Easy to find examples"
R-02,New user,Web,4,"Would like more examples, especially charts"
R-03,New user,Mobile,3,"Tables require horizontal scrolling"
R-04,Regular user,Web,5,"Convenient code copying"
R-05,Regular user,Mobile,4,"Dark mode is comfortable to read"
R-06,Regular user,Mobile,5,"Exported file opens right away"
```

:::: dashboard-filter {dataset=responses field=segment label="Respondent group"}
::::
:::: dashboard-filter {dataset=responses field=channel label="Device"}
::::

:::: kpi {label="Responses" dataset=responses aggregate=count}
::::
:::: kpi {label="Average score" dataset=responses field=score aggregate=avg suffix=" / 5"}
::::
:::: kpi {label="Highest score" dataset=responses field=score aggregate=max suffix=" / 5"}
::::

:::: panel {title="Responses by score" description="Click a score bar to read comments from that group" span=2 email-description=""}

```chart
{"type":"bar","dataset":"responses","category":"score","aggregate":"count","drill":true}
```

::::

:::: panel {title="Score vs. target"}

```chart
{"type":"gauge","dataset":"responses","field":"score","aggregate":"avg","min":0,"max":5,"target":4.5}
```

::::

:::: panel {title="Individual responses" span=full}
::: data-table {dataset=responses columns="id,segment,channel,score,comment"}
:::
::::
:::::
