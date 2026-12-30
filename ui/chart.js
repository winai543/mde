import { registerHtml, scopeStyles } from './html.js'
import { normalizeChart, parseChartInput } from './chart-data.js'
import { bindChart } from './chart-binding.js'
import { categoryLabel } from './dashboard-data.js'
import { emitUiEvent } from './component.js'

import { axis, color, labelText, shortNumber, svgElement } from './chart-svg.js'
import {
  renderGauge,
  renderHeatmap,
  renderHorizontalBar,
  renderSparkline,
} from './dashboard-charts.js'

const tag = 'mde-ui-chart'
const responsiveRenderers = {
  'horizontal-bar': renderHorizontalBar,
  heatmap: renderHeatmap,
  sparkline: renderSparkline,
}

const template = `
  <style>
    :host {
      display: block;
      min-inline-size: 0;
      margin-block: 1.15em;
      --chart-1: var(--mde-accent, #6543d4);
      --chart-2: light-dark(#087f75, #55d8c6);
      --chart-3: light-dark(#bc5417, #ffad6d);
      --chart-4: light-dark(#2463b9, #80b9ff);
      --chart-5: light-dark(#ad3b6b, #fc8fbd);
      --chart-6: light-dark(#57751a, #b3d773);
      --chart-7: light-dark(#8754af, #d3a6ef);
      --chart-8: light-dark(#866304, #e8cb6c);
      --chart-muted: var(--mde-muted, currentColor);
      --chart-border: var(--mde-border, #dedee7);
    }
    figure {
      container-type: inline-size;
      margin: 0;
      padding: var(--mde-chart-padding, clamp(.65rem, 3%, 1.15rem));
      border: 1px solid var(--mde-chart-frame, var(--chart-border));
      border-radius: 12px;
      background: var(--mde-panel, Canvas);
    }
    figcaption {
      color: var(--mde-heading, currentColor);
      font-weight: 700;
    }
    .plot { min-inline-size: 0; }
    svg { display: block; inline-size: 100%; block-size: auto; }
    svg text { fill: var(--chart-muted); font-size: 11px; }
    svg .axis-title { font-weight: 650; }
    svg .total { fill: var(--mde-heading, currentColor); font-size: 23px; font-weight: 700; }
    svg [role="button"] { cursor: pointer; }
    svg [role="button"]:focus-visible { outline: 2px solid var(--mde-heading, currentColor); }
    svg[data-selection] [aria-pressed="false"] { opacity: .4; }
    svg [role="button"]:hover { filter: brightness(1.2); }
    svg .grid { stroke: var(--chart-border); }
    svg .zero { stroke: var(--chart-muted); stroke-opacity: .65; }
    [data-radial] .plot {
      inline-size: min(100%, 17rem);
      margin-inline: auto;
    }
    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: .35rem .85rem;
      list-style: none;
      margin: .45rem 0 0;
      padding: 0;
      font-size: .86em;
    }
    .legend[hidden] { display: none; }
    .legend li { display: flex; align-items: baseline; gap: .35rem; min-inline-size: 0; }
    .legend span:last-child { overflow-wrap: anywhere; }
    .swatch {
      flex: none;
      inline-size: .7em;
      block-size: .7em;
      border-radius: .18em;
      background: var(--swatch);
      forced-color-adjust: none;
    }
    details {
      margin-block-start: .7rem;
      border-block-start: 1px solid var(--chart-border);
      padding-block-start: .5rem;
    }
    summary { cursor: pointer; color: var(--chart-muted); font-size: .86em; }
    @media print { details { display: var(--mde-chart-print-details, revert); } }
    .table-wrap { overflow: auto; margin-block-start: .5rem; }
    table { width: 100%; border-collapse: collapse; font-size: .87em; }
    :is(th, td) {
      padding: .35rem .55rem;
      border-block-end: 1px solid var(--chart-border);
      text-align: start;
    }
    td { font-variant-numeric: tabular-nums; }
    .error { margin: 0; color: var(--chart-muted); }
    .source { margin-block-start: .5rem; white-space: pre-wrap; overflow-wrap: anywhere; }
  </style>
  <figure>
    <figcaption></figcaption>
    <div class="plot"></div>
    <ul class="legend" aria-label="Chart legend"></ul>
    <details>
      <summary>Chart data</summary>
      <div class="table-wrap"><table></table></div>
    </details>
  </figure>
`

const charts = new WeakMap()
export function chartController(host) {
  return charts.get(host)
}

class MdeChart extends HTMLElement {
  #controller

  connectedCallback() {
    this.#controller ??= new Chart(this, this.attachShadow({ mode: 'open' }))
    this.#controller.connect()
  }
  disconnectedCallback() {
    this.#controller.disconnect()
  }
  get hasDataset() {
    return this.#controller?.hasDataset
  }
  updateDataset(...args) {
    this.#controller.updateDataset(...args)
  }
}

class Chart {
  constructor(host, root) {
    this.host = host
    this.root = root
    charts.set(host, this)
  }

  #observer
  #input
  #source

  get hasDataset() {
    return !!this.#input && Object.hasOwn(this.#input, 'dataset')
  }

  connect() {
    if (this.#source === undefined) {
      this.#source = this.host.textContent
      try {
        this.#input = parseChartInput(this.#source)
        if (!this.hasDataset) this.#render(normalizeChart(this.#input))
        else if (!this.host.closest('mde-ui-dashboard, .mde-ui-dashboard'))
          this.#error('Place a chart that uses a dataset inside its dashboard.')
      } catch (error) {
        this.#error(error.message)
      }
    }
    if (this.#observer) this.#observer.observe(this.root.querySelector('.plot'))
  }

  disconnect() {
    this.#observer?.disconnect()
  }

  updateDataset(lookup, changeDrill, selected) {
    const { dataset: name, category: field, drill } = this.#input
    try {
      const result = bindChart(this.#input, lookup(name))
      if (!result) {
        this.#reset()
        const root = this.root
        const title = root.querySelector('figcaption')
        title.textContent =
          typeof this.#input.title === 'string' ? this.#input.title : ''
        title.hidden = !title.textContent
        const message = this.host.ownerDocument.createElement('p')
        message.className = 'error'
        message.textContent = 'No matching data to chart.'
        root.querySelector('.plot').replaceWith(message)
        root.querySelector('.legend').remove()
        root.querySelector('details').remove()
        return
      }
      const selection =
        selected?.name === name && selected.field === field
          ? selected.value
          : undefined
      const onSelect =
        drill === true && result.keys
          ? (index) => {
              const value = result.keys[index]
              changeDrill({ source: this, name, field, value })
              emitUiEvent(this.host, 'mde-chart-select', {
                dataset: name,
                field,
                value,
                selected: selection !== value,
              })
            }
          : undefined
      this.#render(normalizeChart(result.input), {
        onSelect,
        selection,
        keys: result.keys,
      })
    } catch (error) {
      this.#error(error.message)
    }
  }

  #reset() {
    this.#observer?.disconnect()
    this.#observer = undefined
    if (this.root.host) this.root.innerHTML = template
    else {
      const templateNode = this.host.ownerDocument.createElement('div')
      templateNode.innerHTML = template
      scopeStyles(templateNode, 'chart')
      this.root.replaceChildren(...templateNode.childNodes)
    }
  }

  #error(error) {
    this.#reset()
    const root = this.root
    const message = this.host.ownerDocument.createElement('p')
    message.className = 'error'
    message.textContent = error
    const details = root.querySelector('details')
    details.querySelector('summary').textContent = 'Chart source'
    const code = this.host.ownerDocument.createElement('pre')
    code.className = 'source'
    code.textContent = this.#source
    details.querySelector('.table-wrap').replaceWith(code)
    root.querySelector('figure').replaceChildren(message, details)
  }

  #activeMark() {
    const active = this.root.getRootNode().activeElement
    return this.root.contains(active) ? active : null
  }

  #render(chart, { onSelect, selection, keys } = {}) {
    const previous = this.#activeMark()
    const focusedCategory = previous?.getAttribute('data-mde-category')
    const details = this.root.querySelector('details')
    const open = details?.open ?? false
    this.#reset()

    const root = this.root
    const figure = root.querySelector('figure')
    const { title, type, radial, labels, series } = chart
    const caption = root.querySelector('figcaption')
    caption.textContent = title
    caption.hidden = !title
    figure.toggleAttribute('data-radial', radial || type === 'gauge')
    const legend = root.querySelector('.legend')
    legend.hidden = ['heatmap', 'histogram', 'sparkline', 'gauge'].includes(
      type,
    )
    if (!legend.hidden)
      renderLegend(legend, radial ? labels : series.map(({ name }) => name))
    renderData(root.querySelector('table'), chart)
    root.querySelector('details').open = open

    const plot = root.querySelector('.plot')
    const svg = svgElement(plot, 'svg', {
      role: onSelect ? 'group' : 'img',
      'aria-label': title ? `${title} (${type} chart)` : `${type} chart`,
    })
    const addDrill = (restore) => {
      if (!onSelect) return
      const marks = svg.querySelectorAll('[data-mde-category]')
      svg.toggleAttribute('data-selection', keys.includes(selection))
      for (const mark of marks) {
        const index = Number(mark.getAttribute('data-mde-category'))
        mark.setAttribute('role', 'button')
        mark.setAttribute('tabindex', '0')
        mark.setAttribute(
          'aria-label',
          `Filter by ${categoryLabel(keys[index])} · ${mark.querySelector('title').textContent}`,
        )
        mark.setAttribute('aria-pressed', String(keys[index] === selection))
        mark.onclick = () => onSelect(index)
        mark.onkeydown = (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          if (!event.repeat) onSelect(index)
        }
      }
      if (restore !== null && restore !== undefined) {
        Array.from(marks)
          .find((mark) => mark.getAttribute('data-mde-category') === restore)
          ?.focus({ preventScroll: true })
      }
    }
    if (radial || type === 'gauge') {
      if (radial) renderRadial(svg, chart)
      else renderGauge(svg, chart)
      addDrill(focusedCategory)
    } else {
      const render = responsiveRenderers[type] ?? renderCartesian
      let lastWidth
      const draw = (width, restore) => {
        const actualWidth = Math.max(140, Math.round(width || 540))
        if (actualWidth === lastWidth) return
        lastWidth = actualWidth
        svg.replaceChildren()
        render(svg, chart, actualWidth)
        addDrill(restore)
      }
      draw(plot.clientWidth, focusedCategory)
      this.#observer = new ResizeObserver(([entry]) =>
        draw(
          entry.contentRect.width,
          this.#activeMark()?.getAttribute('data-mde-category'),
        ),
      )
      if (this.host.isConnected) this.#observer.observe(plot)
    }
  }
}

function renderLegend(legend, labels) {
  const doc = legend.ownerDocument
  labels.forEach((label, index) => {
    const item = doc.createElement('li')
    const swatch = doc.createElement('span')
    swatch.className = 'swatch'
    swatch.style.setProperty('--swatch', color(index))
    swatch.setAttribute('aria-hidden', 'true')
    const name = doc.createElement('span')
    name.textContent = label
    item.append(swatch, name)
    legend.append(item)
  })
}

function renderData(
  table,
  {
    radial,
    type,
    labels,
    values,
    series,
    xLabel,
    yLabel,
    min,
    max,
    value,
    target,
  },
) {
  const scatter = type === 'scatter'
  const gauge = type === 'gauge'
  const headers = radial
    ? ['Category', 'Value']
    : gauge
      ? ['Metric', 'Value']
      : scatter
        ? ['Series', xLabel || 'X', yLabel || 'Y']
        : [
            xLabel || (type === 'histogram' ? 'Range' : 'Category'),
            ...series.map(({ name }) => name),
          ]
  const header = table.createTHead().insertRow()
  for (const text of headers) {
    const cell = table.ownerDocument.createElement('th')
    cell.scope = 'col'
    cell.textContent = text
    header.append(cell)
  }
  const body = table.createTBody()
  if (gauge) {
    addRow(body, ['Value', value])
    addRow(body, ['Minimum', min])
    addRow(body, ['Maximum', max])
    if (target !== undefined) addRow(body, ['Target', target])
  } else if (scatter) {
    for (const { name, points } of series)
      for (const point of points) addRow(body, [name, ...point])
  } else {
    labels.forEach((label, index) =>
      addRow(body, [
        label,
        ...(radial
          ? [values[index]]
          : series.map(({ values }) => values[index])),
      ]),
    )
  }
}

function addRow(body, values) {
  const row = body.insertRow()
  for (const value of values) row.insertCell().textContent = value
}

function renderRadial(svg, { type, labels, values }) {
  const center = 128
  const hole = type === 'donut' ? 62 : 0
  const outer = 115
  svg.setAttribute('viewBox', '0 0 256 256')
  const max = values.reduce((largest, value) => Math.max(largest, value), 0)
  const weights = values.map((value) => value / max)
  const totalWeight = weights.reduce((sum, value) => sum + value, 0)
  let start = 0
  weights.forEach((weight, index) => {
    if (weight === 0) return
    const size = weight / totalWeight
    const slice = svgElement(svg, 'circle', {
      cx: center,
      cy: center,
      r: (hole + outer) / 2,
      fill: 'none',
      stroke: color(index),
      'stroke-width': outer - hole,
      'data-mde-category': index,
      pathLength: 1,
      'stroke-dasharray': `${size} 1`,
      'stroke-dashoffset': -start,
      transform: `rotate(-90 ${center} ${center})`,
    })
    svgElement(slice, 'title', {}, `${labels[index]}: ${values[index]}`)
    start += size
  })
  const total = totalWeight * max
  if (hole && Number.isFinite(total))
    svgElement(
      svg,
      'text',
      {
        x: center,
        y: center,
        'dominant-baseline': 'middle',
        'text-anchor': 'middle',
        class: 'total',
      },
      shortNumber(total),
    )
}

function buildStacks(series, length) {
  let scale = 0
  for (const { values } of series)
    for (const value of values) scale = Math.max(scale, Math.abs(value))
  scale ||= 1
  const positive = Array(length).fill(0)
  const negative = Array(length).fill(0)
  const layers = series.map(({ values }) =>
    values.map((value, index) => {
      const totals = value >= 0 ? positive : negative
      const from = totals[index]
      totals[index] += value / scale
      return [from, totals[index]]
    }),
  )
  return { layers, scale, totals: [...negative, ...positive] }
}

function renderCartesian(svg, { type, labels, series, xLabel, yLabel }, width) {
  const scatter = type === 'scatter'
  const stacks =
    type === 'stacked-bar' ? buildStacks(series, labels.length) : null
  const yAxis = axis(
    stacks?.totals ??
      series.flatMap(({ values, points }) =>
        scatter ? points.map(([, y]) => y) : values,
      ),
    !scatter,
  )
  const xAxis =
    scatter &&
    axis(
      series.flatMap(({ points }) => points.map(([x]) => x)),
      false,
    )
  const height = 250
  const left = yLabel ? 62 : 47
  const right = width - (scatter ? 21 : 12)
  const top = 14
  const bottom = height - (xLabel ? 44 : 27)
  const band = scatter ? 0 : (right - left) / labels.length
  const xAt = (value) => left + xAxis.position(value) * (right - left)
  const yAt = (value) => bottom - yAxis.position(value) * (bottom - top)
  const zero = yAt(0)
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)

  for (let i = 0; i <= 4; i++) {
    const fraction = i / 4
    const y = bottom - fraction * (bottom - top)
    svgElement(svg, 'line', {
      x1: left,
      x2: right,
      y1: y,
      y2: y,
      class: 'grid',
    })
    svgElement(
      svg,
      'text',
      { x: left - 7, y: y + 4, 'text-anchor': 'end' },
      shortNumber(yAxis.tick(fraction) * (stacks?.scale ?? 1)),
    )
  }
  if (!scatter)
    svgElement(svg, 'line', {
      x1: left,
      x2: right,
      y1: zero,
      y2: zero,
      class: 'zero',
    })

  const labelCount = Math.max(1, Math.floor((right - left) / 65))
  const stride = scatter ? 1 : Math.ceil(labels.length / labelCount)
  const xTicks = scatter
    ? Array.from({ length: labelCount + 1 }, (_, i) =>
        shortNumber(xAxis.tick(i / labelCount)),
      )
    : labels
  xTicks.forEach((label, i) => {
    if (i % stride !== 0) return
    const x = scatter
      ? left + ((right - left) * i) / labelCount
      : left + band * (i + 0.5)
    labelText(
      svg,
      { x, y: bottom + 16, 'text-anchor': 'middle' },
      label,
      scatter ? 18 : Math.max(1, Math.min(21, Math.floor((band * stride) / 7))),
    )
  })

  if (xLabel)
    svgElement(
      svg,
      'text',
      {
        x: (left + right) / 2,
        y: height - 7,
        'text-anchor': 'middle',
        class: 'axis-title',
      },
      xLabel,
    )
  if (yLabel)
    svgElement(
      svg,
      'text',
      {
        x: -(top + bottom) / 2,
        y: 12,
        transform: 'rotate(-90)',
        'text-anchor': 'middle',
        class: 'axis-title',
      },
      yLabel,
    )

  const xCenter = (index) => left + band * (index + 0.5)
  if (scatter) {
    series.forEach(({ name, points }, index) => {
      for (const [x, y] of points)
        drawPoint(svg, xAt(x), yAt(y), color(index), `${name}: (${x}, ${y})`)
    })
    return
  }

  const layers = series.map((entry, index) => ({
    ...entry,
    paint: color(index),
    kind: type === 'combo' ? entry.type : type,
  }))
  const bars = layers.filter(({ kind }) =>
    ['bar', 'stacked-bar', 'histogram'].includes(kind),
  )
  bars.forEach(({ name, values, kind, paint }, index) => {
    const stacked = kind === 'stacked-bar'
    const interval = kind === 'histogram'
    const size = interval
      ? band
      : Math.min(34, (band * 0.8) / (stacked ? 1 : bars.length))
    values.forEach((value, i) => {
      const [baseline, top] = stacked ? stacks.layers[index][i] : [0, value]
      const y = yAt(top)
      const base = yAt(baseline)
      const offset = stacked || interval ? -0.5 : index - bars.length / 2
      const bar = svgElement(svg, 'rect', {
        x: xCenter(i) + offset * size,
        y: Math.min(base, y),
        width: interval ? size * 0.97 : stacked ? size : size * 0.88,
        height: Math.abs(base - y),
        rx: stacked || interval ? 0 : 2,
        fill: paint,
        'data-mde-category': i,
      })
      svgElement(bar, 'title', {}, `${name} · ${labels[i]}: ${value}`)
    })
  })

  for (const { name, values, kind, paint } of layers.filter(
    ({ kind }) => kind === 'line' || kind === 'area',
  )) {
    const points = values.map((value, i) => [xCenter(i), yAt(value)])
    if (kind === 'area') {
      const area = [[points[0][0], zero], ...points, [points.at(-1)[0], zero]]
      svgElement(svg, 'polygon', {
        points: area.join(' '),
        fill: paint,
        'fill-opacity': 0.17,
      })
    }
    svgElement(svg, 'polyline', {
      points: points.join(' '),
      fill: 'none',
      stroke: paint,
      'stroke-width': 2,
      'stroke-linejoin': 'round',
    })
    points.forEach(([x, y], i) =>
      drawPoint(svg, x, y, paint, `${name} · ${labels[i]}: ${values[i]}`, i),
    )
  }
}

function drawPoint(svg, x, y, paint, label, category) {
  const point = svgElement(svg, 'circle', {
    cx: x,
    cy: y,
    r: 3.5,
    fill: paint,
    stroke: 'var(--mde-panel, Canvas)',
    'stroke-width': 1,
  })
  if (category !== undefined) point.setAttribute('data-mde-category', category)
  svgElement(point, 'title', {}, label)
}

export const chartPlugin = {
  name: tag,
  setup(context) {
    const { registerFence } = context
    registerHtml(context, 'chart', (host, root) => {
      const chart = new Chart(host, root)
      chart.connect()
      return () => chart.disconnect()
    })
    if (!customElements.get(tag)) customElements.define(tag, MdeChart)
    registerFence('chart', tag)
  },
}
