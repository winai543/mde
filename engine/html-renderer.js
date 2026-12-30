import {
  initializeHtmlComponent,
  createButton,
  copyWithFeedback,
} from './components/shared.js'
import { Link } from 'lucide'
import { initializeDetails, initializeMath } from './components/text.js'
import { initializeDiagram } from './components/mermaid.js'
import { initializeTabs } from './components/blocks.js'
import './html-renderer.css'

export const htmlRenderer = {
  name: 'mde-renderer-html',
  setup({ registerRenderer }) {
    registerRenderer({ name: 'html', render: renderHtml })
  },
}

const nativeElements = new Set([
  'link',
  'list',
  'task-list',
  'task-item',
  'paragraph',
  'details',
])

const uiTags = new Map([
  ['ui:badge', 'span'],
  ['ui:kbd', 'kbd'],
  ['ui:highlight', 'mark'],
  ['ui:notice', 'aside'],
  ['ui:card', 'section'],
  ['ui:disclosure', 'details'],
])

export function renderHtml({
  type,
  attributes,
  content,
  document,
  env,
  line,
  fence,
  beforeMount,
}) {
  function wrap(tag, className = 'mde-' + type) {
    const element = document.createElement(tag)
    element.className = className
    element.append(content)
    return element
  }

  function prependText(element, tag, text) {
    const label = document.createElement(tag)
    label.textContent = text
    element.prepend(label)
  }

  const child = content.firstElementChild
  if (nativeElements.has(type)) {
    if (!child) return content
    child.classList.add('mde-' + type)
    if (Object.hasOwn(attributes, 'drop-cap'))
      child.setAttribute('drop-cap', '')
    if (type === 'details') initializeDetails(child, child)
    return content
  }
  const title = attributes['data-title']
  if (uiTags.has(type)) {
    const element = wrap(uiTags.get(type), 'mde-' + type.slice(3))
    if (attributes['data-variant'])
      element.dataset.variant = attributes['data-variant']
    if (type === 'ui:card' && title) prependText(element, 'strong', title)
    if (type === 'ui:disclosure') {
      prependText(element, 'summary', title ?? '')
      element.open = attributes['data-open'] === 'true'
      initializeDetails(element, element)
    }
    return element
  }

  switch (type) {
    case 'document':
      return wrap('article')
    case 'button': {
      const button = wrap('div')
      if (attributes['data-size']) button.dataset.size = attributes['data-size']
      return button
    }
    case 'heading': {
      child.id = attributes.id
      const heading = wrap('div')
      const anchor = document.createElement('a')
      anchor.href = '#' + child.id
      anchor.title = 'Permalink'
      anchor.textContent = '#'
      const copy = createButton('Copy link', Link, (event) =>
        copyWithFeedback(event.currentTarget, anchor.href, child, 'permalink'),
      )
      heading.append(anchor, copy)
      return heading
    }
    case 'footnote': {
      const note = wrap('span')
      note.dataset.note = attributes.note
      return note
    }
    case 'inline-code': {
      const code = wrap('span')
      beforeMount(() => {
        if (code.closest('a, button')) return
        const copy = createButton('Copy code', null, () =>
          copyWithFeedback(copy, child.textContent, code, 'inline-code'),
        )
        copy.append(child)
        code.append(copy)
      })
      return code
    }
    case 'demo':
    case 'table':
    case 'image': {
      const host = wrap(type === 'image' ? 'span' : 'div')
      if (title) host.dataset.title = title
      beforeMount((root) => {
        if (
          !root.contains(host) ||
          (type === 'image' && host.closest('a, button'))
        )
          return
        initializeHtmlComponent(host, type)
      })
      return host
    }
    case 'divider': {
      const divider = wrap('div')
      divider.setAttribute('variant', attributes.variant)
      divider.setAttribute('label', attributes.label)
      initializeHtmlComponent(divider, type)
      return divider
    }
    case 'callout': {
      const note = wrap('aside')
      note.dataset.type = attributes['data-type'] || attributes.type || 'note'
      if (title) note.dataset.title = title
      initializeHtmlComponent(note, type)
      return note
    }
    case 'code-block': {
      const block = wrap('div')
      block.lang = attributes.lang
      block.setAttribute('lines', attributes.lines)
      initializeHtmlComponent(block, type)
      return block
    }
    case 'math': {
      const display = Object.hasOwn(attributes, 'display')
      const math = wrap(display ? 'div' : 'span')
      math.toggleAttribute('display', display)
      initializeMath(math, math)
      return math
    }
    case 'mermaid': {
      const diagram = wrap('div')
      initializeDiagram(diagram, diagram)
      return diagram
    }
    case 'tabs':
    case 'steps': {
      const group = wrap(type === 'steps' ? 'ol' : 'div')
      if (attributes['data-label']) {
        group.dataset.label = attributes['data-label']
        group.setAttribute('aria-label', group.dataset.label)
      }
      if (type === 'tabs') initializeTabs(group)
      else
        Array.from(group.children)
          .filter((step) => step.matches('.mde-step'))
          .forEach((step, index) => {
            step.dataset.step = String(index + 1)
          })
      return group
    }
    case 'tab':
    case 'step': {
      const panel = wrap(type === 'step' ? 'li' : 'section')
      if (title) panel.dataset.title = title
      if (type === 'step') initializeHtmlComponent(panel, type)
      return panel
    }
    default: {
      env.diagnostics.push({
        directive: type,
        line,
        code: 'unsupported-component',
        message:
          'HTML renderer displayed ' +
          (fence ? 'source' : 'content') +
          ' for ' +
          type +
          '.',
      })
      if (!fence) return content
      const pre = document.createElement('pre')
      const code = document.createElement('code')
      code.textContent = content.textContent
      pre.append(code)
      return pre
    }
  }
}
