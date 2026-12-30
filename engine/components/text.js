import { createElement, Link, Lightbulb, Info, TriangleAlert } from 'lucide'
import { defineComponent, createButton, copyWithFeedback } from './shared.js'
import { emitMdeEvent } from '../events.js'
import { renderStatusStyles, startRender } from './render-status.js'

for (const name of ['document', 'paragraph', 'list', 'task-list'])
  defineComponent(name)
export function initializeDetails(host, details) {
  if (!details) return
  let open = details.open
  details.addEventListener('toggle', () => {
    if (details.open === open) return
    open = details.open
    emitMdeEvent(host, 'mde-disclosure-toggle', {
      open,
      title: details.querySelector('summary')?.textContent.trim() ?? '',
    })
  })
}
defineComponent('details', (host) =>
  initializeDetails(host, host.querySelector('details')),
)
for (const name of ['link', 'task-item'])
  defineComponent(name, undefined, ':host{display:inline}')
export async function initializeMath(host, shadowRoot) {
  const source = host.textContent
  const displayMode = host.hasAttribute('display')
  const pending = startRender(host, shadowRoot, 'equation', {
    inline: !displayMode,
  })
  try {
    const { default: katex } = await import('../katex-renderer.js')
    const rendered = host.ownerDocument.createElement('span')
    katex.render(source, rendered, {
      displayMode,
      trust: false,
      throwOnError: true,
      maxSize: 20,
    })
    host.replaceChildren(...rendered.childNodes)
    pending.complete()
  } catch {
    pending.fail('Equation unavailable')
  }
}

defineComponent(
  'math',
  initializeMath,
  `:host{display:inline}:host([display]){display:block}${renderStatusStyles}`,
)
defineComponent(
  'heading',
  (host, shadowRoot) => {
    const url = new URL(location.href)
    url.hash = host.id
    const link = document.createElement('a')
    link.href = url.hash
    link.textContent = '#'
    link.title = 'Permalink'
    shadowRoot.append(
      link,
      createButton('Copy link', Link, (event) =>
        copyWithFeedback(event.currentTarget, url.href, host, 'permalink'),
      ),
    )
  },
  `:host{display:flex;align-items:center;gap:5px}a,button{opacity:0;color:var(--mde-accent,#7352e9);text-decoration:none}
:host(:hover) *, :host(:focus-within) *{opacity:1}@media(hover:none){a,button{opacity:1}}`,
)
defineComponent(
  'divider',
  (host, shadowRoot) => {
    const label = document.createElement('span')
    label.textContent = host.getAttribute('label')
    shadowRoot.append(label)
  },
  `:host{display:flex;align-items:center;gap:10px}::slotted(hr),span:empty{display:none}
:host:before,:host:after{content:'';flex:1;border-top:1px solid var(--mde-border,#ddd)}
:host([variant=dashed]):before,:host([variant=dashed]):after{border-top-style:dashed}
:host([variant=gradient]):before,:host([variant=gradient]):after{border:0;height:2px;background:linear-gradient(90deg,transparent,currentColor,transparent)}`,
)
defineComponent(
  'inline-code',
  (host, shadowRoot) => {
    const copyButton = createButton('Copy code', null, () =>
      copyWithFeedback(copyButton, host.textContent, host, 'inline-code'),
    )
    copyButton.replaceChildren(shadowRoot.querySelector('slot'))
    shadowRoot.append(copyButton)
  },
  ':host{display:inline}button{padding:0;max-width:100%}',
)
defineComponent(
  'callout',
  (host, shadowRoot) => {
    const type = (
      host.dataset.type ||
      host.getAttribute('type') ||
      'note'
    ).toLowerCase()
    if (type === 'quote') return
    const titles = {
      note: 'Note',
      info: 'Information',
      tip: 'Tip',
      warning: 'Warning',
      caution: 'Caution',
      important: 'Important',
    }
    const label = host.dataset.title || titles[type] || type
    const title = document.createElement('b')
    const icon = createElement(
      type === 'tip'
        ? Lightbulb
        : ['warning', 'caution'].includes(type)
          ? TriangleAlert
          : Info,
    )
    icon.setAttribute('aria-hidden', 'true')
    title.append(icon, label)
    shadowRoot.prepend(title)
    host.setAttribute('role', 'note')
    host.setAttribute(
      'aria-label',
      titles[type] && label !== titles[type]
        ? `${titles[type]}: ${label}`
        : label,
    )
  },
  'b{display:flex;gap:7px;align-items:center;text-transform:capitalize;color:var(--tone);margin-bottom:3px}',
)
defineComponent(
  'footnote',
  (host, shadowRoot) => {
    const note = document.createElement('span')
    note.textContent = host.getAttribute('note')
    shadowRoot.append(note)
  },
  `:host{display:inline;position:relative}span{display:none;position:absolute;bottom:100%;left:0;background:#222435;color:white;width:min(190px,40vw);padding:10px;border-radius:7px;z-index:3}:host(:hover) span,:host(:focus-within) span{display:block}`,
)
