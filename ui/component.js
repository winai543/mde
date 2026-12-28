export function directive(name, ElementClass, attributes, inline = false) {
  const tag = 'mde-ui-' + name
  return {
    name: tag,
    setup({ registerInlineDirective, registerBlockDirective }) {
      if (!customElements.get(tag)) customElements.define(tag, ElementClass)
      const register = inline ? registerInlineDirective : registerBlockDirective
      register(name, tag, { attributes })
    },
  }
}

export function component(html, initialize) {
  return class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return
      const root = this.attachShadow({ mode: 'open' })
      root.innerHTML = html
      initialize?.(root, this)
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
    new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable }),
  )
}
