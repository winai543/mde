import { chartController } from './chart.js'
import { registerHtml } from './html.js'
import {
  categoryLabel,
  cell,
  apiDatasetFence,
  fetchApiDataset,
  groupRows,
  parseApiDataset,
  readCell,
  readDataset,
  requireColumn,
  summarize,
} from './dashboard-data.js'
import { component, directive, emitUiEvent } from './component.js'
import { selectFieldStyles } from './select-field.css.js'

export const dashboardTag = 'mde-ui-dashboard'
const dashboardOptions = new WeakMap()

const Dataset = component('<style>:host{display:none!important}</style>')
const Filter = component(`
  <style>
    :host { display: block; min-inline-size: 0; }
    label { display: grid; gap: .2em; font-size: .86em; font-weight: 650; }
    select {
      box-sizing: border-box;
      min-inline-size: 5rem;
      min-block-size: 2.25rem;
      padding-block: .2rem;
      padding-inline-start: .65rem;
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
    ${selectFieldStyles}
    p { margin: 0; font-size: .86em; }
  </style>
  <label><span></span><span class="select-field"><select></select></span></label><p hidden></p>
`)
const DataTable = component('<slot></slot>')

export function registerDashboardControls(context) {
  if (!customElements.get('mde-ui-dataset'))
    customElements.define('mde-ui-dataset', Dataset)
  registerHtml(context, 'dataset')
  context.registerFence('dataset', 'mde-ui-dataset')
  context.afterRender(({ root, allowDatasetRequests, datasetFetch, assetBase, signal }) => {
    for (const dashboard of root.querySelectorAll(dashboardTag + ', .' + dashboardTag))
      dashboardOptions.set(dashboard, { allowDatasetRequests, datasetFetch, assetBase, signal })
  })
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
    Array.from(host.querySelectorAll(selector + ', .' + selector)).filter(
      (element) =>
        element.closest(dashboardTag + ', .' + dashboardTag) === host,
    )
  const doc = host.ownerDocument
  const datasets = new Map()
  const sources = new Map()
  const failures = new Map()
  const loading = new Set()
  const names = new Set()
  const messages = []
  const { allowDatasetRequests, datasetFetch, assetBase, signal } = dashboardOptions.get(host) ?? {}
  const errorBox = root.querySelector('.data-errors')
  const apiControls = root.querySelector('.data-api')
  const apiStatus = apiControls.querySelector('p')
  const refresh = apiControls.querySelector('button')
  const controls = root.querySelector('.controls')
  const reset = root.querySelector('.reset')
  const clear = root.querySelector('.clear-drill')
  const drillStatus = root.querySelector('.drill-status')
  const live = root.querySelector('.live')
  const filters = new Map()
  let drill
  for (const source of owned('mde-ui-dataset')) {
    try {
      const info = source.dataset.info?.trim() ?? ''
      const match = apiDatasetFence.exec(info)
      const name = info.split(/\s+/)[1]
      if (names.has(name)) {
        datasets.delete(name)
        sources.delete(name)
        failures.delete(name)
        throw new Error(`Dataset “${name}” is defined more than once.`)
      }
      names.add(name)
      if (match) {
        const api = parseApiDataset(info, source.textContent)
        sources.set(name, api)
        if (api.fallback) datasets.set(name, api.fallback)
        if (!allowDatasetRequests) failures.set(name, 'API requests are disabled.')
      } else {
        datasets.set(name, readDataset(source))
      }
    } catch (error) {
      messages.push(error.message)
    }
  }

  const getDataset = (name) => {
    const dataset = datasets.get(name)
    if (!dataset && loading.has(name)) throw new Error('Loading records…')
    if (!dataset && failures.has(name)) throw new Error(failures.get(name))
    if (!dataset)
      throw new Error(
        `Dataset “${name ?? ''}” is unavailable in this dashboard.`,
      )
    return dataset
  }

  const filterControls = []
  const filterElements = owned('mde-ui-dashboard-filter')
  function populateFilters() {
    filterControls.length = 0
    for (const filter of filterElements) {
      if (filter.parentElement === host) filter.slot = 'filters'
      const { dataset: name, field, label = field } = filter.dataset
      const shadow = filter.shadowRoot ?? filter
      if (!shadow) continue
      shadow.querySelector('label > span').textContent = label ?? ''
      const select = shadow.querySelector('select')
      const error = shadow.querySelector('p')
      select.replaceChildren()
      select.onchange = null
      shadow.querySelector('label').hidden = false
      error.hidden = true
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
        if (!values.includes(selection.get(field))) selection.delete(field)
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
  }

  errorBox.hidden = messages.length === 0
  for (const message of new Set(messages)) {
    const item = doc.createElement('p')
    item.textContent = message
    errorBox.append(item)
  }
  const kpis = owned('mde-ui-kpi[data-dataset]')
  const tables = owned('mde-ui-data-table')
  const charts = owned('mde-ui-chart')
    .map(chartController)
    .filter((chart) => chart?.hasDataset)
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
  apiControls.hidden = sources.size === 0
  refresh.hidden = !allowDatasetRequests
  refresh.onclick = () => void loadSources()
  if (allowDatasetRequests && sources.size) void loadSources()
  else {
    showStatus()
    populateFilters()
    update()
  }

  function showStatus() {
    const statuses = Array.from(sources, ([name, source]) => {
      const fallback = datasets.get(name) === source.fallback && source.fallback
      const saved = datasets.has(name)
      if (loading.has(name))
        return `${name}: loading${fallback ? ' (showing fallback)' : saved ? ' (showing previous data)' : ''}…`
      if (failures.has(name))
        return `${name}: ${failures.get(name)}${fallback ? ' Showing fallback.' : saved ? ' Showing previous data.' : ''}`
      const rows = datasets.get(name)?.rows.length ?? 0
      return `${name}: ${rows} ${rows === 1 ? 'record' : 'records'} loaded.`
    })
    apiStatus.textContent = statuses.join(' ')
    refresh.setAttribute('aria-disabled', String(loading.size > 0))
  }

  async function loadSources() {
    if (loading.size || signal?.aborted || !host.isConnected) return
    for (const name of sources.keys()) loading.add(name)
    showStatus()
    // Leave working controls in place during refresh.
    if (!filterControls.length) {
      populateFilters()
      update()
    }
    const base = URL.parse(assetBase ?? '', doc.baseURI)?.href ?? doc.baseURI
    await Promise.all(Array.from(sources, async ([name, source]) => {
      const timeout = AbortSignal.timeout(10_000)
      try {
        const data = await fetchApiDataset(
          source, base, signal ? AbortSignal.any([signal, timeout]) : timeout, datasetFetch,
        )
        if (signal?.aborted || !host.isConnected) return
        datasets.set(name, data)
        failures.delete(name)
        if (drill?.name === name && !data.rows.some(
          (row) => cell(readCell(row, drill.field)) === drill.value,
        )) drill = undefined
      } catch (error) {
        if (signal?.aborted || !host.isConnected) return
        failures.set(name, timeout.aborted ? 'The request timed out.' : error.message)
      } finally {
        loading.delete(name)
        if (!signal?.aborted && host.isConnected) {
          showStatus()
          populateFilters()
          update('data')
        }
      }
    }))
  }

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
      const output = (kpi.shadowRoot ?? kpi).querySelector('strong')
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
        output.textContent = loading.has(dataset) ? 'Loading…' : 'Unavailable'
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
  const wrapper = doc.createElement(host.shadowRoot ? 'mde-table' : 'div')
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
