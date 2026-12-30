export const documentOutlinePlugin = {
  name: 'mde-ui-outline',
  setup({ enableFrontMatter, afterRender }) {
    enableFrontMatter()
    afterRender(({ root, env }) => {
      if (env.frontMatterError) {
        const error = root.ownerDocument.createElement('p')
        error.textContent = 'Invalid front matter: ' + env.frontMatterError
        root.prepend(error)
        return
      }

      const metadata = env.frontMatter
      if (typeof metadata?.title === 'string')
        root.setAttribute('aria-label', metadata.title)
      if (metadata?.toc !== true) return

      const headings = root.querySelectorAll(
        'mde-heading[id] > :is(h2,h3), :is(h2,h3)[id]',
      )
      if (!headings.length) return
      const doc = root.ownerDocument
      const nav = doc.createElement('div')
      nav.setAttribute('role', 'navigation')
      nav.setAttribute('aria-label', 'On this page')
      const label = doc.createElement('b')
      label.textContent = 'On this page'
      const list = doc.createElement('ul')
      for (const heading of headings) {
        const item = doc.createElement('li')
        const link = doc.createElement('a')
        link.textContent = heading.textContent
        link.href =
          '#' + encodeURIComponent(heading.id || heading.parentElement.id)
        item.append(link)
        list.append(item)
      }
      nav.append(label, list)
      const firstHeading = root.querySelector(
        ':scope > mde-heading[level="1"], :scope > .mde-heading:has(> h1), :scope > h1',
      )
      if (firstHeading) firstHeading.after(nav)
      else root.prepend(nav)
    })
  },
}
