export function headingId(label, usedIds, prefix = '') {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-')
    .replace(/^-|-$/g, '')
  const base = prefix + (slug || 'section')
  let id = base
  let suffix = 2
  while (usedIds.has(id)) id = base + '-' + suffix++
  usedIds.add(id)
  return id
}
