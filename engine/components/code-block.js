import { Copy, WrapText } from 'lucide'
import { defineComponent, createButton, copyWithFeedback } from './shared.js'

defineComponent(
  'code-block',
  async function initializeCodeBlock(host, shadowRoot) {
    const code = host.querySelector('code')
    if (!code) return
    const source = code.textContent
    const language = host.lang || 'text'
    const toolbar = document.createElement('header')
    const languageLabel = document.createElement('span')
    languageLabel.textContent = language
    const wrapButton = createButton('Wrap text', WrapText, () =>
      wrapButton.setAttribute('aria-pressed', host.toggleAttribute('wrap')),
    )
    toolbar.append(
      languageLabel,
      wrapButton,
      createButton(
        'Copy',
        Copy,
        (event) =>
          copyWithFeedback(event.currentTarget, source, host, 'code-block'),
        true,
      ),
    )
    shadowRoot.prepend(toolbar)

    const markedRanges = (host.getAttribute('lines') || '')
      .split(',')
      .map((range) => range.split('-').map(Number))
    const highlightedCode = await highlightCode(
      source.replace(/\n$/, ''),
      language,
    )
    renderLines(code, highlightedCode, markedRanges)
  },
  `header{display:flex;align-items:center;padding:7px 14px;color:#d9d9e6;font:12px system-ui;border-bottom:1px solid #ffffff18;gap:9px;background:#ffffff08}
span{margin-right:auto;font-family:monospace;font-size:13px}button:hover,button[aria-pressed=true]{color:white}`,
)

async function highlightCode(source, language) {
  const highlightedCode = document.createElement('code')
  highlightedCode.textContent = source
  try {
    const { default: highlighter } = await import('highlight.js/lib/common')
    if (highlighter.getLanguage(language))
      highlightedCode.innerHTML = highlighter.highlight(source, {
        language,
      }).value
  } catch {
    // Keep the plain-text source when the highlighter cannot load.
  }
  return highlightedCode
}

function renderLines(code, highlightedCode, markedRanges) {
  code.replaceChildren()
  let lineNumber = 0
  let currentLine = startLine()

  function startLine() {
    const line = document.createElement('span')
    line.className = 'line'
    line.dataset.n = ++lineNumber
    if (
      markedRanges.some(
        ([first, last = first]) => lineNumber >= first && lineNumber <= last,
      )
    )
      line.classList.add('marked')
    code.append(line)
    return line
  }

  const walker = document.createTreeWalker(
    highlightedCode,
    NodeFilter.SHOW_TEXT,
  )
  while (walker.nextNode()) {
    const textNode = walker.currentNode
    textNode.data.split('\n').forEach((segment, segmentIndex) => {
      if (segmentIndex > 0) currentLine = startLine()
      let styledText = document.createTextNode(segment)
      for (
        let ancestor = textNode.parentNode;
        ancestor !== highlightedCode;
        ancestor = ancestor.parentNode
      ) {
        const token = ancestor.cloneNode(false)
        token.append(styledText)
        styledText = token
      }
      currentLine.append(styledText)
    })
  }
}
