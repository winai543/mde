export function applyComponentOverrides(root, overrides, env) {
  if (!overrides.size) return

  // Apply descendants first so a parent override receives its updated children.
  for (const component of Array.from(root.querySelectorAll('*')).reverse()) {
    const override = overrides.get(component.localName)
    if (!override) continue

    if (typeof override === 'string') {
      const replacement = component.ownerDocument.createElement(override)
      for (const { name, value } of component.attributes)
        replacement.setAttribute(name, value)
      replacement.append(...component.childNodes)
      component.replaceWith(replacement)
      continue
    }

    const replacement = override(component, { env })
    if (replacement === undefined || replacement === component) continue
    if (
      !(replacement instanceof component.ownerDocument.defaultView.HTMLElement)
    )
      throw new TypeError(
        'A component override must return an HTMLElement or undefined',
      )
    component.replaceWith(replacement)
  }
}
