export function highlightRule(tag) {
  return (state, silent) => {
    if (!state.src.startsWith('==', state.pos)) return false
    const contentStart = state.pos + 2
    const closingMarker = state.src.indexOf('==', contentStart)
    if (closingMarker <= contentStart || closingMarker + 2 > state.posMax)
      return false

    const content = state.src.slice(contentStart, closingMarker)
    if (content.includes('\n')) return false
    if (!silent) state.push(tag, '', 0).content = content
    state.pos = closingMarker + 2
    return true
  }
}
