import MarkdownIt from 'markdown-it'
import footnotes from 'markdown-it-footnote'
import texmath from 'markdown-it-texmath'

export function createMarkdownParser(fenceTags) {
  const markdown = new MarkdownIt({ html: false, linkify: true })
    .use(footnotes)
    .use(texmath, { engine: {} })
  const { escapeHtml } = markdown.utils
  const rendererRules = markdown.renderer.rules

  // The math plugin parses delimiters. The component loads KaTeX on demand.
  for (const ruleName of Object.keys(rendererRules)) {
    if (!ruleName.startsWith('math_')) continue
    const display = ruleName.includes('block') || ruleName.endsWith('double')
    rendererRules[ruleName] = (tokens, tokenIndex) =>
      `<mde-math${display ? ' display' : ''}>${escapeHtml(tokens[tokenIndex].content)}</mde-math>`
  }

  rendererRules.list_item_open = renderListItem
  rendererRules.fence = rendererRules.code_block = (tokens, tokenIndex) =>
    renderCodeBlock(tokens[tokenIndex], fenceTags, escapeHtml)

  markdown.block.ruler.before('paragraph', 'disclosure', parseDisclosure, {
    alt: ['paragraph'],
  })
  return markdown
}

function renderListItem(tokens, tokenIndex, options, _env, renderer) {
  const token = tokens[tokenIndex]
  if (token.map) token.attrSet('data-line', String(token.map[0] + 1))
  return renderer.renderToken(tokens, tokenIndex, options)
}

function renderCodeBlock({ content, info, type, map }, fenceTags, escapeHtml) {
  const fenceInfo = info.trim()
  const language = fenceInfo.split(/[\s{]/)[0].toLowerCase()
  const tagName = type === 'fence' ? fenceTags.get(language) : undefined
  const escapedSource = escapeHtml(content)
  if (tagName)
    return `<${tagName} data-mde-fence-line="${(map?.[0] ?? 0) + 1}" data-info="${escapeHtml(fenceInfo)}">${escapedSource}</${tagName}>`

  const markedLines = fenceInfo.match(/\{([\d, -]+)\}/)?.[1] ?? ''
  return `<mde-code-block lang="${escapeHtml(language)}" lines="${markedLines}"><pre><code>${escapedSource}</code></pre></mde-code-block>`
}

// Only the supported details syntax is rendered while raw HTML remains disabled.
function parseDisclosure(state, startLine, endLine, silent) {
  const readLine = (lineIndex) =>
    state.src
      .slice(
        state.bMarks[lineIndex] + state.tShift[lineIndex],
        state.eMarks[lineIndex],
      )
      .trim()
  const opening = readLine(startLine).match(/^<details( open)?>\s*(.*)$/)
  if (!opening || state.level >= state.md.options.maxNesting) return false
  const [, openAttribute = '', inlineSummary] = opening
  const contentStart = startLine + (inlineSummary ? 1 : 2)
  if (contentStart >= endLine) return false
  const summary = (inlineSummary || readLine(startLine + 1)).match(
    /^<summary>(.+)<\/summary>$/,
  )
  if (!summary) return false

  let closingLine = contentStart
  while (closingLine < endLine && readLine(closingLine) !== '</details>')
    closingLine++
  if (closingLine >= endLine) return false
  if (silent) return true

  const summaryText = state.md.utils.escapeHtml(summary[1])
  state.push('html_block', '', 0).content =
    `<mde-details><details${openAttribute}><summary>${summaryText}</summary>`
  state.level++
  try {
    state.md.block.tokenize(state, contentStart, closingLine)
  } finally {
    state.level--
  }
  state.push('html_block', '', 0).content = '</details></mde-details>'
  state.line = closingLine + 1
  return true
}
