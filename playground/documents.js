export const docsHome = 'docs/index.md'

export const docsGroups = [
  {
    label: 'Guides',
    pages: [
      [docsHome, 'Overview'],
      ['docs/quick-start.md', 'Quick start'],
      ['docs/use-cases.md', 'MDE in practice'],
      ['docs/markdown.md', 'Markdown & interactive blocks'],
      ['docs/dashboard.md', 'Building dashboards'],
      ['docs/presentation.md', 'Creating presentations'],
      ['docs/publishing.md', 'Themes & publishing'],
      ['docs/troubleshooting.md', 'Troubleshooting'],
    ],
  },
  {
    label: 'Developers',
    pages: [
      ['docs/viewer.md', 'Web Component'],
      ['docs/engine.md', 'Engine API'],
      ['docs/ui.md', 'MDE UI'],
      ['docs/frameworks.md', 'React, Vue & Svelte'],
      ['docs/events.md', 'Events API'],
      ['docs/plugins.md', 'Authoring plugins'],
      ['ui/README.md', 'MDE UI plugin reference'],
    ],
  },
  {
    label: 'Examples',
    pages: [
      ['examples/product-guide.md', 'Product guide'],
      ['examples/mde-ui.md', 'MDE UI demo', 'MDE UI'],
      ['examples/forms-and-dialogs.md', 'Forms & Dialogs'],
      ['examples/media-ui.md', 'Media UI'],
      ['examples/codes-ui.md', 'QR & barcodes'],
      ['examples/js-events.md', 'JavaScript events'],
      ['examples/dashboard.md', 'Dashboard layout', 'Dashboard'],
      ['examples/sales-dashboard.md', 'Sales Dashboard', 'Sales dashboard'],
      ['examples/project-dashboard.md', 'Project Dashboard', 'Project dashboard'],
      ['examples/survey-dashboard.md', 'Survey Dashboard', 'Survey dashboard'],
      ['examples/presentation.md', 'Presentation demo', 'Presentation'],
      ['examples/directives.md', 'Directive examples', 'Plugin directives'],
      ['examples/email-product-update.md', 'Product update email'],
      ['examples/email-workshop-invitation.md', 'Workshop invitation email'],
      ['examples/email-otp.md', 'OTP email'],
    ],
  },
]

const playgroundExamples = new Map([
  ...docsGroups
    .flatMap(({ pages }) => pages)
    .filter(([path]) => path.startsWith('examples/'))
    .map(([path, title, example = title]) => [path, example]),
  ['examples/quick-start.md', 'Quick start'],
  ['tour.md', 'Component tour'],
])

export function examplePlaygroundUrl(path, baseUrl) {
  const example = playgroundExamples.get(path)
  if (!example) return

  const url = new URL(baseUrl)
  url.searchParams.set('example', example)
  return url
}

export const documentPaths = [
  ...docsGroups.flatMap(({ pages }) => pages.map(([path]) => path)),
  'README.md',
  'CONTRIBUTING.md',
  'CODE_OF_CONDUCT.md',
  'SECURITY.md',
  'tour.md',
  'public/brand/README.md',
  'examples/quick-start.md',
]

export function documentUrl(path, baseUrl) {
  if (path === docsHome) return new URL('docs/', baseUrl)
  const url = new URL(
    path.startsWith('docs/') ? 'docs/' : 'reader.html',
    baseUrl,
  )
  url.searchParams.set('doc', path)
  return url
}

export function updateDocumentLinks(
  root,
  sourcePath,
  baseUrl,
  { newTab = false, resolveAssets = true } = {},
) {
  const sourceUrl = new URL(sourcePath, baseUrl)

  for (const link of root.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href')
    if (href.startsWith('#') || !URL.canParse(href, sourceUrl)) continue
    const url = new URL(href, sourceUrl)
    if (
      url.origin !== baseUrl.origin ||
      !url.pathname.startsWith(baseUrl.pathname)
    )
      continue

    const path = url.pathname.slice(baseUrl.pathname.length)
    if (documentPaths.includes(path)) {
      const readerUrl = documentUrl(path, baseUrl)
      readerUrl.hash = url.hash
      link.href = readerUrl.href
      if (newTab) {
        link.target = '_blank'
        link.relList.add('noopener')
      }
      continue
    }
    if (!resolveAssets) continue
    if (path.startsWith('public/')) {
      link.href = new URL(
        path.slice('public/'.length) + url.search + url.hash,
        baseUrl,
      )
    } else {
      link.href = url.href
    }
  }

  if (!resolveAssets) return

  for (const image of root.querySelectorAll('img[src]')) {
    const src = image.getAttribute('src')
    if (!URL.canParse(src, sourceUrl)) continue
    const url = new URL(src, sourceUrl)
    if (
      url.origin !== baseUrl.origin ||
      !url.pathname.startsWith(baseUrl.pathname)
    )
      continue

    const path = url.pathname.slice(baseUrl.pathname.length)
    if (path.startsWith('public/')) {
      image.src = new URL(
        path.slice('public/'.length) + url.search + url.hash,
        baseUrl,
      )
    } else {
      image.src = url.href
    }
  }
}
