import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))

await build({
  configFile: false,
  root,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir: join(root, 'public', 'export-assets'),
    emptyOutDir: true,
    lib: {
      entry: join(root, 'playground', 'engines.js'),
      formats: ['es'],
      fileName: 'mde',
      cssFileName: 'mde',
    },
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
