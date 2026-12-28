# Building Dashboards with MDE UI

Use `dashboard` for the page layout, `kpi` for headline metrics, and `panel` for charts, tables, or notes. Declare a dataset once so filters update every component bound to it.

## Ready-to-edit templates

| Template | Use case |
| --- | --- |
| [Sales Dashboard](../examples/sales-dashboard.md) | Filter revenue by month or region; click charts to inspect orders by channel |
| [Project Dashboard](../examples/project-dashboard.md) | Track tasks, teams, and workdays with a filterable task list |
| [Survey Dashboard](../examples/survey-dashboard.md) | Summarize scores by respondent group and click charts to read responses |

Select **Sales dashboard**, **Project dashboard**, or **Survey dashboard** in the Playground to edit sample data. **Dashboard** showcases [multiple chart types in one layout](../examples/dashboard.md).

## Copy-paste starter

````markdown
# Sales Dashboard

::::: dashboard {title="Monthly summary" description="Data across all channels" columns=3}
:::: kpi {label="Net revenue" value="$248,600" change="+12.4%" tone=positive description="vs. last month"}
::::

:::: panel {title="Sales vs. target" span=2}

```chart
{
  "type": "combo",
  "labels": ["Jan", "Feb", "Mar"],
  "yLabel": "USD (k)",
  "series": [
    {"name": "Sales", "type": "bar", "values": [180, 210, 248.6]},
    {"name": "Target", "type": "line", "values": [200, 220, 240]}
  ]
}
```

::::

:::: panel {title="Revenue by channel" span=full}

| Channel | Net revenue |
| --- | ---: |
| Online | $159,250 |
| In-store | $89,350 |

::::
:::::
````

## Layout options

| Block | Options |
| --- | --- |
| `dashboard` | `title`, `description`, `columns` (`2`, `3`, or `4`; defaults to `3`) |
| `panel` | `title`, `description`, `span` (`1`–`4` or `full`; defaults to `1`) |
| `kpi` | `label` and `value` (required); optional `change`, `description`, and `tone` (`positive`, `negative`, or `neutral`) |

Outer blocks must use more colons than nested blocks. Columns adapt to the available width and stack into a single column on narrow screens. `span=full` spans the entire row.

## Sharing a dataset

Add a named `dataset` block inside a dashboard (for example, `sales`). Supports CSV with a header row or a JSON array of flat objects. In JSON, write numeric values as numbers (e.g. `1200`). In CSV, write numbers directly and quote text containing commas.

~~~~markdown
# Revenue Dashboard

::::: dashboard {title="Sales" columns=2}

```dataset sales csv
order,month,channel,revenue
S-001,2026-06,Online,1200
S-002,2026-06,In-store,800
S-003,2026-07,Online,1750
```

:::: dashboard-filter {dataset=sales field=month label="Month"}
::::

:::: kpi {label="Total sales" dataset=sales field=revenue aggregate=sum prefix="$"}
::::

:::: panel {title="Sales by channel"}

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

:::: panel {title="Orders" span=full}
::: data-table {dataset=sales columns="order,month,channel,revenue"}
:::
::::
:::::
~~~~

| Component | Data binding |
| --- | --- |
| `kpi` | Uses `dataset`, `field`, `aggregate`, `prefix`, and `suffix` to compute values from data |
| `dashboard-filter` | Uses `dataset`, `field`, and `label` to generate a dropdown of distinct column values |
| `data-table` | Uses `dataset` and an optional comma-separated `columns` list (omit to show all columns); supports search and sorting |
| `chart` | Uses `dataset` and chart-specific column bindings (see table below) |

`aggregate` supports `count` (rows), `sum`, `avg`, `min`, `max`, and `distinct` (unique values). Numeric aggregations read numeric cells in the selected column. Defaults to `sum` when `field` is provided and `count` otherwise.

| Dataset-bound chart | Columns and options |
| --- | --- |
| Bar, Horizontal bar, Stacked bar, Line, Area, Pie, Donut, Heatmap | `category` for chart categories and `field` for values; add `group` to split series or Heatmap rows (Pie and Donut take one value per category) |
| Combo | `category` for categories; each item in `series` specifies its own `name`, `type`, `field`, and `aggregate` |
| Scatter | Numeric `x` and `field` columns for X and Y axes; optional `group` for color series |
| Histogram | Numeric `field` column for sample values |
| Sparkline | Numeric `field` column in row order; optional `category` to aggregate by category |
| Gauge | Uses `field` and `aggregate` for the current value, plus `min`, `max`, and `target` in the same unit |

### Filters and drill-down

Multiple filters on the same dataset combine together (for example, selecting both month and region). Categorical charts with `"drill": true` let users click a bar, point, or slice to filter the dataset by that category. Focus with `Tab` and press `Enter` or `Space` to select via keyboard.

The source chart keeps other categories visible so you can switch selections, while KPIs, other charts, and tables bound to the same dataset show only the filtered rows. Click **Clear selection** to clear the chart drill-down, or **Reset filters** to clear everything. Changing a dropdown filter clears any active chart selection.

Dataset names are scoped to each dashboard. Data and interactivity are bundled into exported HTML files, starting with all rows visible on load.

## Choosing a chart type

| Goal | Chart types |
| --- | --- |
| Compare categories or parts of a whole | `bar`, `horizontal-bar`, `stacked-bar` |
| Track trends or compare against a target | `line`, `area`, `combo`, `sparkline` |
| Show proportions or progress | `pie`, `donut`, `gauge` |
| Analyze correlation, distribution, or density | `scatter`, `histogram`, `heatmap` |

See [chart data formats and copy-paste snippets](../ui/README.md#chart) for every chart type. `combo` shares a single Y axis across bars and lines, so use it for series in the same unit.

## Embedding and exporting

The Playground enables MDE UI by default. Use **Export .html** to view dashboards offline with interactive charts and tables. Use `<mde-viewer ui>` to embed in a web page, or register only the plugins you need in JavaScript:

```js
import { createEngine } from 'mde'
import { chartPlugin, dashboardPlugin } from 'mde/ui'

const engine = createEngine().use(dashboardPlugin).use(chartPlugin)
engine.render(markdown, document.querySelector('#dashboard'))
```
