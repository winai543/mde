import DOMPurify from 'dompurify'
import { getDiagramSnapshot } from '../engine/components/mermaid.js'
import { exportFeatures } from './export-features.js'
import { apiDatasetFence } from '../ui/dashboard-data.js'

const bundledMedia = {
  'lake.svg': 'image/svg+xml',
  'lake.png': 'image/png',
  'media/pulse.ogg': 'audio/ogg',
  'media/pulse.mp3': 'audio/mpeg',
  'media/preview.webm': 'video/webm',
  'media/preview.mp4': 'video/mp4',
  'media/preview.vtt': 'text/vtt',
  'brand/mde-ui.webp': 'image/webp',
  'brand/mde-ui.png': 'image/png',
}

export async function createHtmlExport(
  source,
  {
    title,
    theme,
    renderer = 'web-component',
    plugins,
    ui,
    allowDemos,
    script = '',
    root,
  },
) {
  const native = root?.matches('article.mde-document') && ['html', 'tailwind'].includes(renderer)
    ? root.cloneNode(true)
    : null
  for (const dataset of native?.querySelectorAll('.mde-ui-dataset[data-info]') ?? []) {
    if (!apiDatasetFence.test(dataset.dataset.info.trim())) continue
    const dashboard = dataset.closest('.mde-ui-dashboard')
    if (!dashboard) continue
    const placeholder = native.ownerDocument.createElement('p')
    placeholder.textContent = 'Enable JavaScript to load this API dashboard.'
    dashboard.replaceWith(placeholder)
  }
  const snapshot = native
    ? DOMPurify.sanitize(native.outerHTML, {
        RETURN_DOM_FRAGMENT: true,
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'template'],
      }).firstElementChild
    : null
  const appBase = new URL(import.meta.env.BASE_URL, location.href)
  const snapshots =
    !script.trim() && root
      ? Array.from(
          root.querySelectorAll(exportFeatures.mermaid.selector),
          getDiagramSnapshot,
        )
      : []
  const diagrams = snapshots.every(Boolean) ? snapshots : []
  // Custom JavaScript can add components after the document first renders.
  const features = Object.entries(exportFeatures)
    .filter(
      ([, { selector }]) =>
        !root || script.trim() || root.querySelector(selector),
    )
    .filter(([name]) => name !== 'mermaid' || !diagrams.length)
    .map(([name]) => name)
  const [packages, assets] = await Promise.all([
    Promise.all(
      ['mde', ...features].map(async (name) => [
        name,
        await fetchExportFile(new URL(`export-assets/${name}.pack`, appBase)),
      ]),
    ),
    Promise.all(
      Object.entries(bundledMedia)
        .filter(([path]) => source.includes(path))
        .map(async ([path, type]) => [
          path,
          await fetchMediaAsset(new URL(path, appBase), type),
        ]),
    ),
  ])
  let markup = ''
  let embeddedStyles = ''
  if (snapshot) {
    const media = new Map(assets)
    for (const element of snapshot.querySelectorAll('[src], [poster]')) {
      for (const attribute of ['src', 'poster']) {
        const value = element.getAttribute(attribute)
        const asset = media.get(value?.replace(/^\.?\//, ''))
        if (asset) element.setAttribute(attribute, asset)
      }
    }
    const source = snapshot.outerHTML
    const { formatMarkup } = await import('./generated-code.js')
    markup = await formatMarkup(source).catch(() => source)
    const styles = await Promise.all(packages.map(async ([, packed]) => {
      const bytes = Uint8Array.from(atob(packed), char => char.charCodeAt(0))
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      return (await new Response(stream).json()).styles
    }))
    embeddedStyles = styles.join('\n').replace(/<(?=\/style)/gi, '\\3c ')
  }

  const pageColors = {
    light: 'background: #fff; color-scheme: light;',
    dark: 'background: #181923; color-scheme: dark;',
    ocean: 'background: #f2faff; color-scheme: light;',
  }
  const taskStorageKey = 'mde-export-' + hash(source + '\0' + title)
  const factory = plugins
    ? 'createExampleEngine'
    : ui
      ? 'createUIEngine'
      : 'createEngine'
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <title>${escapeHtml(title)}</title>
    <style>
      html { ${pageColors[theme] ?? pageColors.light} }
      body { max-width: 860px; margin: 0 auto; padding: 32px 20px; }
      @media (max-width: 600px) { body { padding: 20px 14px; } }
    </style>
    ${embeddedStyles ? '<style>\n' + embeddedStyles + '\n</style>' : ''}
  </head>
  <body>
    <main id="document">${markup ? '\n' + markup + '\n    ' : ''}</main>
    <script type="module">
      const packages = ${scriptString(Object.fromEntries(packages))}
      const imports = {}
      let runtimeUrl
      try {
        await Promise.all(Object.entries(packages).map(async ([name, packed]) => {
          const bytes = Uint8Array.from(atob(packed), char => char.charCodeAt(0))
          const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
          const { script, styles } = await new Response(stream).json()
          if (styles && !${Boolean(snapshot)}) {
            const style = document.createElement('style')
            style.textContent = styles
            document.head.append(style)
          }
          const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }))
          if (name === 'mde') runtimeUrl = url
          else imports['mde-export/' + name] = url
        }))
        const map = document.createElement('script')
        map.type = 'importmap'
        map.textContent = JSON.stringify({ imports })
        document.head.append(map)
        const { ${factory}, htmlRenderer, tailwindRenderer, mdeAlert, mdeConfirm, mdePrompt, loadDiagramSnapshots } = await import(runtimeUrl)
        loadDiagramSnapshots(${scriptString(diagrams)})
        const engine = ${factory}(${plugins ? scriptString({ ui }) : ''}).use(htmlRenderer).use(tailwindRenderer)
        const assets = ${scriptString(Object.fromEntries(assets))}
        if (Object.keys(assets).length) {
          engine.use({
            name: 'standalone-media',
            setup({ afterRender }) {
              afterRender(({ root }) => {
                function embedded(value) {
                  const path = value.startsWith('./') ? value.slice(2) : value.startsWith('/') ? value.slice(1) : value
                  return Object.hasOwn(assets, path) ? assets[path] : undefined
                }
                for (const image of root.querySelectorAll('img[src]')) {
                  const src = embedded(image.getAttribute('src'))
                  if (src) {
                    image.src = src
                    image.closest('mde-image')?.setAttribute('src', src)
                  }
                }
                for (const media of root.querySelectorAll('mde-ui-audio,mde-ui-video,mde-ui-picture,mde-ui-file,mde-ui-track,mde-ui-source,[data-mde-ui]')) {
                  for (const attribute of ['src', 'poster']) {
                    const value = media.dataset[attribute]
                    const src = value && embedded(value)
                    if (src) media.dataset[attribute] = src
                  }
                }
              })
            },
          })
        }
        const preview = document.querySelector('#document')
        const root = engine.render(${scriptString(source)}, preview, ${scriptString(
          {
            theme,
            renderer,
            taskStorageKey,
            allowDemos,
            allowFormRequests: true,
            allowDatasetRequests: true,
            assetBase: appBase.href,
          },
        )})
        const userScript = ${scriptString(script)}
        if (userScript.trim()) {
          const controller = new AbortController()
          const on = (eventName, handler) =>
            preview.addEventListener(eventName, handler, { signal: controller.signal })
          const log = (...args) => console.log('[MDE]', ...args)
          new Function(
            'preview',
            'root',
            'on',
            'log',
            'signal',
            'mdeAlert',
            'mdeConfirm',
            'mdePrompt',
            userScript,
          )(preview, root, on, log, controller.signal, mdeAlert, mdeConfirm, mdePrompt)
        }
        preview.dataset.mdeReady = ''
      } catch (error) {
        const preview = document.querySelector('#document')
        if (!preview.firstElementChild)
          preview.textContent = 'Unable to open this exported document.'
        throw error
      } finally {
        if (runtimeUrl) URL.revokeObjectURL(runtimeUrl)
      }
    </script>
  </body>
</html>`
  return new Blob([html], { type: 'text/html;charset=utf-8' })
}

async function fetchExportFile(url) {
  const response = await fetch(url)
  if (!response.ok)
    throw new Error('Could not load HTML export asset: ' + url.pathname)
  return response.text()
}

async function fetchMediaAsset(url, type) {
  const response = await fetch(url)
  if (!response.ok)
    throw new Error('Could not load HTML export asset: ' + url.pathname)
  const blob = new Blob([await response.arrayBuffer()], { type })
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function scriptString(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

function hash(value) {
  let result = 2166136261
  for (let index = 0; index < value.length; index++)
    result = Math.imul(result ^ value.charCodeAt(index), 16777619)
  return (result >>> 0).toString(36)
}
