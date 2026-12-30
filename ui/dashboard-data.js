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
    validateRows(name, rows)
  }
  return { name, rows, columns: [...new Set(rows.flatMap(Object.keys))] }
}

function validateRows(name, rows) {
  if (!Array.isArray(rows) || rows.some((row) =>
    !row || typeof row !== 'object' || Array.isArray(row) ||
    !Object.values(row).every(scalar),
  )) throw new Error(`Dataset “${name}” must contain an array of flat records.`)
}

export const apiDatasetFence = /^dataset\s+([a-z][a-z0-9_-]*)\s+api$/i

export function parseApiDataset(info, content) {
  const [, name] = apiDatasetFence.exec(info.trim()) ?? []
  if (!name) throw new Error('Use a dataset fence with a name and api format.')
  let config
  try {
    config = JSON.parse(content)
  } catch {
    throw new Error(`Dataset “${name}” has invalid API configuration JSON.`)
  }
  if (!config || typeof config !== 'object' || Array.isArray(config))
    throw new Error(`Dataset “${name}” needs a JSON configuration object.`)
  const { url, format = 'json', path, fallback } = config
  if (typeof url !== 'string' || !url.trim() || !['json', 'csv'].includes(format))
    throw new Error(`Dataset “${name}” needs a URL and a json or csv format.`)
  if (path !== undefined && (format !== 'json' || typeof path !== 'string' ||
    !path.split('.').every((key) => key && !['__proto__', 'constructor', 'prototype'].includes(key))))
    throw new Error(`Dataset “${name}” needs a valid JSON records path.`)
  return {
    name, url, format, path,
    fallback: fallback === undefined ? undefined : apiRows(name, fallback),
  }
}

function apiRows(name, rows) {
  if (!Array.isArray(rows) || rows.length > 10_000)
    throw new Error(`Dataset “${name}” needs an array of at most 10,000 records.`)
  validateRows(name, rows)
  return { name, rows, columns: [...new Set(rows.flatMap(Object.keys))] }
}

export async function fetchApiDataset(source, base, signal, request = globalThis.fetch) {
  const url = URL.parse(source.url, base)
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw new Error('Use an HTTP or HTTPS dataset URL without embedded credentials.')
  const response = await request(url, {
    signal,
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    headers: { Accept: source.format === 'csv' ? 'text/csv' : 'application/json' },
  })
  if (!response.ok) throw new Error(`Request failed (HTTP ${response.status}).`)
  const reader = response.body?.getReader()
  if (!reader) throw new Error('The API returned an empty response.')
  const decoder = new TextDecoder()
  let bytes = 0
  let content = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 5 * 1024 * 1024) {
        await reader.cancel()
        throw new Error('Dataset responses are limited to 5 MiB.')
      }
      content += decoder.decode(value, { stream: true })
    }
    content += decoder.decode()
  } finally {
    reader.releaseLock()
  }
  if (source.format === 'csv') {
    const dataset = parseDataset(`dataset ${source.name} csv`, content)
    if (dataset.rows.length > 10_000) throw new Error('Datasets are limited to 10,000 records.')
    return dataset
  }
  let rows
  try {
    rows = JSON.parse(content)
  } catch {
    throw new Error('The API did not return valid JSON.')
  }
  for (const key of source.path?.split('.') ?? [])
    rows = rows && typeof rows === 'object' && Object.hasOwn(rows, key)
      ? rows[key]
      : undefined
  return apiRows(source.name, rows)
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
