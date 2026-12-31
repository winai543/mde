import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { documentPaths } from './playground/documents.js'

function serveMarkdownReader(server) {
  server.middlewares.use((request, response, next) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return next()

    if (!request.headers.accept?.includes('text/html')) return next()

    const base = new URL(server.config.base, 'http://localhost')
    const url = new URL(request.url, base.origin)
    if (!url.pathname.startsWith(base.pathname)) return next()

    const path = url.pathname.slice(base.pathname.length)
    if (documentPaths.includes(path) && !url.search) {
      const reader = new URL('reader.html', base)
      reader.searchParams.set('doc', path)
      request.url = reader.pathname + reader.search
    }
    next()
  })
}

export default defineConfig({
  optimizeDeps: { include: ['htmlparser2', 'jsbarcode', 'mjml-browser', 'qrcode'] },
  plugins: [
    {
      name: 'mde-document-reader',
      configureServer: serveMarkdownReader,
      configurePreviewServer: serveMarkdownReader,
    },
  ],
  build: {
    rollupOptions: {
      input: {
        playground: fileURLToPath(new URL('./index.html', import.meta.url)),
        reader: fileURLToPath(new URL('./reader.html', import.meta.url)),
        docs: fileURLToPath(new URL('./docs/index.html', import.meta.url)),
      },
    },
  },
})
