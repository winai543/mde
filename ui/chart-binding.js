import {
  categoryLabel,
  cell,
  groupRows,
  readCell,
  requireColumn,
  summarize,
} from './dashboard-data.js'

const categorical = [
  'bar',
  'horizontal-bar',
  'stacked-bar',
  'line',
  'area',
  'pie',
  'donut',
  'heatmap',
  'combo',
]

export function bindChart(input, dataset) {
  const { type, category, group, field, x } = input
  const collect = (rows, options = input) =>
    summarize({ ...dataset, rows }, options) ?? 0
  const rows = dataset.rows

  if (!rows.length) return null
  if (type === 'gauge') return { input: { ...input, value: collect(rows) } }
  if (type === 'histogram' || (type === 'sparkline' && !category)) {
    requireColumn(dataset, field)
    const values = rows
      .map((row) => readCell(row, field))
      .filter(Number.isFinite)
    return values.length ? { input: { ...input, values } } : null
  }

  if (group !== undefined) requireColumn(dataset, group)
  if (type === 'scatter') {
    requireColumn(dataset, x)
    requireColumn(dataset, field)
    const groups = group ? groupRows(rows, group) : new Map([[field, rows]])
    const series = Array.from(groups, ([name, entries]) => ({
      name: categoryLabel(name),
      points: entries
        .map((row) => [readCell(row, x), readCell(row, field)])
        .filter((point) => point.every(Number.isFinite)),
    })).filter(({ points }) => points.length)
    return series.length ? { input: { ...input, series } } : null
  }

  if (!categorical.includes(type) && type !== 'sparkline') return { input }
  requireColumn(dataset, category)
  const categories = groupRows(rows, category)
  const keys = [...categories.keys()]
  const labels = keys.map(categoryLabel)
  const radial = type === 'pie' || type === 'donut'
  if (radial || type === 'sparkline') {
    if (group !== undefined)
      throw new Error(`“${type}” uses one value per category. Remove group.`)
    const values = Array.from(categories.values(), (entries) =>
      collect(entries),
    )
    if (radial && values.every((value) => value === 0)) return null
    return { input: { ...input, labels, values }, keys }
  }

  let series
  if (type === 'combo') {
    if (group !== undefined)
      throw new Error(
        'Define each combo series explicitly instead of using group.',
      )
    if (
      !Array.isArray(input.series) ||
      !input.series.length ||
      input.series.some((item) => !item || typeof item.name !== 'string')
    )
      throw new Error(
        'Give each combo series a name, type, field, and aggregation.',
      )
    series = input.series.map((item) => ({
      ...item,
      values: Array.from(categories.values(), (entries) =>
        collect(entries, item),
      ),
    }))
  } else if (group) {
    const groups = groupRows(rows, group)
    const byCategory = Array.from(categories.values(), (entries) =>
      groupRows(entries, group),
    )
    series = Array.from(groups.keys(), (name) => ({
      name: categoryLabel(name),
      values: byCategory.map((entries) => collect(entries.get(name) ?? [])),
    }))
  } else {
    series = [
      {
        name: input.yLabel || field || 'Records',
        values: Array.from(categories.values(), (entries) => collect(entries)),
      },
    ]
  }
  return { input: { ...input, labels, series }, keys }
}
