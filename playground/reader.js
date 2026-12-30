import { createEngine, createExampleEngine, createUIEngine } from './engines.js'
import {
  docsGroups,
  docsHome,
  documentPaths,
  documentUrl,
  examplePlaygroundUrl,
  updateDocumentLinks,
} from './documents.js'

const documents = import.meta.glob(
  ['../*.md', '../docs/*.md', '../examples/*.md', '../ui/README.md'],
  { query: '?raw', import: 'default' },
)
const baseUrl = new URL(import.meta.env.BASE_URL, location.href)
const pathname = location.pathname.slice(baseUrl.pathname.length)
const path =
  new URLSearchParams(location.search).get('doc') ??
  (pathname === 'reader.html'
    ? 'README.md'
    : ['docs', 'docs/', 'docs/index.html'].includes(pathname)
      ? docsHome
      : pathname)
const target = document.querySelector('#document')
const status = document.querySelector('#reader-status')
const sidebar = document.querySelector('.reader-sidebar')
const outline = document.querySelector('.reader-outline')
const desktop = matchMedia('(min-width: 981px)')

function createLink(label, href) {
  const link = document.createElement('a')
  link.textContent = label
  link.href = href
  return link
}

function renderSidebar() {
  const nav = sidebar.querySelector('nav')
  for (const { label, pages } of docsGroups) {
    const heading = document.createElement('p')
    heading.textContent = label
    const list = document.createElement('ul')
    for (const [page, title] of pages) {
      const item = document.createElement('li')
      const link = createLink(title, documentUrl(page, baseUrl))
      if (page === path) link.setAttribute('aria-current', 'page')
      item.append(link)
      list.append(item)
    }
    nav.append(heading, list)
  }
}

function syncNavigation() {
  sidebar.open = outline.open = desktop.matches
}
desktop.addEventListener('change', syncNavigation)
syncNavigation()
renderSidebar()

const playgroundUrl = examplePlaygroundUrl(path, baseUrl)
if (playgroundUrl) {
  const link = document.querySelector('.reader-playground')
  link.href = playgroundUrl.href
  link.querySelector('.reader-playground-label').textContent =
    'View code in Playground'
}

function createDocumentEngine(path) {
  if (
    path === 'examples/mde-ui.md' ||
    path === 'examples/forms-and-dialogs.md' ||
    path === 'examples/media-ui.md' ||
    path === 'examples/presentation.md' ||
    /^examples\/(?:[a-z]+-)?dashboard\.md$/.test(path)
  )
    return createUIEngine()
  if (path === 'examples/directives.md') return createExampleEngine()
  return createEngine()
}

function renderOutline(root) {
  const headings = root.querySelectorAll(
    ':scope > mde-heading:is([level="2"], [level="3"])[id]',
  )
  if (headings.length === 0) return
  const list = outline.querySelector('ul')
  for (const heading of headings) {
    const item = document.createElement('li')
    item.dataset.level = heading.getAttribute('level')
    item.append(
      createLink(
        heading.textContent.trim(),
        '#' + encodeURIComponent(heading.id),
      ),
    )
    list.append(item)
  }
  outline.hidden = false
  outline.addEventListener('click', (event) => {
    if (!desktop.matches && event.target.closest('a')) outline.open = false
  })
}

function addPageLinks() {
  const pages = docsGroups
    .flatMap(({ pages }) => pages)
    .filter(([page]) => page.startsWith('docs/'))
  const index = pages.findIndex(([page]) => page === path)
  if (index === -1) return

  const nav = document.createElement('nav')
  nav.className = 'reader-pagination'
  nav.setAttribute('aria-label', 'Previous and next pages')
  for (const [offset, label] of [
    [-1, 'Previous'],
    [1, 'Next'],
  ]) {
    const page = pages[index + offset]
    if (!page) continue
    const [href, title] = page
    const link = createLink(title, documentUrl(href, baseUrl))
    link.rel = offset < 0 ? 'prev' : 'next'
    const direction = document.createElement('small')
    direction.textContent = label
    link.prepend(direction)
    nav.append(link)
  }
  target.after(nav)
}

async function renderEmailExample(source, title) {
  target.classList.add('reader-email')
  target.closest('.reader-layout').classList.add('reader-email-layout')
  document.title = title + ' · MDE Docs'
  const heading = document.createElement('h1')
  heading.textContent = title
  status.textContent = 'Preparing email preview…'
  target.prepend(heading)

  const { compileEmail } = await import('./email.js')
  const { html } = await compileEmail(source, 'light')
  const frame = document.createElement('iframe')
  frame.title = title + ' preview'
  frame.className = 'reader-email-preview'
  frame.setAttribute('sandbox', '')
  frame.referrerPolicy = 'no-referrer'
  frame.srcdoc = html
  status.replaceWith(frame)
}

async function renderDocument() {
  try {
    if (!documentPaths.includes(path)) {
      status.textContent = 'Document not found'
      status.after(
        createLink('Back to MDE Docs', documentUrl(docsHome, baseUrl)),
      )
      return
    }

    const source =
      path === 'public/brand/README.md'
        ? await loadBrandNotes()
        : await documents['../' + path]()
    if (/^examples\/email-[a-z-]+\.md$/.test(path)) {
      const title = playgroundUrl?.searchParams.get('example') ?? 'Email example'
      await renderEmailExample(source, title)
      return
    }
    const themePreference = matchMedia('(prefers-color-scheme: dark)')
    const root = createDocumentEngine(path).render(source, target, {
      theme: themePreference.matches ? 'dark' : 'light',
      allowDemos: path.startsWith('examples/') || path === 'tour.md',
      allowFormRequests: path === 'examples/forms-and-dialogs.md',
      assetBase: path === 'examples/media-ui.md' ? baseUrl : undefined,
      taskStorageKey: 'mde-reader:' + path,
    })
    themePreference.addEventListener('change', ({ matches }) => {
      root.dataset.theme = matches ? 'dark' : 'light'
    })
    updateDocumentLinks(root, path === 'examples/media-ui.md' ? '' : path, baseUrl)
    target.classList.toggle('reader-home', path === docsHome)
    const title = root.querySelector('h1')?.textContent
    if (title) document.title = title + ' · MDE Docs'
    renderOutline(root)
    addPageLinks()
    if (location.hash) {
      try {
        document
          .getElementById(decodeURIComponent(location.hash.slice(1)))
          ?.scrollIntoView()
      } catch (error) {
        if (!(error instanceof URIError)) throw error
      }
    }
  } catch (error) {
    console.error(error)
    status.textContent = 'Failed to load document'
    target.replaceChildren(status)
  } finally {
    target.setAttribute('aria-busy', 'false')
  }
}

async function loadBrandNotes() {
  const response = await fetch(new URL('brand/README.md', baseUrl))
  if (!response.ok)
    throw new Error('Document request failed: ' + response.status)
  return response.text()
}

renderDocument()
