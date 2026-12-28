import { axis, color, labelText, shortNumber, svgElement } from './chart-svg.js'

export function renderHorizontalBar(
  svg,
  { labels, series, xLabel, yLabel },
  width,
) {
  const left = Math.min(130, Math.round(width * 0.32))
  const right = width - 18
  const top = 10
  const group = Math.max(29, series.length * 9)
  const bottom = top + group * labels.length
  const height = bottom + (xLabel ? 42 : 24)
  const scale = axis(
    series.flatMap(({ values }) => values),
    true,
  )
  const xAt = (value) => left + scale.position(value) * (right - left)
  const zero = xAt(0)
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  const ticks = Math.max(1, Math.min(4, Math.floor((right - left) / 43)))
  for (let i = 0; i <= ticks; i++) {
    const x = left + ((right - left) * i) / ticks
    svgElement(svg, 'line', {
      x1: x,
      x2: x,
      y1: top,
      y2: bottom,
      class: 'grid',
    })
    svgElement(
      svg,
      'text',
      { x, y: bottom + 15, 'text-anchor': 'middle' },
      shortNumber(scale.tick(i / ticks)),
    )
  }
  svgElement(svg, 'line', {
    x1: zero,
    x2: zero,
    y1: top,
    y2: bottom,
    class: 'zero',
  })
  labels.forEach((label, index) => {
    const y = top + (index + 0.5) * group
    labelText(
      svg,
      { x: left - 7, y, 'dominant-baseline': 'middle', 'text-anchor': 'end' },
      label,
      Math.floor((left - 8) / 7),
    )
    const thickness = (group * 0.78) / series.length
    series.forEach(({ name, values }, seriesIndex) => {
      const value = values[index]
      const position = xAt(value)
      const bar = svgElement(svg, 'rect', {
        x: Math.min(zero, position),
        y: y + (seriesIndex - series.length / 2) * thickness,
        width: Math.abs(position - zero),
        height: thickness * 0.88,
        rx: 2,
        fill: color(seriesIndex),
        'data-mde-category': index,
      })
      svgElement(bar, 'title', {}, `${name} · ${label}: ${value}`)
    })
  })
  if (xLabel)
    labelText(
      svg,
      {
        x: (left + right) / 2,
        y: height - 6,
        'text-anchor': 'middle',
        class: 'axis-title',
      },
      xLabel,
      Math.floor((right - left) / 7),
    )
  if (yLabel)
    labelText(
      svg,
      { x: left - 7, y: 8, 'text-anchor': 'end', class: 'axis-title' },
      yLabel,
      Math.floor((left - 8) / 7),
    )
}

export function renderHeatmap(svg, { labels, series }, width) {
  const left = Math.min(108, Math.round(width * 0.26))
  const cellWidth = (width - left - 6) / labels.length
  const cellHeight = 28
  const top = 20
  const bottom = top + series.length * cellHeight
  const height = bottom + 26
  const values = series.flatMap(({ values }) => values)
  const scale = axis(values)
  const min = values.reduce((a, b) => Math.min(a, b), Infinity)
  const max = values.reduce((a, b) => Math.max(a, b), -Infinity)
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  const stride = Math.max(1, Math.ceil(37 / cellWidth))
  labels.forEach((label, i) => {
    if (i % stride !== 0) return
    labelText(
      svg,
      { x: left + (i + 0.5) * cellWidth, y: 13, 'text-anchor': 'middle' },
      label,
      Math.floor((cellWidth * stride) / 7),
    )
  })
  series.forEach(({ name, values }, row) => {
    labelText(
      svg,
      {
        x: left - 7,
        y: top + (row + 0.5) * cellHeight,
        'dominant-baseline': 'middle',
        'text-anchor': 'end',
      },
      name,
      Math.floor((left - 7) / 7),
    )
    values.forEach((value, col) => {
      const opacity = min === max ? 0.6 : 0.14 + 0.86 * scale.position(value)
      const cell = svgElement(svg, 'rect', {
        x: left + col * cellWidth,
        y: top + row * cellHeight,
        width: cellWidth * 0.94,
        height: cellHeight - 2,
        rx: Math.min(3, cellWidth * 0.2),
        fill: color(0),
        'fill-opacity': opacity,
        'data-mde-category': col,
      })
      svgElement(cell, 'title', {}, `${name} · ${labels[col]}: ${value}`)
    })
  })
  const legendWidth = Math.min(95, (width - left) * 0.36)
  const legendStart = left + (width - left - 6 - legendWidth) / 2
  for (let i = 0; i < 7; i++)
    svgElement(svg, 'rect', {
      x: legendStart + (legendWidth * i) / 7,
      y: bottom + 9,
      width: legendWidth / 7,
      height: 8,
      fill: color(0),
      'fill-opacity': 0.14 + (0.86 * i) / 6,
    })
  svgElement(
    svg,
    'text',
    {
      x: legendStart - 5,
      y: bottom + 17,
      'text-anchor': 'end',
    },
    shortNumber(min),
  )
  svgElement(
    svg,
    'text',
    { x: legendStart + legendWidth + 5, y: bottom + 17 },
    shortNumber(max),
  )
}

export function renderGauge(svg, { min, max, value, target }) {
  const scale = axis([min, max])
  const progress = scale.position(value)
  svg.setAttribute('viewBox', '0 0 240 140')
  const arc = {
    d: 'M 28 112 A 92 92 0 0 1 212 112',
    fill: 'none',
    'stroke-width': 14,
    pathLength: 1,
  }
  svgElement(svg, 'path', { ...arc, stroke: 'var(--chart-border)' })
  if (progress > 0)
    svgElement(svg, 'path', {
      ...arc,
      stroke: color(0),
      'stroke-dasharray': `${progress} 1`,
    })
  if (target !== undefined) {
    const angle = Math.PI * (1 - scale.position(target))
    const pin = svgElement(svg, 'line', {
      x1: 120 + 81 * Math.cos(angle),
      y1: 112 - 81 * Math.sin(angle),
      x2: 120 + 103 * Math.cos(angle),
      y2: 112 - 103 * Math.sin(angle),
      stroke: 'var(--mde-heading, currentColor)',
      'stroke-width': 2,
    })
    svgElement(pin, 'title', {}, `Target: ${target}`)
  }
  svgElement(
    svg,
    'text',
    { x: 120, y: 99, class: 'total', 'text-anchor': 'middle' },
    shortNumber(value),
  )
  if (target !== undefined)
    svgElement(
      svg,
      'text',
      { x: 120, y: 117, 'text-anchor': 'middle' },
      `Target ${shortNumber(target)}`,
    )
  svgElement(
    svg,
    'text',
    { x: 27, y: 133, 'text-anchor': 'middle' },
    shortNumber(min),
  )
  svgElement(
    svg,
    'text',
    { x: 213, y: 133, 'text-anchor': 'middle' },
    shortNumber(max),
  )
}

export function renderSparkline(svg, { labels, values }, width) {
  const height = 58
  const scale = axis(values)
  const points = values.map((value, index) => [
    values.length === 1
      ? width / 2
      : 4 + ((width - 8) * index) / (values.length - 1),
    height - 6 - (height - 12) * scale.position(value),
  ])
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  const area = [
    [points[0][0], height - 2],
    ...points,
    [points.at(-1)[0], height - 2],
  ]
  svgElement(svg, 'polygon', {
    points: area.join(' '),
    fill: color(0),
    'fill-opacity': 0.12,
  })
  svgElement(svg, 'polyline', {
    points: points.join(' '),
    fill: 'none',
    stroke: color(0),
    'stroke-width': 2,
    'stroke-linejoin': 'round',
  })
  const dot = svgElement(svg, 'circle', {
    cx: points.at(-1)[0],
    cy: points.at(-1)[1],
    r: 3.5,
    fill: color(0),
    'data-mde-category': labels.length - 1,
  })
  svgElement(dot, 'title', {}, `${labels.at(-1)}: ${values.at(-1)}`)
}
