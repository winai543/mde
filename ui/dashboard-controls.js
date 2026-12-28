import {
  categoryLabel,
  cell,
  groupRows,
  readCell,
  readDataset,
  requireColumn,
  summarize,
} from './dashboard-data.js'
import { component, directive, emitUiEvent } from './component.js'

export const dashboardTag = 'mde-ui-dashboard'

const Dataset = component('<style>:host{display:none!important}</style>')
const Filter = component(`
  <style>
    :host { display: block; min-inline-size: 0; }
    label { display: grid; gap: .2em; font-size: .86em; font-weight: 650; }
    .select-field { position: relative; min-inline-size: 0; }
    .select-field::after {
      content: '';
      position: absolute;
      inset-block-start: 50%;
      inset-inline-end: .7rem;
      inline-size: .75rem;
      block-size: .75rem;
      transform: translateY(-50%);
      background: var(--mde-muted, currentColor);
      clip-path: polygon(10% 23%, 50% 60%, 90% 23%, 100% 34%, 50% 79%, 0 34%);
      pointer-events: none;
    }
    select {
      display: block;
      box-sizing: border-box;
      appearance: none;
      inline-size: 100%;
      min-inline-size: 5rem;
      min-block-size: 2.25rem;
      padding-block: .2rem;
      padding-inline: .65rem 1.85rem;
      font: inherit;
      color: var(--mde-heading, currentColor);
      border-radius: 7px;
      border: 1px solid var(--mde-border, #dedee7);
      background: var(--mde-panel, Canvas);
    }
    select:focus-visible {
      outline: 2px solid var(--mde-accent, #6543d4);
      outline-offset: 2px;
    }
    @media (forced-colors: active) {
      .select-field::after { content: none; }
      select { appearance: auto; padding-inline-end: .65rem; }
    }
    p { margin: 0; font-size: .86em; }
  </style>
  <label><span></span><span class="select-field"><select></select></span></label><p hidden></p>
`)
const DataTable = component('<slot></slot>')

export function registerDashboardControls(context) {
  if (!customElements.get('mde-ui-dataset'))
    customElements.define('mde-ui-dataset', Dataset)
  context.registerFence('dataset', 'mde-ui-dataset')
  directive('dashboard-filter', Filter, {
    dataset: { required: true },
    field: { required: true },
    label: {},
  }).setup(context)
  directive('data-table', DataTable, {
    dataset: { required: true },
    columns: {},
  }).setup(context)
}

const formatNumber = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
})

export function connectDashboard(host, root) {
  // Child custom elements are upgraded after the dashboard is connected.
  queueMicrotask(() => {
    if (host.isConnected) mountDashboard(host, root)
  })
}

function mountDashboard(host, root) {
  const owned = (selector) =>
    Array.from(host.querySelectorAll(selector)).filter(
      (element) => element.closest(dashboardTag) === host,
    )
  const doc = host.ownerDocument
  const datasets = new Map()
  const messages = []
  const errorBox = root.querySelector('.data-errors')
  const controls = root.querySelector('.controls')
  const reset = root.querySelector('.reset')
  const clear = root.querySelector('.clear-drill')
  const drillStatus = root.querySelector('.drill-status')
  const live = root.querySelector('.live')
  const filters = new Map()
  let drill
  for (const source of owned('mde-ui-dataset')) {
    try {
      const dataset = readDataset(source)
      if (datasets.has(dataset.name)) {
        datasets.set(dataset.name, null)
        throw new Error(`Dataset “${dataset.name}” is defined more than once.`)
      }
      datasets.set(dataset.name, dataset)
    } catch (error) {
      messages.push(error.message)
    }
  }

  const getDataset = (name) => {
    const dataset = datasets.get(name)
    if (!dataset)
      throw new Error(
        `Dataset “${name ?? ''}” is unavailable in this dashboard.`,
      )
    return dataset
  }

  const filterControls = []
  const filterElements = owned('mde-ui-dashboard-filter')
  for (const filter of filterElements) {
    if (filter.parentElement === host) filter.slot = 'filters'
    const { dataset: name, field, label = field } = filter.dataset
    const shadow = filter.shadowRoot
    if (!shadow) continue
    shadow.querySelector('label > span').textContent = label ?? ''
    const select = shadow.querySelector('select')
    const error = shadow.querySelector('p')
    try {
      const dataset = getDataset(name)
      requireColumn(dataset, field)
      const values = [...groupRows(dataset.rows, field).keys()]
      addOption(doc, select, '', 'All')
      values.forEach((value, index) =>
        addOption(doc, select, String(index), categoryLabel(value)),
      )
      if (!filters.has(name)) filters.set(name, new Map())
      const selection = filters.get(name)
      filterControls.push({ select, selection, field, values })
      select.onchange = () => {
        if (select.value === '') selection.delete(field)
        else selection.set(field, values[Number(select.value)])
        drill = undefined
        update('filter')
      }
    } catch (failure) {
      shadow.querySelector('label').hidden = true
      error.textContent = failure.message
      error.hidden = false
    }
  }

  errorBox.hidden = messages.length === 0
  for (const message of new Set(messages)) {
    const item = doc.createElement('p')
    item.textContent = message
    errorBox.append(item)
  }
  const kpis = owned('mde-ui-kpi[data-dataset]')
  const tables = owned('mde-ui-data-table')
  const charts = owned('mde-ui-chart').filter((chart) => chart.hasDataset)
  controls.hidden = !filterControls.length && !charts.length

  const changeDrill = (next) => {
    const same =
      drill?.name === next.name &&
      drill.field === next.field &&
      drill.value === next.value
    drill = same ? undefined : next
    update('drill')
  }
  clear.onclick = () => {
    drill = undefined
    update('clear-selection')
    if (reset.hidden)
      (filterControls[0]?.select ?? root.querySelector('section')).focus()
    else reset.focus()
  }
  reset.onclick = () => {
    for (const selection of filters.values()) selection.clear()
    drill = undefined
    update('reset')
    if (reset.hidden)
      (filterControls[0]?.select ?? root.querySelector('section')).focus()
  }
  update()

  function update(action) {
    const filtered = new Map()
    const narrowed = new Map()
    for (const [name, dataset] of datasets) {
      if (!dataset) continue
      const rules = [...(filters.get(name) ?? [])]
      const rows = rules.length
        ? dataset.rows.filter((row) =>
            rules.every(
              ([field, value]) => cell(readCell(row, field)) === value,
            ),
          )
        : dataset.rows
      filtered.set(name, { ...dataset, rows })
      narrowed.set(
        name,
        drill?.name === name
          ? {
              ...dataset,
              rows: rows.filter(
                (row) => cell(readCell(row, drill.field)) === drill.value,
              ),
            }
          : filtered.get(name),
      )
    }
    const lookup = (name, base = false) => {
      getDataset(name)
      return (base ? filtered : narrowed).get(name)
    }

    for (const { select, selection, field, values } of filterControls) {
      const index = selection.has(field)
        ? values.indexOf(selection.get(field))
        : -1
      select.value = index < 0 ? '' : String(index)
    }
    const active = [...filters.values()].reduce(
      (total, selection) => total + selection.size,
      0,
    )
    reset.hidden = !active && !drill
    clear.hidden = !drill
    drillStatus.textContent = drill
      ? `${drill.field}: ${categoryLabel(drill.value)}`
      : ''
    live.textContent = drill
      ? `Selected ${drill.field}: ${categoryLabel(drill.value)}.`
      : active
        ? `${active} dashboard filters applied.`
        : 'Showing all dashboard records.'
    controls.hidden = !filterElements.length && !drill

    for (const kpi of kpis) {
      const {
        dataset,
        field,
        aggregate,
        prefix = '',
        suffix = '',
      } = kpi.dataset
      const output = kpi.shadowRoot?.querySelector('strong')
      if (!output) continue
      output.hidden = false
      try {
        const data = lookup(dataset)
        const value = summarize(data, { field, aggregate })
        output.textContent = Number.isFinite(value)
          ? prefix + formatNumber.format(value) + suffix
          : '—'
        output.removeAttribute('title')
      } catch (error) {
        output.textContent = 'Unavailable'
        output.title = error.message
      }
    }
    for (const table of tables) {
      try {
        renderTable(table, lookup(table.dataset.dataset))
      } catch (error) {
        table.textContent = error.message
      }
    }
    for (const chart of charts)
      chart.updateDataset(
        (name) => lookup(name, drill?.source === chart),
        changeDrill,
        drill,
      )
    if (action)
      emitUiEvent(host, 'mde-dashboard-change', {
        action,
        filters: Array.from(filters, ([dataset, rules]) =>
          Array.from(rules, ([field, value]) => ({ dataset, field, value })),
        ).flat(),
        selection: drill
          ? { dataset: drill.name, field: drill.field, value: drill.value }
          : null,
        datasets: Array.from(narrowed, ([dataset, { rows }]) => ({
          dataset,
          visibleRows: rows.length,
          totalRows: datasets.get(dataset).rows.length,
        })),
      })
  }
}

function addOption(doc, select, value, title) {
  const option = doc.createElement('option')
  option.value = value
  option.textContent = title
  select.append(option)
}

function renderTable(host, dataset) {
  const columns = host.dataset.columns
    ? host.dataset.columns.split(',').map((name) => name.trim())
    : dataset.columns
  for (const column of columns) requireColumn(dataset, column)
  if (!dataset.rows.length || !columns.length) {
    host.textContent = 'No matching records.'
    return
  }
  const doc = host.ownerDocument
  const wrapper = doc.createElement('mde-table')
  const table = doc.createElement('table')
  const header = table.createTHead().insertRow()
  for (const column of columns) {
    const th = doc.createElement('th')
    th.textContent = column
    header.append(th)
  }
  const body = table.createTBody()
  for (const record of dataset.rows) {
    const row = body.insertRow()
    for (const column of columns)
      row.insertCell().textContent = cell(readCell(record, column))
  }
  wrapper.append(table)
  host.replaceChildren(wrapper)
}
