import { createEngine } from './index.js'
import { emitMdeEvent } from './events.js'
import './viewer.css'

const themes = ['light', 'dark', 'ocean']
let viewerCount = 0

export class MdeViewer extends HTMLElement {
  static observedAttributes = [
    'src',
    'ui',
    'theme',
    'renderer',
    'anchor-prefix',
    'task-storage-key',
    'allow-form-requests',
    'allow-dataset-requests',
  ]

  #markdown
  #output
  #sourceObserver = new MutationObserver(() => this.#scheduleRender())
  #scheduled = false
  #version = 0
  #request
  #engines = new Map()
  #activeEngine
  #defaultPrefix = 'mde-viewer-' + ++viewerCount + '-'

  /** A string overrides both src and inline Markdown. Null restores HTML configuration. */
  get markdown() {
    return this.#markdown ?? null
  }

  set markdown(value) {
    this.#markdown = value == null ? undefined : String(value)
    this.#scheduleRender()
  }

  connectedCallback() {
    if (!this.#output) {
      this.#output = this.ownerDocument.createElement('div')
      this.append(this.#output)
    }
    if (Object.hasOwn(this, 'markdown')) {
      const value = this.markdown
      delete this.markdown
      this.markdown = value
    }
    this.#sourceObserver.observe(this, { childList: true })
    this.#scheduleRender()
  }

  disconnectedCallback() {
    this.#sourceObserver.disconnect()
    this.#activeEngine?.unmount(this.#output)
    this.#version++
    this.#cancelRequest()
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return
    this.#scheduleRender()
  }

  #scheduleRender() {
    this.#version++
    if (!this.isConnected || this.#scheduled) return

    this.#scheduled = true
    queueMicrotask(() => {
      this.#scheduled = false
      if (this.isConnected) this.#render(this.#version)
    })
  }

  async #render(version) {
    this.setAttribute('aria-busy', 'true')

    try {
      const [{ markdown, url }, engine] = await Promise.all([
        this.#loadSource(),
        this.#getEngine(),
      ])
      if (this.#version !== version) return

      const theme = this.getAttribute('theme')
      const env = {}
      const anchorPrefix =
        this.getAttribute('anchor-prefix') ?? this.#defaultPrefix
      const root = engine.render(markdown, this.#output, {
        renderer: this.getAttribute('renderer') ?? 'web-component',
        theme: themes.includes(theme) ? theme : undefined,
        anchorPrefix,
        taskStorageKey: this.getAttribute('task-storage-key') ?? '',
        allowFormRequests: this.hasAttribute('allow-form-requests'),
        allowDatasetRequests: this.hasAttribute('allow-dataset-requests'),
        assetBase: url,
        env,
      })
      this.#activeEngine = engine
      this.setAttribute('aria-busy', 'false')
      emitMdeEvent(this, 'mde-render', { root, env })
    } catch (error) {
      if (this.#version !== version) return

      const status = this.ownerDocument.createElement('p')
      status.setAttribute('role', 'status')
      status.textContent = 'Unable to render Markdown.'
      this.#activeEngine?.unmount(this.#output)
      this.#output.replaceChildren(status)
      this.setAttribute('aria-busy', 'false')
      emitMdeEvent(this, 'mde-error', { error })
    }
  }

  async #getEngine() {
    const ui = this.hasAttribute('ui')
    const renderer = this.getAttribute('renderer') ?? 'web-component'
    const key = String(ui) + '/' + renderer
    if (this.#engines.has(key)) return this.#engines.get(key)
    const engine = createEngine().use({
      name: 'viewer-assets',
      setup({ afterRender }) {
        afterRender(({ root, assetBase }) => {
          if (assetBase) resolveAssetUrls(root, assetBase)
        })
      },
    })
    if (renderer === 'html') engine.use((await import('./html-renderer.js')).htmlRenderer)
    if (renderer === 'tailwind')
      engine.use((await import('./tailwind-renderer.js')).tailwindRenderer)
    if (ui) engine.use((await import('../ui/index.js')).mdeUI)
    this.#engines.set(key, engine)
    return engine
  }

  async #loadSource() {
    const src = this.getAttribute('src')?.trim()
    if (this.#markdown !== undefined || !src) {
      this.#cancelRequest()
      return {
        markdown:
          this.#markdown ??
          this.querySelector(':scope > script[type="text/markdown"]')
            ?.textContent ??
          '',
      }
    }

    const url = new URL(src, this.baseURI)
    if (url.protocol !== 'https:' && url.protocol !== 'http:')
      throw new TypeError('Markdown src must use HTTP or HTTPS')
    if (this.#request?.url !== url.href) {
      this.#cancelRequest()
      const controller = new AbortController()
      const request = {
        url: url.href,
        controller,
        source: fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'text/markdown, text/plain' },
        }).then(async (response) => {
          if (
            !response.ok ||
            /^(?:text\/html|application\/xhtml\+xml)\b/i.test(
              response.headers.get('content-type') ?? '',
            )
          )
            throw new Error('Markdown request failed: ' + response.status)
          return {
            markdown: await response.text(),
            url: response.url || url.href,
          }
        }),
      }
      this.#request = request
      request.source.catch(() => {
        if (this.#request === request) this.#request = undefined
      })
    }
    return this.#request.source
  }

  #cancelRequest() {
    this.#request?.controller.abort()
    this.#request = undefined
  }
}

function resolveAssetUrls(root, baseUrl) {
  for (const element of root.querySelectorAll('a[href], img[src]')) {
    const attribute = element.localName === 'a' ? 'href' : 'src'
    const value = element.getAttribute(attribute)
    if (value.startsWith('#') || !URL.canParse(value, baseUrl)) continue

    const url = new URL(value, baseUrl)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') continue

    element.setAttribute(attribute, url.href)
    if (
      element.localName === 'a' &&
      url.origin !== element.ownerDocument.location?.origin
    ) {
      element.target = '_blank'
      element.relList.add('noopener', 'noreferrer')
    }
  }
}

if (!customElements.get('mde-viewer'))
  customElements.define('mde-viewer', MdeViewer)
