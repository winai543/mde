const cartesianTypes = [
  'bar',
  'line',
  'area',
  'scatter',
  'horizontal-bar',
  'stacked-bar',
  'combo',
  'heatmap',
]
const radialTypes = ['pie', 'donut']
const standaloneTypes = ['gauge', 'histogram', 'sparkline']

export function readChart(source) {
  return normalizeChart(parseChartInput(source))
}

export function parseChartInput(source) {
  let input
  try {
    input = JSON.parse(source)
  } catch {
    throw new Error('Use valid JSON inside the chart block.')
  }

  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Use a JSON object with a chart type and data.')
  return input
}

export function normalizeChart(input) {
  const { type, title, labels, values, series, xLabel, yLabel } = input
  const radial = radialTypes.includes(type)
  const chart = {
    type,
    radial,
    title: isLabel(title) ? title : '',
    xLabel: isLabel(xLabel) ? xLabel : '',
    yLabel: isLabel(yLabel) ? yLabel : '',
    labels,
    values,
    series,
  }
  if (type === 'gauge') return readGauge(input, chart)
  if (type === 'histogram') return readHistogram(input, chart)
  if (type === 'sparkline') {
    if (!isList(values, Number.isFinite))
      throw new Error(
        'Provide a non-empty array of numeric values for the sparkline.',
      )
    if (
      labels !== undefined &&
      (!isList(labels, isLabel) || labels.length !== values.length)
    )
      throw new Error('Provide one label per sparkline value.')
    return {
      ...chart,
      labels: labels ?? values.map((_, index) => String(index + 1)),
      series: [{ name: chart.yLabel || 'Value', values }],
    }
  }
  if (!radial && !cartesianTypes.includes(type))
    throw new Error(
      `Choose a type: ${[...cartesianTypes, ...radialTypes, ...standaloneTypes].join(', ')}.`,
    )

  if (type !== 'scatter' && !isList(labels, isLabel))
    throw new Error('Provide an array of non-empty labels.')

  if (radial) {
    if (
      !isList(values, (value) => Number.isFinite(value) && value >= 0) ||
      values.length !== labels.length ||
      !values.some((value) => value > 0)
    )
      throw new Error(
        'Use one non-negative number per label, with at least one above zero.',
      )
  } else if (
    !isList(series, (entry) => {
      if (!entry || !isLabel(entry.name)) return false
      if (type === 'scatter')
        return isList(
          entry.points,
          (point) => isList(point, Number.isFinite) && point.length === 2,
        )
      return (
        (type !== 'combo' || ['bar', 'line'].includes(entry.type)) &&
        isList(entry.values, Number.isFinite) &&
        entry.values.length === labels.length
      )
    })
  ) {
    throw new Error(
      type === 'scatter'
        ? 'Give each series a name and points as pairs of numbers: [x, y].'
        : type === 'combo'
          ? 'Give each combo series a name, a type of bar or line, and one numeric value per label.'
          : 'Give each series a name and one numeric value per label.',
    )
  }

  return chart
}

function readGauge({ value, min = 0, max = 100, target }, chart) {
  if (
    ![value, min, max].every(Number.isFinite) ||
    max <= min ||
    value < min ||
    value > max ||
    (target !== undefined &&
      (!Number.isFinite(target) || target < min || target > max))
  )
    throw new Error(
      'Provide a numeric gauge value and optional target between min and max.',
    )
  return { ...chart, value, min, max, target }
}

function readHistogram({ values, bins }, chart) {
  if (!isList(values, Number.isFinite))
    throw new Error(
      'Provide a non-empty array of numeric samples for the histogram.',
    )
  if (bins !== undefined && (!Number.isInteger(bins) || bins < 1 || bins > 100))
    throw new Error('Choose a whole number from 1 to 100 for histogram bins.')
  let min = Infinity
  let max = -Infinity
  for (const value of values) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  const count =
    min === max
      ? 1
      : (bins ?? Math.min(16, Math.ceil(Math.sqrt(values.length))))
  const scale = Math.max(Math.abs(min), Math.abs(max)) || 1
  const low = min / scale
  const high = max / scale
  const counts = Array(count).fill(0)
  for (const value of values) {
    const index =
      low === high
        ? 0
        : Math.floor(((value / scale - low) / (high - low)) * count)
    counts[Math.min(count - 1, Math.max(0, index))]++
  }
  const boundary = (index) => {
    const fraction = index / count
    return Number(
      ((low * (1 - fraction) + high * fraction) * scale).toPrecision(6),
    )
  }
  const labels =
    min === max
      ? [String(min)]
      : counts.map((_, index) => `${boundary(index)} – ${boundary(index + 1)}`)
  return {
    ...chart,
    labels,
    series: [{ name: chart.yLabel || 'Frequency', values: counts }],
  }
}

function isList(value, check) {
  return Array.isArray(value) && value.length > 0 && value.every(check)
}

function isLabel(value) {
  return typeof value === 'string' && value.trim().length > 0
}
