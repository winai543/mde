const edgePattern = /^([A-Za-z_]\w*)(?:\[([^\[\]<>&"]+)\])?\s*-->\s*([A-Za-z_]\w*)(?:\[([^\[\]<>&"]+)\])?$/u

// Convert only a continuous chain with explicit direction and plain labels.
export function mermaidFlow(source) {
  const [header, ...lines] = source.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const direction = /^(?:flowchart|graph)\s+(LR|TD|TB)$/.exec(header)?.[1]
  if (!direction || !lines.length) return null

  const labels = new Map()
  let previous
  for (const line of lines) {
    const edge = edgePattern.exec(line)
    if (!edge) return null
    const [, from, fromLabel, to, toLabel] = edge
    if (from === to || labels.has(to) || (previous && from !== previous)) return null
    const knownLabel = labels.get(from)
    if (knownLabel && fromLabel && knownLabel !== fromLabel) return null
    labels.set(from, fromLabel || knownLabel)
    labels.set(to, toLabel)
    previous = to
  }
  return {
    steps: Array.from(labels, ([id, label]) => label || id),
    vertical: direction !== 'LR',
  }
}
