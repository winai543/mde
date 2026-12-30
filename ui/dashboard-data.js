const scalar = (value) =>
  value === null ||
  typeof value === 'string' ||
  typeof value === 'boolean' ||
  Number.isFinite(value)

export const cell = (value) => (value == null ? '' : String(value))
export const categoryLabel = (value) => (value === '' ? '(Blank)' : value)
export const readCell = (row, field) =>
  Object.hasOwn(row, field) ? row[field] : null

export function readDataset(element) {
  return parseDataset(element.dataset.info ?? '', element.textContent)
}

export function parseDataset(info, content) {
  const [, name, format = 'json', ...extra] = info.trim().split(/\s+/)
  if (
    !/^[a-z][a-z0-9_-]*$/i.test(name ?? '') ||
    extra.length ||
    !['json', 'csv'].includes(format)
  )
    throw new Error(
      'Use a dataset fence with a name and optional json or csv format.',
    )
  let rows
  const source = content.replace(/^\uFEFF/, '')
  if (format === 'csv') {
    rows = readCsv(source)
  } else {
    try {
      rows = JSON.parse(source)
    } catch {
      throw new Error(`Dataset “${name}” has invalid JSON.`)
    }
    if (
      !Array.isArray(rows) ||
      rows.some(
        (row) =>
          !row ||
          typeof row !== 'object' ||
          Array.isArray(row) ||
          !Object.values(row).every(scalar),
      )
    )
      throw new Error(
        `Dataset “${name}” must contain an array of flat records.`,
      )
  }
  return { name, rows, columns: [...new Set(rows.flatMap(Object.keys))] }
}

function readCsv(source) {
  const lines = []
  let row = []
  let value = ''
  let quoted = false
  let closedQuote = false
  let wasQuoted = false
  const endCell = () => {
    const text = wasQuoted ? value : value.trim()
    row.push({ text, quoted: wasQuoted })
    value = ''
    wasQuoted = closedQuote = false
  }
  const endRow = () => {
    endCell()
    if (row.length > 1 || row[0].text || row[0].quoted) lines.push(row)
    row = []
  }

  for (let index = 0; index < source.length; index++) {
    const char = source[index]
    if (quoted) {
      if (char !== '"') value += char
      else if (source[index + 1] === '"') {
        value += '"'
        index++
      } else {
        quoted = false
        closedQuote = true
      }
    } else if (char === ',') {
      endCell()
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index++
      endRow()
    } else if (closedQuote) {
      if (char !== ' ' && char !== '\t')
        throw new Error(
          'Invalid CSV: expected a comma or newline after a quoted field.',
        )
    } else if (char === '"') {
      if (value.trim()) throw new Error('Invalid CSV: unexpected quote.')
      value = ''
      quoted = wasQuoted = true
    } else {
      value += char
    }
  }
  if (quoted) throw new Error('Invalid CSV: a quoted field is not closed.')
  endRow()

  const header = lines.shift()?.map(({ text }) => text.trim())
  if (
    !header ||
    header.some((name) => !name) ||
    new Set(header).size !== header.length
  )
    throw new Error('Use unique, non-empty CSV column names.')
  if (lines.some((line) => line.length !== header.length))
    throw new Error(
      'CSV rows must contain the same number of fields as the header.',
    )
  return lines.map((line) =>
    Object.fromEntries(
      header.map((name, index) => {
        const text = line[index].text
        const number = Number(text)
        const numeric =
          /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text) &&
          Number.isFinite(number)
        return [name, numeric ? number : text]
      }),
    ),
  )
}

export const aggregates = ['count', 'sum', 'avg', 'min', 'max', 'distinct']

export function requireColumn(dataset, field) {
  if (
    typeof field !== 'string' ||
    !field ||
    (dataset.columns.length && !dataset.columns.includes(field))
  )
    throw new Error(`Unknown data field “${field ?? ''}” in “${dataset.name}”.`)
}

export function groupRows(rows, field) {
  const groups = new Map()
  for (const row of rows) {
    const key = cell(readCell(row, field))
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  return groups
}

export function summarize(
  dataset,
  { field, aggregate = field ? 'sum' : 'count' },
) {
  if (!aggregates.includes(aggregate))
    throw new Error(`Unknown aggregation “${aggregate}”.`)
  if (aggregate === 'count') return dataset.rows.length
  requireColumn(dataset, field)
  if (aggregate === 'distinct')
    return new Set(
      dataset.rows
        .map((row) => readCell(row, field))
        .filter((value) => cell(value) !== ''),
    ).size
  const values = dataset.rows
    .map((row) => readCell(row, field))
    .filter(Number.isFinite)
  if (!values.length) return aggregate === 'sum' ? 0 : null
  let min = Infinity
  let max = -Infinity
  let sum = 0
  for (const value of values) {
    min = Math.min(min, value)
    max = Math.max(max, value)
    sum += aggregate === 'avg' ? value / values.length : value
  }
  return { sum, avg: sum, min, max }[aggregate]
}
