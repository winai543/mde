import { createEngine, createExampleEngine, createUIEngine } from './engines.js'
import {
  docsGroups,
  docsHome,
  documentPaths,
  documentUrl,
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
const thaiDocuments = [
  'README.md',
  'ui/README.md',
  'examples/product-guide.md',
  'examples/mde-ui.md',
  'examples/forms-and-dialogs.md',
  'examples/media-ui.md',
  'examples/dashboard.md',
  'examples/sales-dashboard.md',
  'examples/project-dashboard.md',
  'examples/survey-dashboard.md',
  'examples/presentation.md',
]
if (
  path.startsWith('docs/') ||
  thaiDocuments.includes(path) ||
  !documentPaths.includes(path)
)
  document.documentElement.lang = 'th'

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
  nav.setAttribute('aria-label', 'หน้าก่อนหน้าและหน้าถัดไป')
  for (const [offset, label] of [
    [-1, 'ก่อนหน้า'],
    [1, 'ถัดไป'],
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

async function renderDocument() {
  try {
    if (!documentPaths.includes(path)) {
      status.textContent = 'ไม่พบเอกสาร'
      status.after(
        createLink('กลับไปหน้าเอกสาร MDE', documentUrl(docsHome, baseUrl)),
      )
      return
    }

    const source =
      path === 'public/brand/README.md'
        ? await loadBrandNotes()
        : await documents['../' + path]()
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
    status.textContent = 'โหลดเอกสารไม่สำเร็จ'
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
