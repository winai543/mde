import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { exportFeatures } from '../playground/export-features.js'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const directory = join(root, 'public', 'export-assets')
const features = Object.entries(exportFeatures)
const importNames = new Map(
  features.map(([name, { importId }]) => [importId, name]),
)

await mkdir(directory, { recursive: true })

for (const [name, entry] of [
  ['mde', './playground/engines.js'],
  ...features.map(([name, { entry }]) => [name, entry]),
]) {
  const [{ output }] = await build({
    configFile: false,
    root,
    publicDir: false,
    logLevel: 'warn',
    plugins: [
      {
        name: 'offline-export',
        enforce: 'pre',
        resolveId(id) {
          if (id === 'virtual:offline-entry') return '\0' + id
          if (name !== 'mde' || !importNames.has(id)) return
          return { id: 'mde-export/' + importNames.get(id), external: true }
        },
        load(id) {
          if (id === '\0virtual:offline-entry')
            return `export ${name === 'mde' ? '*' : '{ default }'} from ${JSON.stringify(entry.startsWith('.') ? join(root, entry) : entry)}`
          if (name === 'math' && id.endsWith('/katex/dist/katex.min.css')) {
            return readFile(id, 'utf8').then((css) =>
              css.replace(/,url\([^)]*\) format\("(?:woff|truetype)"\)/g, ''),
            )
          }
        },
      },
    ],
    build: {
      write: false,
      lib: { entry: 'virtual:offline-entry', formats: ['es'], fileName: name },
      cssCodeSplit: false,
      rollupOptions: {
        input: 'virtual:offline-entry',
        output: { inlineDynamicImports: true },
      },
    },
  })
  const script = output.find((file) => file.type === 'chunk').code
  const styles = output
    .filter((file) => file.fileName.endsWith('.css'))
    .map((file) => file.source)
    .join('\n')
  const packed = gzipSync(JSON.stringify({ script, styles }), { level: 9 })
  await writeFile(join(directory, name + '.pack'), packed.toString('base64'))
}
await Promise.all(
  ['mde.js', 'mde.css'].map((file) =>
    rm(join(directory, file), { force: true }),
  ),
)
