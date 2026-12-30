import { registerHtml } from './html.js'

export function directive(name, ElementClass, attributes, inline = false) {
  const tag = 'mde-ui-' + name
  return {
    name: tag,
    setup(context) {
      const { registerInlineDirective, registerBlockDirective } = context
      if (ElementClass.initialize || !ElementClass.prototype.connectedCallback)
        registerHtml(context, name, ElementClass.initialize, inline)
      if (!customElements.get(tag)) customElements.define(tag, ElementClass)
      const register = inline ? registerInlineDirective : registerBlockDirective
      register(name, tag, { attributes })
    },
  }
}

export function component(html, initialize) {
  return class extends HTMLElement {
    static initialize(host, root) {
      root.innerHTML = html
      return initialize?.(root, host)
    }

    connectedCallback() {
      if (this.shadowRoot) return
      const root = this.attachShadow({ mode: 'open' })
      this.constructor.initialize(this, root)
    }
  }
}

export function fillText(root, values) {
  for (const [selector, value] of Object.entries(values)) {
    const element = root.querySelector(selector)
    element.textContent = value ?? ''
    element.hidden = !value
  }
}

export function emitUiEvent(host, type, detail, { cancelable = false } = {}) {
  return host.dispatchEvent(
    new CustomEvent(type, {
      detail,
      bubbles: true,
      composed: true,
      cancelable,
    }),
  )
}
