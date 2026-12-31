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
| `dashboard` | `title`, `description`, `email-description`, `columns` (`2`, `3`, or `4`; defaults to `3`) |
| `panel` | `title`, `description`, `email-description`, `span` (`1`–`4` or `full`; defaults to `1`) |
| `kpi` | `label` and `value` (required); optional `change`, `description`, and `tone` (`positive`, `negative`, or `neutral`) |

Outer blocks must use more colons than nested blocks. Columns adapt to the available width and stack into a single column on narrow screens. `span=full` spans the entire row.

Set `email-description` to override the description in MJML. Use `email-description=""` to omit instructions that apply only to the web dashboard.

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

## Loading a dataset from an API

Use `dataset <name> api` inside the dashboard. The same dataset name works with filters, KPIs, charts, and tables.

~~~~markdown
::::: dashboard {title="Dispatch queue" columns=2}

```dataset shipments api
{
  "url": "/api/dashboard/shipments",
  "path": "data.records",
  "fallback": [
    { "hub": "Bangkok", "status": "Awaiting pickup" }
  ]
}
```

:::: dashboard-filter {dataset=shipments field=hub label="Hub"}
::::

:::: kpi {label="Shipments" dataset=shipments aggregate=count}
::::

:::: panel {title="Dispatch details" span=full}
::: data-table {dataset=shipments columns="hub,status"}
:::
::::
:::::
~~~~

For this example, return `{"data":{"records":[{"hub":"Bangkok","status":"Ready"}]}}`. For a top-level JSON array, omit `path`. Set `"format": "csv"` for CSV with a header row and omit `path`. Records use flat fields with strings, numbers, booleans, or nulls. The optional `fallback` always uses a JSON array of records, including when the API returns CSV. Use a real snapshot or omit the fallback in production.

MDE loads the endpoint when the dashboard opens and provides a **Refresh data** button. Existing data stays visible if a refresh fails. A filter selection survives a refresh when its value is still available. Bound components show a loading or error state when they have no records to display yet. API responses are limited to 5 MiB and 10,000 records, with a 10-second timeout per request. Return a bounded reporting snapshot from the API. Dashboard filters and aggregates run over the records in that response.

Enable requests for trusted documents with `engine.render(source, target, { allowDatasetRequests: true })` or `<mde-viewer ui allow-dataset-requests src="/reports/dispatch.md"></mde-viewer>`. Relative endpoints resolve against the document asset base or the host page URL. Requests use GET, omit credentials, and reject redirects. Cross-origin APIs must allow the page’s origin through CORS.

For an authenticated endpoint, use the Engine API and pass a fetch-compatible `datasetFetch` option. Validate the requested origin and path before adding auth, and forward the request options, including its abort signal. Keep credentials in the host app.

The Playground loads API data in the web renderers with MDE UI enabled. Exported HTML fetches when opened with JavaScript. Use an absolute endpoint URL when sharing an export and configure CORS for the browser origin that opens it. Live rows are excluded from the HTML snapshot. MJML renders the declared fallback records as a static snapshot and reports their use in diagnostics.

## Choosing a chart type

| Goal | Chart types |
| --- | --- |
| Compare categories or parts of a whole | `bar`, `horizontal-bar`, `stacked-bar` |
| Track trends or compare against a target | `line`, `area`, `combo`, `sparkline` |
| Show proportions or progress | `pie`, `donut`, `gauge` |
| Analyze correlation, distribution, or density | `scatter`, `histogram`, `heatmap` |

See [chart data formats and copy-paste snippets](../ui/README.md#chart) for every chart type. `combo` shares a single Y axis across bars and lines, so use it for series in the same unit.

## Embedding and exporting

The Playground enables MDE UI by default. Use **Export .html** to share dashboards with interactive charts and tables. Inline datasets work offline. API datasets need a reachable endpoint for fresh data. Use `<mde-viewer ui>` to embed a dashboard in a web page, or register only the plugins you need in JavaScript:

```js
import { createEngine } from '@winai/mde'
import { chartPlugin, dashboardPlugin } from '@winai/mde/ui'

const engine = createEngine().use(dashboardPlugin).use(chartPlugin)
engine.render(markdown, document.querySelector('#dashboard'))
```
