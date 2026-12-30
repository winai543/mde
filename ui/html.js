// Only library-owned templates enter this path. Markdown children are moved
// as DOM nodes after the template's controls have been initialized.
const installedStyles = new WeakMap()
export const viewSignals = new WeakMap()
let nextId = 0

export function localId(root, name) {
  return root.host ? name : 'mde-' + ++nextId + '-' + name
}

export function uiTag(element) {
  return element.dataset.mdeUi
    ? 'mde-ui-' + element.dataset.mdeUi
    : element.localName
}

export function scopeStyles(root, name) {
  const doc = root.ownerDocument
  if (!installedStyles.has(doc)) installedStyles.set(doc, new Set())
  const installed = installedStyles.get(doc)
  for (const style of root.querySelectorAll('style')) {
    style.remove()
    if (installed.has(name)) continue
    const css = style.textContent
      .replaceAll(':host(', ':scope:is(')
      .replaceAll(':host', ':scope')
      .replaceAll('::slotted(', '[data-mde-projected]:is(')
      .replace(/\bmde-ui-[a-z-]+\b/g, '.$&')
    style.textContent = `@scope (article.mde-document .mde-ui-${name}) to (.mde-view .mde-view) { ${css} }`
    doc.head.append(style)
    installed.add(name)
  }
}

export function registerHtml(context, name, initialize, inline = false) {
  context.registerComponentRenderer?.(
    'html',
    'ui:' + name,
    ({ document, attributes, content, beforeMount, signal }) => {
      const host = document.createElement(inline ? 'span' : 'div')
      for (const [key, value] of Object.entries(attributes))
        if (key.startsWith('data-')) host.setAttribute(key, value)
      host.dataset.mdeUi = name
      host.className = 'mde-ui-' + name
      host.append(content)
      if (!initialize) {
        host.hidden = true
        return host
      }
      beforeMount((article) => {
        if (!article.contains(host)) return
        const view = document.createElement(inline ? 'span' : 'div')
        view.className = 'mde-view'
        view.style.display = 'contents'
        viewSignals.set(view, signal)
        const cleanup = initialize(host, view, signal)
        if (typeof cleanup === 'function')
          signal.addEventListener('abort', cleanup, { once: true })
        scopeStyles(view, name)
        const children = Array.from(host.childNodes)
        for (const slot of view.querySelectorAll('slot')) {
          const nodes = children.filter(
            (node) => (node.slot || '') === slot.name,
          )
          for (const node of nodes) {
            node.setAttribute?.('data-mde-projected', '')
            slot.before(node)
          }
          slot.remove()
        }
        for (const child of children) child.removeAttribute?.('slot')
        host.replaceChildren(view)
      })
      return host
    },
    { fallback: true },
  )
}
