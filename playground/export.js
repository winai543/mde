const bundledMedia = {
  'lake.svg': 'image/svg+xml',
  'media/pulse.ogg': 'audio/ogg',
  'media/pulse.mp3': 'audio/mpeg',
  'media/preview.webm': 'video/webm',
  'media/preview.mp4': 'video/mp4',
  'media/preview.vtt': 'text/vtt',
  'brand/mde-ui.webp': 'image/webp',
}

export async function createHtmlExport(
  source,
  { title, theme, plugins, ui, allowDemos, script = '' },
) {
  const appBase = new URL(import.meta.env.BASE_URL, location.href)
  const [runtime, styles, assets] = await Promise.all([
    fetchExportFile(new URL('export-assets/mde.js', appBase)),
    fetchExportFile(new URL('export-assets/mde.css', appBase)),
    Promise.all(
      Object.entries(bundledMedia)
        .filter(([path]) => source.includes(path))
        .map(async ([path, type]) => [
          path,
          await fetchMediaAsset(new URL(path, appBase), type),
        ]),
    ),
  ])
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
      ${styles}
      html { ${pageColors[theme] ?? pageColors.light} }
      body { max-width: 860px; margin: 0 auto; padding: 32px 20px; }
      @media (max-width: 600px) { body { padding: 20px 14px; } }
    </style>
  </head>
  <body>
    <main id="document"></main>
    <script type="module">
      const runtime = new Blob([${scriptString(runtime)}], { type: 'text/javascript' })
      const runtimeUrl = URL.createObjectURL(runtime)
      try {
        const { ${factory}, mdeAlert, mdeConfirm, mdePrompt } = await import(runtimeUrl)
        const engine = ${factory}(${plugins ? scriptString({ ui }) : ''})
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
                for (const media of root.querySelectorAll('mde-ui-audio,mde-ui-video,mde-ui-picture,mde-ui-file,mde-ui-track,mde-ui-source')) {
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
            taskStorageKey,
            allowDemos,
            allowFormRequests: true,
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
      } finally {
        URL.revokeObjectURL(runtimeUrl)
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
