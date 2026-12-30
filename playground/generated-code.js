import { html } from '@codemirror/lang-html'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { EditorState } from '@codemirror/state'
import { EditorView, lineNumbers } from '@codemirror/view'
import { tags } from '@lezer/highlight'

const markupHighlight = HighlightStyle.define([
  { tag: tags.tagName, color: 'var(--purple)', fontWeight: '600' },
  { tag: tags.attributeName, color: 'var(--blue)' },
  { tag: [tags.attributeValue, tags.string], color: 'var(--green)' },
  { tag: [tags.angleBracket, tags.punctuation, tags.operator], color: 'var(--dim)' },
  { tag: [tags.comment, tags.meta], color: 'var(--dim)', fontStyle: 'italic' },
  { tag: [tags.character, tags.escape, tags.keyword], color: 'var(--purple)' },
  { tag: tags.number, color: 'var(--blue)' },
])

export function createCodeView(parent) {
  return new EditorView({
    parent,
    extensions: [
      html(),
      syntaxHighlighting(markupHighlight),
      lineNumbers(),
      EditorState.readOnly.of(true),
      EditorView.editable.of(false),
      EditorView.contentAttributes.of({
        tabindex: '0',
        role: 'textbox',
        'aria-label': 'Generated source',
        'aria-readonly': 'true',
        'aria-multiline': 'true',
      }),
    ],
  })
}

// Prettier treats custom elements as inline by default. Use the preview's
// layout as a hint and leave whitespace around inline content alone.
export function markupWithLayoutHints(root) {
  const clone = root.cloneNode(true)
  const copies = clone.querySelectorAll('*')
  root.querySelectorAll('*').forEach((element, index) => {
    if (!element.localName.startsWith('mde-') || element.closest('pre')) return
    const display = getComputedStyle(element).display
    if (['block', 'flex', 'grid', 'flow-root', 'list-item'].includes(display))
      copies[index].before(root.ownerDocument.createComment(' display: block '))
  })
  return '<!-- display: block -->' + clone.outerHTML
}

export async function formatMarkup(source) {
  const [{ format }, { default: htmlPlugin }] = await Promise.all([
    import('prettier/standalone'),
    import('prettier/plugins/html'),
  ])
  const pretty = await format(source, { parser: 'html', plugins: [htmlPlugin], printWidth: 88 })
  return pretty.replace(/^[\t ]*<!-- display: block -->\n/gm, '')
}
