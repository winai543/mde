# MDE & MDE UI Events

Use `addEventListener()` to react to document interactions such as toggling checklists, switching tabs, filtering dashboards, or advancing slides. Event payloads live on `event.detail`. Combine the examples below with the [Engine API](engine.md) or [Web Component](viewer.md).

## Getting started with events

Place `<article id="post"></article>` on the page and attach listeners to `post`, the element wrapping the document. Listeners stay attached across re-renders.

```js
import { createEngine } from '@winai/mde'
import { mdeUI } from '@winai/mde/ui'

const post = document.querySelector('#post')
const engine = createEngine().use(mdeUI)

post.addEventListener('mde-task-change', ({ detail }) => {
  console.log(detail.line, detail.checked)
})

engine.render('# Prepare docs\n\n- [ ] Review guide', post)
```

All events below are `CustomEvent` instances with `bubbles: true` and `composed: true`, so you can listen on a wrapper element even when controls live inside Shadow DOM. Use `event.currentTarget` to reference the registered element and `event.composedPath()` when you need the inner source across shadow boundaries.

If your app unmounts views or changes routes, attach listeners with an `AbortController` and call `controller.abort()` on cleanup. TypeScript infers `event.detail` when you import `@winai/mde`, `@winai/mde/viewer`, or `@winai/mde/ui`.

## Document loading and rendering

The two events in this section are dispatched by `<mde-viewer>`. Place `<mde-viewer id="viewer" ui></mde-viewer>` on the page and import `@winai/mde/viewer`. If you call `engine.render()` directly, it returns the root and writes diagnostics to `env` synchronously.

### mde-render

Fired after the viewer mounts a rendered document into the DOM. Use `detail.root` to inspect the document and `detail.env.diagnostics` to read directive validation results. Syntax highlighting, math, and Mermaid diagrams may finish loading after this event.

```js
import '@winai/mde/viewer'

const viewer = document.querySelector('#viewer')
viewer.addEventListener('mde-render', ({ detail: { root, env } }) => {
  console.log(root.querySelector('h1')?.textContent)
  console.log(env.diagnostics?.length ?? 0, 'directive issues')
})
viewer.markdown = '# Team handbook'
```

### mde-error

Fired when the viewer fails to fetch or render a document. Use `detail.error` to display an error state or log diagnostic info.

```js
import '@winai/mde/viewer'

const viewer = document.querySelector('#viewer')
viewer.addEventListener('mde-error', ({ detail: { error } }) => {
  console.error('Failed to open document', error)
})
viewer.setAttribute('src', '/docs/missing.md')
```

If you previously set `viewer.markdown`, reset it to `null` so the viewer falls back to loading `src`.

## Document interactions

The examples below reuse `post` from the setup above. Pass Markdown containing the corresponding elements to `engine.render()`, or try the linked sample documents.

### mde-task-change

Fired when a checklist item (e.g. `- [ ] Read the guide`) is toggled. Use `title`, `index`, `line`, and `checked` to sync with an editor or persist state. `line` is 1-based; `index` is 0-based and counts only tasks with the same title.

```js
const taskStates = new Map()
post.addEventListener('mde-task-change', ({ detail }) => {
  const { title, index, line, checked } = detail
  taskStates.set(JSON.stringify([title, index]), checked)
  console.log('Updated line', line, checked)
})
```

### mde-tab-change

Fired by a `tabs` block when another tab is selected via mouse or keyboard. Use `label` to identify the tab group, and `index`, `previousIndex` (both 0-based), and `title` to track the selection. Try it in [Product guide](../examples/product-guide.md).

```js
post.addEventListener('mde-tab-change', ({ detail }) => {
  const { label, previousIndex, index, title } = detail
  console.log(`${label}: ${previousIndex + 1} → ${index + 1} · ${title}`)
})
```

### mde-table-filter

Fired when typing in the search filter of a Markdown table or `data-table`. Use `query`, `visibleRows`, and `totalRows` to show summaries in your app UI.

```js
post.addEventListener('mde-table-filter', ({ detail }) => {
  const { visibleRows, totalRows } = detail
  console.log(`Showing ${visibleRows} of ${totalRows} rows`)
})
```

### mde-table-sort

Fired when a column header is clicked to sort a table. `column` is 0-based, `label` is the header text, and `direction` is `ascending` or `descending`.

```js
post.addEventListener('mde-table-sort', ({ detail: { column, label, direction } }) => {
  console.log(`Sorted column ${column + 1} (${label}) ${direction}`)
})
```

### mde-disclosure-toggle

Fired when a Markdown `<details>` element or an MDE UI `::: disclosure` block is opened or collapsed. Use `open` and `title` to sync side panels or track which sections are expanded. Try it in [MDE UI demo](../examples/mde-ui.md).

```js
post.addEventListener('mde-disclosure-toggle', ({ detail: { open, title } }) => {
  if (open) console.log('Opened details', title)
})
```

### mde-spoiler-toggle

Fired when a user reveals or hides `:spoiler[Hint]{label="Reveal"}`. Use `revealed` and `label` to track hint usage in exercises.

```js
post.addEventListener('mde-spoiler-toggle', ({ detail: { revealed, label } }) => {
  if (revealed) console.log('User revealed hint', label)
})
```

### mde-copy

Fired when a copy action completes. `kind` is `code-block`, `inline-code`, or `permalink`, and `ok` indicates whether writing to the Clipboard succeeded. Useful for showing app toast notifications.

```js
post.addEventListener('mde-copy', ({ detail: { kind, ok } }) => {
  console.log(ok ? 'Copied' : 'Copy failed', kind)
})
```

### mde-image-zoom

Fired when a zoomable Markdown image lightbox opens or closes. Includes `open`, `src`, and `alt`.

```js
post.addEventListener('mde-image-zoom', ({ detail: { open, alt } }) => {
  console.log(open ? 'Opened full image' : 'Closed full image', alt)
})
```

### mde-diagram-zoom

Fired when the `+` or `-` buttons change a Mermaid diagram's zoom level. `scale` is `1` at 100%.

```js
post.addEventListener('mde-diagram-zoom', ({ detail: { scale } }) => {
  console.log(`Zoom ${Math.round(scale * 100)}%`)
})
```

### mde-demo-action

Fired by a `demo` block when `allowDemos: true` is enabled. `action` is `run`, `restart`, `stop`, `view`, or `resize`. Every event includes `title`; `view` and `resize` also include `view` or `width`, respectively. The `run` event indicates the sandbox iframe has been created.

```js
post.addEventListener('mde-demo-action', ({ detail }) => {
  if (detail.action === 'view') console.log(detail.title, detail.view)
  else if (detail.action === 'resize') console.log(detail.title, detail.width)
  else console.log(detail.title, detail.action)
})
```

## Dashboards and Presentations

Events in this section require MDE UI. Try them with [Sales Dashboard](../examples/sales-dashboard.md) and [Presentation demo](../examples/presentation.md).

### mde-dashboard-change

Fired after a dashboard recalculates its KPIs, tables, and charts. `action` is `filter`, `drill`, `clear-selection`, `reset`, or `data` when an API request finishes. `filters` holds the active filter values, `selection` is the drilled chart category or `null`, and `datasets` reports visible and total row counts for each available dataset.

```js
post.addEventListener('mde-dashboard-change', ({ detail }) => {
  console.log(detail.action, detail.filters, detail.selection)
  for (const { dataset, visibleRows, totalRows } of detail.datasets) {
    console.log(`${dataset}: ${visibleRows}/${totalRows} rows`)
  }
})
```

### mde-chart-select

Fired by a chart with `"drill": true` when a category is selected or deselected, after the dashboard updates. Use `dataset`, `field`, `value`, and `selected` to sync external detail panels with chart selections.

```js
post.addEventListener('mde-chart-select', ({ detail }) => {
  const { dataset, field, value, selected } = detail
  console.log(selected ? 'Selected category' : 'Cleared category', dataset, field, value)
})
```

### mde-slide-change

Fired when the active slide changes. Includes `index`, `previousIndex`, `total`, `title`, and `source` (`button`, `keyboard`, `overview`, `presenter`, or `hash`).

```js
post.addEventListener('mde-slide-change', ({ detail }) => {
  console.log(`${detail.index + 1}/${detail.total} · ${detail.title}`, detail.source)
})
```

### mde-presentation-mode

Fired when `presenting`, `overview`, `notesVisible`, or `controlsHidden` changes. Use it to adapt your app toolbar during presentations.

```js
post.addEventListener('mde-presentation-mode', ({ detail }) => {
  document.body.classList.toggle('presenting-slides', detail.presenting)
  console.log('Notes visible:', detail.notesVisible)
})
```

### mde-presentation-action

Fired when the Presenter view window is opened/focused or a print request starts. `action` is `presenter-open` or `print-request`, and `index` is the current slide index.

```js
post.addEventListener('mde-presentation-action', ({ detail: { action, index } }) => {
  console.log(action, `slide ${index + 1}`)
})
```

## Native browser events

Use standard `click` events for Markdown link clicks and `keydown` for app-level shortcuts. Scrolling, dragging, and hover are regular DOM events. MDE events expose component state and actions so your app never needs to reach inside Shadow DOM.

## Forms and Dialogs

Enable MDE UI and try these events with [Forms & Dialogs](../examples/forms-and-dialogs.md).

| Event | `event.detail` |
| --- | --- |
| `mde-form-invalid` | `{ formId, errors }` when client-side validation fails; each error has `name` and `message` |
| `mde-form-submit` | `{ formId, data, submitter }` after validation passes and before calling the API; call `event.preventDefault()` to handle submission yourself (`data` is `FormData`, `submitter` is `{ name, value }` or `null`) |
| `mde-form-success` | `{ formId, response }` when an API responds 2xx or a form without an endpoint submits locally (`response` is `Response` or `null`); call `event.preventDefault()` to handle success yourself |
| `mde-form-error` | `{ formId, reason, message, response, errors }` on failure (`reason` is `disabled`, `configuration`, `http`, `network`, `timeout`, or `canceled`); call `event.preventDefault()` if your app handles status messages or dialogs itself |
| `mde-form-reset` | `{ formId }` fired after resetting fields to their initial values |
| `mde-form-button` | `{ formId, name, value }` when an `input` of type `button` is clicked |
| `mde-dialog-close` | `{ kind, result }` from dialog directives: alert returns `undefined`, confirm returns a boolean, and prompt returns the string or `null` if canceled |

```js
post.addEventListener('mde-form-submit', ({ detail }) => {
  if (detail.formId !== 'contact') return
  const email = detail.data.get('email')
  const attachments = detail.data.getAll('attachment')
  // Pass email and attachments to your app's submission handler
})

post.addEventListener('mde-dialog-close', ({ detail }) => {
  if (detail.kind === 'prompt' && detail.result !== null)
    document.querySelector('#project-name').textContent = detail.result
})
```

Use `getAll()` for repeated field names (such as checkbox groups or multi-selects) and read uploaded files as `File` objects from `data`. MDE UI displays inline field errors before firing events unless `novalidate=true` is set. When using `endpoint`, you can read the response body in `mde-form-success` via `detail.response.json()` depending on the API's content type.

## Media

Enable MDE UI and try these events with [Media UI](../examples/media-ui.md).

| Event | `detail` payload |
| --- | --- |
| `mde-media-action` | `{ id, kind, action, src }`. `audio` and `video` emit `ready`, `play`, `pause`, `ended`, or `error` along with `currentTime` in seconds. `picture` emits `ready` or `error`. `embed` emits `load` when the frame opens (including with `open=true`) and `unload` when closed. |
| `mde-gallery-change` | `{ id, index, previousIndex, total, label }` when the active gallery image changes (both indices are 0-based). |

```js
post.addEventListener('mde-media-action', ({ detail }) => {
  if (detail.kind === 'video' && detail.action === 'ended')
    console.log('Video ended', detail.id, detail.currentTime)
})

post.addEventListener('mde-gallery-change', ({ detail }) => {
  console.log(detail.index + 1, detail.total, detail.label)
})
```
