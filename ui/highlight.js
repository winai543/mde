export class MdeHighlight extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        mark {
          background: #ffec99;
          color: #372914;
          border-radius: .25em;
          padding-inline: .2em;
        }
      </style>
      <mark><slot></slot></mark>`
  }
}

export function createHighlightPlugin(tag, ElementClass) {
  return {
    name: tag,
    setup({ markdown }) {
      if (!customElements.get(tag)) customElements.define(tag, ElementClass)

      markdown.inline.ruler.before('emphasis', tag, (state, silent) => {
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
      })
      markdown.renderer.rules[tag] = (tokens, tokenIndex) =>
        '<' +
        tag +
        '>' +
        markdown.utils.escapeHtml(tokens[tokenIndex].content) +
        '</' +
        tag +
        '>'
    },
  }
}
export const highlightPlugin = createHighlightPlugin(
  'mde-ui-highlight',
  MdeHighlight,
)

export const paragraphPlugin = {
  name: 'mde-ui-paragraph',
  setup({ overrideComponent, afterRender }) {
    function accent(paragraph) {
      paragraph.style.borderInlineStart = '3px solid var(--mde-accent, #7047e9)'
      paragraph.style.paddingInlineStart = '0.75em'
    }
    overrideComponent('mde-paragraph', accent)
    afterRender(({ root }) => {
      if (root.localName === 'article') root.querySelectorAll('p').forEach(accent)
    })
  },
}
