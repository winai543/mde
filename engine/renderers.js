// Parser tags stay in a detached tree. Render children before passing their
// content to a parent so handlers never need to walk the parser's wrappers.
function componentType(tag) {
  if (tag.startsWith('mde-ui-')) return 'ui:' + tag.slice(7)
  return tag.replace(/^mde-/, '')
}

export function createRendererRegistry() {
  // Web Components already have their native representation in the parser tree.
  const renderers = new Map([['web-component', null]])
  const handlers = new Map()
  const defaults = new Map()

  function registerRenderer({ name, render, componentFallback }) {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof render !== 'function'
    )
      throw new TypeError('A renderer requires a name and a render function')
    if (renderers.has(name))
      throw new Error('Renderer already registered: ' + name)
    renderers.set(name, { render, componentFallback })
  }

  function registerComponentRenderer(
    name,
    type,
    handler,
    { fallback = false } = {},
  ) {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof type !== 'string' ||
      !type.trim() ||
      typeof handler !== 'function'
    )
      throw new TypeError(
        'Expected a renderer name, component type and handler',
      )
    const registry = fallback ? defaults : handlers
    if (!registry.has(name)) registry.set(name, new Map())
    const components = registry.get(name)
    if (components.has(type))
      throw new Error(
        'Component renderer already registered: ' + name + '/' + type,
      )
    components.set(type, handler)
  }

  function resolve(name) {
    const renderer = renderers.get(name)
    if (renderer === undefined) throw new Error('Unknown renderer: ' + name)
    const { render, componentFallback } = renderer ?? {}
    return (root, context) => {
      const components = handlers.get(name)
      const features = defaults.get(name)
      const inheritedComponents = handlers.get(componentFallback)
      const inheritedFeatures = defaults.get(componentFallback)
      if (!render && !components && !features) {
        for (const element of root.querySelectorAll(
          '[data-mde-source-line], [data-mde-fence-line]',
        )) {
          element.removeAttribute('data-mde-source-line')
          element.removeAttribute('data-mde-fence-line')
        }
        return root
      }
      const elements = [root, ...root.querySelectorAll('*')]
      for (const element of elements.reverse()) {
        const tag = element.localName
        if (!tag.includes('-')) continue
        const fence = element.hasAttribute('data-mde-fence-line')
        const lineAttribute = fence
          ? 'data-mde-fence-line'
          : 'data-mde-source-line'
        const line = Number(element.getAttribute(lineAttribute)) || 1
        element.removeAttribute(lineAttribute)
        const type = componentType(tag)
        const handler =
          components?.get(type) ??
          features?.get(type) ??
          inheritedComponents?.get(type) ??
          inheritedFeatures?.get(type) ??
          render
        if (!handler) continue
        const attributes = Object.fromEntries(
          Array.from(element.attributes, (attr) => [attr.name, attr.value]),
        )
        const content = context.document.createDocumentFragment()
        while (element.firstChild) content.append(element.firstChild)
        const result = handler({
          ...context,
          type,
          attributes,
          content,
          line,
          fence,
        })
        if (
          !result ||
          (result.nodeType !== Node.ELEMENT_NODE &&
            result.nodeType !== Node.DOCUMENT_FRAGMENT_NODE)
        )
          throw new TypeError(
            'Expected an Element or DocumentFragment for ' + type,
          )
        if (element === root) {
          if (
            result.nodeType !== Node.ELEMENT_NODE ||
            result.namespaceURI !== 'http://www.w3.org/1999/xhtml'
          )
            throw new TypeError('Expected an HTML document root')
          return result
        }
        element.replaceWith(result)
      }
      return root
    }
  }

  return { registerRenderer, registerComponentRenderer, resolve }
}
