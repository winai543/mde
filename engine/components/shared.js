import { createElement, Check } from 'lucide'
import { emitMdeEvent } from '../events.js'

const definitions = new Map()

const controlStyles = `button,input{font:inherit;color:inherit}
        button{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:none;border:0;cursor:pointer;padding:5px;border-radius:5px}
        button:hover,button[aria-pressed=true]{background:#9699b633;color:var(--mde-accent,#7352e9)}
        svg{width:16px;height:16px;flex:none}`

export function defineComponent(name, initialize, styles = '') {
  definitions.set(name, { initialize, styles })
  const tagName = 'mde-' + name
  if (customElements.get(tagName)) return
  customElements.define(
    tagName,
    class extends HTMLElement {
      connectedCallback() {
        if (this.shadowRoot) return
        const shadowRoot = this.attachShadow({ mode: 'open' })
        shadowRoot.innerHTML = `<style>
        :host{display:block}
        ${controlStyles}
        ${styles}</style><slot></slot>`
        initialize?.(this, shadowRoot)
      }
    },
  )
}
export function createButton(label, icon, onClick, showLabel = false) {
  const button = document.createElement('button')
  button.type = 'button'
  button.title = label
  button.setAttribute('aria-label', label)
  if (icon) button.append(createElement(icon))
  if (showLabel || !icon) button.append(label)
  button.onclick = onClick
  return button
}
const pendingCopyButtons = new WeakSet()

export async function copyWithFeedback(button, text, host, kind) {
  if (pendingCopyButtons.has(button)) return
  pendingCopyButtons.add(button)
  const originalChildren = [...button.childNodes]
  let ok = false
  try {
    await navigator.clipboard.writeText(text)
    ok = true
    button.replaceChildren(createElement(Check))
  } catch {
    button.textContent = 'Copy failed'
  }
  setTimeout(() => {
    button.replaceChildren(...originalChildren)
    pendingCopyButtons.delete(button)
  }, 1300)
  emitMdeEvent(host, 'mde-copy', { kind, ok })
}

// Reuse the component controls and their styles in the HTML renderer.
export function initializeHtmlComponent(host, name) {
  const { initialize, styles } = definitions.get(name)
  const doc = host.ownerDocument
  const view = doc.createElement('div')
  view.append(doc.createElement('slot'))
  initialize(host, view)
  const children = Array.from(host.childNodes)
  for (const slot of view.querySelectorAll('slot')) {
    for (const child of children) {
      if ((child.slot || '') !== slot.name) continue
      slot.before(child)
    }
    slot.remove()
  }
  for (const child of children) child.removeAttribute?.('slot')
  host.replaceChildren(...view.childNodes)
  if (!doc.head.querySelector('style[data-mde-control="' + name + '"]')) {
    const sheet = doc.createElement('style')
    sheet.dataset.mdeControl = name
    sheet.textContent =
      '@scope (article.mde-document .mde-' +
      name +
      ') {' +
      (['code-block', 'demo', 'image', 'table'].includes(name)
        ? controlStyles
        : '') +
      styles.replaceAll(':host', ':scope').replaceAll('::slotted(', ':is(') +
      '}'
    doc.head.append(sheet)
  }
}
