import { emitMdeEvent } from './events.js'

export function buildDocument(
  document,
  content,
  {
    anchorPrefix = '',
    taskStorageKey = '',
    dropCap = false,
    dividerVariant = 'solid',
    dividerLabel = '',
    bulletStyle = '',
    assetBase,
  } = {},
  baseURI = document.baseURI,
) {
  const root = document.createElement('mde-document')
  root.append(content)

  const linkBase = (assetBase && URL.parse(assetBase, baseURI)?.href) || baseURI
  for (const button of root.querySelectorAll('mde-button')) {
    const href = button.dataset.href?.trim()
    const destination = href && URL.parse(href, linkBase)
    const navigable =
      destination &&
      ['http:', 'https:', 'mailto:', 'tel:'].includes(destination.protocol)
    const label = button.dataset.title?.trim() || button.textContent.trim()
    const element = document.createElement(navigable ? 'a' : 'span')
    element.textContent = label || 'Open link'
    if (navigable)
      element.setAttribute(
        'href',
        assetBase && !href.startsWith('#') ? destination.href : href,
      )
    button.replaceChildren(element)
    button.removeAttribute('data-href')
  }
  addHeadingAnchors(root, anchorPrefix)
  for (const quote of root.querySelectorAll('blockquote')) wrapQuote(quote)
  enhanceLists(root, { taskStorageKey, bulletStyle })

  for (const paragraph of root.querySelectorAll('p'))
    wrapElement(paragraph, 'mde-paragraph')
  if (dropCap)
    root.querySelector(':scope > mde-paragraph')?.setAttribute('drop-cap', '')

  for (const divider of root.querySelectorAll('hr'))
    wrapElement(divider, 'mde-divider', {
      variant: dividerVariant,
      label: dividerLabel,
    })
  for (const table of root.querySelectorAll('table'))
    wrapElement(table, 'mde-table')
  for (const code of root.querySelectorAll('code:not(pre code)'))
    wrapElement(code, 'mde-inline-code')
  for (const image of root.querySelectorAll('img[src]')) {
    image.loading = 'lazy'
    wrapElement(image, 'mde-image', {
      src: image.getAttribute('src'),
      alt: image.alt,
    })
  }

  enhanceLinks(root, baseURI)
  return root
}

function wrapElement(element, tagName, attributes = {}) {
  const wrapper = element.ownerDocument.createElement(tagName)
  for (const [name, value] of Object.entries(attributes))
    wrapper.setAttribute(name, value)
  element.replaceWith(wrapper)
  wrapper.append(element)
  return wrapper
}

function addHeadingAnchors(root, anchorPrefix) {
  const usedIds = new Set()
  for (const element of root.querySelectorAll('[id]')) {
    element.id = anchorPrefix + element.id
    usedIds.add(element.id)
  }
  for (const link of root.querySelectorAll('a[href^="#"]'))
    link.setAttribute(
      'href',
      '#' + anchorPrefix + link.getAttribute('href').slice(1),
    )

  for (const heading of root.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    const slug = heading.textContent
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-')
      .replace(/^-|-$/g, '')
    const baseId = anchorPrefix + (slug || 'section')
    let id = baseId
    let suffix = 2
    while (usedIds.has(id)) id = baseId + '-' + suffix++
    usedIds.add(id)
    wrapElement(heading, 'mde-heading', {
      level: heading.localName.slice(1),
      id,
    })
  }
}

function wrapQuote(quote) {
  const textNode = quote.querySelector('p')?.firstChild
  const marker =
    textNode?.nodeType === Node.TEXT_NODE
      ? textNode.data.match(
          /^\[!(TIP|NOTE|INFO|WARNING|CAUTION|IMPORTANT)\]\s*/i,
        )
      : null
  if (marker) textNode.deleteData(0, marker[0].length)
  wrapElement(quote, 'mde-callout', {
    type: marker?.[1].toLowerCase() ?? 'quote',
  })
}

function enhanceLists(root, { taskStorageKey, bulletStyle }) {
  const taskCounts = new Map()
  for (const listItem of root.querySelectorAll('li')) {
    const firstChild = (listItem.querySelector(':scope > p') || listItem)
      .firstChild
    if (firstChild?.nodeType !== Node.TEXT_NODE) continue
    const marker = firstChild.data.match(/^\[([ xX])\]\s/)
    if (!marker) continue

    const initiallyChecked = marker[1] !== ' '
    firstChild.deleteData(0, marker[0].length)
    const title = listItem.textContent.trim().split('\n')[0]
    const index = taskCounts.get(title) ?? 0
    taskCounts.set(title, index + 1)
    const storageKey = JSON.stringify(['mde', taskStorageKey, title, index])

    const checkbox = listItem.ownerDocument.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.setAttribute('aria-label', title || 'Task')
    checkbox.checked = taskStorageKey
      ? (loadTaskState(storageKey) ?? initiallyChecked)
      : initiallyChecked
    listItem.parentElement.dataset.tasks = ''
    listItem.classList.add('task')
    firstChild.before(checkbox)
    wrapElement(checkbox, 'mde-task-item')
    checkbox.addEventListener('change', () => {
      if (taskStorageKey) saveTaskState(storageKey, checkbox.checked)
      emitMdeEvent(checkbox.parentElement ?? checkbox, 'mde-task-change', {
        title,
        index,
        line: Number(listItem.dataset.line),
        checked: checkbox.checked,
      })
    })
  }

  for (const list of root.querySelectorAll('ol,ul')) {
    if (bulletStyle && list.localName === 'ul')
      list.style.listStyleType = bulletStyle
    const tagName = list.hasAttribute('data-tasks')
      ? 'mde-task-list'
      : 'mde-list'
    wrapElement(list, tagName, { type: list.localName })
  }
}

function loadTaskState(storageKey) {
  try {
    const storedValue = localStorage.getItem(storageKey)
    return storedValue === null ? undefined : storedValue === 'true'
  } catch {
    return undefined
  }
}

function saveTaskState(storageKey, checked) {
  try {
    localStorage.setItem(storageKey, String(checked))
  } catch {
    // The checkbox and its change event still work when storage is unavailable.
  }
}

function enhanceLinks(root, baseURI) {
  const footnotesById = new Map(
    Array.from(root.querySelectorAll('li.footnote-item'), (note) => [
      note.id,
      note,
    ]),
  )
  for (const link of root.querySelectorAll('a')) {
    const href = link.getAttribute('href')
    if (href === null) continue
    if (link.closest('sup.footnote-ref')) {
      const note = footnotesById.get(href?.slice(1))
      link.title = note?.textContent.replace(/↩/g, '').trim() ?? ''
      wrapElement(link, 'mde-footnote', { note: link.title })
      continue
    }
    const url = URL.parse(href, baseURI)
    if (
      url &&
      /^https?:$/.test(url.protocol) &&
      url.origin !== location.origin
    ) {
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
    }
    link.title ||= url?.href ?? href
    if (link.parentElement?.localName !== 'mde-button')
      wrapElement(link, 'mde-link', { href })
  }
}
