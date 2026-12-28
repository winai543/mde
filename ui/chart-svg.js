const svgNS = 'http://www.w3.org/2000/svg'
const axisNumber = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumSignificantDigits: 3,
})

export const shortNumber = (value) => axisNumber.format(value)
export const color = (index) => `var(--chart-${(index % 8) + 1})`

export function svgElement(parent, name, attributes, text) {
  const element = parent.ownerDocument.createElementNS(svgNS, name)
  for (const [attribute, value] of Object.entries(attributes))
    element.setAttribute(attribute, value)
  if (text !== undefined) element.textContent = text
  parent.append(element)
  return element
}

export function axis(values, includeZero = false) {
  let min = includeZero ? 0 : Infinity
  let max = includeZero ? 0 : -Infinity
  for (const value of values) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  // Normalize before subtracting so finite values with opposite signs stay finite.
  const magnitude = Math.max(Math.abs(min), Math.abs(max)) || 1
  let low = min / magnitude
  let high = max / magnitude
  if (low === high) {
    if (high > 0) low -= 0.5
    else high += 0.5
  }
  return {
    position: (value) => (value / magnitude - low) / (high - low),
    tick: (fraction) => (low * (1 - fraction) + high * fraction) * magnitude,
  }
}

const segments =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null

export function labelText(svg, attributes, label, limit) {
  const parts = segments
    ? Array.from(segments.segment(label), ({ segment }) => segment)
    : Array.from(label)
  const text =
    parts.length > limit ? parts.slice(0, limit).join('') + '…' : label
  const element = svgElement(svg, 'text', attributes, text)
  if (text !== label) svgElement(element, 'title', {}, label)
  return element
}
