import { uiTag, localId } from './html.js'
import { component, directive, emitUiEvent } from './component.js'
import { controlStyles } from './form-controls.css.js'
import { galleryPlugin } from './media-gallery.js'

const mediaBases = new WeakMap()
const mediaTags = ['audio', 'video', 'picture', 'embed', 'file']
  .map((name) => 'mde-ui-' + name + ', .mde-ui-' + name)
  .join(', ')
const booleanOption = { values: ['true', 'false'] }
const sourceOption = { required: true }
const dataMedia = {
  audio: /^data:audio\/(?:mpeg|ogg|wav|mp4|webm|flac|aac);base64,/i,
  video: /^data:video\/(?:mp4|webm|ogg);base64,/i,
  picture: /^data:image\/(?:png|jpeg|gif|webp|avif|svg\+xml)(?:;base64)?,/i,
  track: /^data:text\/vtt(?:;charset=utf-8)?;base64,/i,
  file: /^data:(?:application\/pdf|text\/vtt)(?:;charset=utf-8)?;base64,/i,
}

const mediaStyles = `
  ${controlStyles}
  :host {
    --media-line: var(--mde-border, #dedee7);
    --media-surface: var(--mde-panel, Canvas);
    --media-inset: color-mix(in srgb, var(--media-surface) 88%, var(--mde-accent, #7047e9));
    display: block;
    min-inline-size: 0;
    margin-block: 1.1em;
  }
  .media-card {
    display: grid;
    gap: .75em;
    padding: clamp(.65rem, 2vw, 1rem);
    border: 1px solid var(--media-line);
    border-radius: .85em;
    background: var(--media-surface);
  }
  figure { display: grid; gap: .75em; min-inline-size: 0; margin: 0; }
  .media-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: .5em .9em;
    min-inline-size: 0;
  }
  .title {
    flex: 1 1 12ch;
    min-inline-size: 0;
    margin: 0;
    color: var(--mde-heading, inherit);
    font-weight: 650;
    line-height: 1.4;
  }
  .content { min-inline-size: 0; }
  audio, video, picture, img, iframe { display: block; max-inline-size: 100%; }
  audio, video, iframe { inline-size: 100%; }
  :host(mde-ui-audio) .content {
    padding: .35em;
    border-radius: .65em;
    background: var(--media-inset);
  }
  video {
    max-block-size: min(60vh, 28rem);
    border-radius: .6em;
    background: #101017;
    object-fit: contain;
  }
  picture {
    display: grid;
    justify-items: center;
    border-radius: .6em;
    background: var(--media-inset);
  }
  img {
    block-size: auto;
    max-block-size: var(--mde-gallery-image-limit, min(65vh, 32rem));
    border-radius: .55em;
    object-fit: contain;
  }
  iframe {
    box-sizing: border-box;
    min-block-size: 8.5rem;
    max-block-size: max(12rem, 70vh);
    border: 1px solid var(--media-line);
    border-radius: .6em;
    background: var(--media-inset);
  }
  figcaption, .status {
    margin: 0;
    color: var(--mde-muted, inherit);
    font-size: .9em;
    line-height: 1.55;
    overflow-wrap: anywhere;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .4em;
    max-inline-size: 100%;
    min-inline-size: 0;
  }
  .actions a, .embed-toggle {
    display: inline-flex;
    box-sizing: border-box;
    align-items: center;
    min-block-size: 2.75rem;
    min-inline-size: 0;
    padding: .4em .7em;
    border: 1px solid var(--media-line);
    border-radius: .5em;
    background: var(--media-surface);
    color: var(--mde-heading, inherit);
    font-size: .875em;
    font-weight: 600;
    line-height: 1.35;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .actions a:hover, .embed-toggle:hover { background: var(--media-inset); }
  .actions a:focus-visible { outline: 2px solid var(--mde-accent, #7047e9); outline-offset: 2px; }
  .actions a[download], .embed-toggle[aria-expanded=false] {
    color: var(--mde-accent, #7047e9);
    background: var(--mde-tint, var(--media-inset));
  }
  :host(mde-ui-file) .media-card {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 1em;
  }
  :host(mde-ui-file) figure { flex: 1 1 10rem; gap: .15em; }
  :host(mde-ui-file) :is(.status, .media-body) { flex-basis: 100%; }
  :host([data-mde-gallery-slide]) { margin: 0; }
  :host([data-mde-gallery-slide]) .media-card { padding: 0; border: 0; background: transparent; }
  :host([data-mde-gallery-slide]) :is(picture, img) { background: transparent; }
  :host([data-mde-gallery-slide]) figcaption { text-align: center; }
  .media-body { padding-block-start: .65em; border-block-start: 1px solid var(--media-line); }
  .status:empty, .actions:empty, .content:empty,
  .media-header:not(:has(.title:not([hidden]), .actions:not(:empty))),
  :is(.title, figcaption, .media-body)[hidden] { display: none; }
  ::slotted(mde-paragraph) { margin-block: .35em !important; }
  ::slotted(:is(mde-ui-source, mde-ui-track)) { display: none; }
`

const playbackOptions = {
  id: {},
  src: {},
  type: {},
  title: {},
  caption: {},
  lang: {},
  preload: { values: ['none', 'metadata', 'auto'] },
  autoplay: booleanOption,
  muted: booleanOption,
  loop: booleanOption,
  crossorigin: { values: ['anonymous', 'use-credentials'] },
}

function createMediaRoot(root, host, title) {
  root.innerHTML = `<style>${mediaStyles}</style>
    <div class="media-card">
      <figure>
        <div class="media-header">
          <p class="title"></p>
          <div class="actions"></div>
        </div>
        <div class="content"></div>
        <figcaption></figcaption>
      </figure>
      <p class="status" role="status"></p>
      <div class="media-body" hidden><slot></slot></div>
    </div>`
  const heading = root.querySelector('.title')
  heading.textContent = title || ''
  heading.hidden = !title
  const caption = root.querySelector('figcaption')
  caption.textContent = host.dataset.caption || ''
  caption.hidden = !caption.textContent
  if (uiTag(host) === 'mde-ui-file')
    root.querySelector('figure').after(root.querySelector('.actions'))
  const slot = root.querySelector('slot')
  const updateBody = () => {
    slot.parentElement.hidden = !(
      root.host ? slot.assignedNodes() : Array.from(host.childNodes)
    ).some((node) =>
      node.nodeType === Node.ELEMENT_NODE
        ? !node.matches('mde-ui-source, mde-ui-track, [hidden]')
        : node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
    )
  }
  slot.addEventListener('slotchange', updateBody)
  updateBody()
  if (host.dataset.lang) host.lang = host.dataset.lang
}

function messagesFor(host) {
  const lang =
    host.dataset.lang ||
    host.closest('[lang]')?.lang ||
    host.ownerDocument.documentElement.lang
  return lang?.toLowerCase().split('-')[0] === 'th'
    ? {
        open: 'เปิดไฟล์',
        view: 'เปิดในแท็บใหม่',
        download: 'ดาวน์โหลด',
        load: 'เปิดสื่อที่ฝัง',
        unload: 'ปิดสื่อที่ฝัง',
        failed: 'เปิดสื่อไม่ได้',
        missing: 'ไม่พบ URL สื่อที่รองรับ',
        unsupported: 'เบราว์เซอร์นี้ไม่รองรับสื่อ',
      }
    : {
        open: 'Open file',
        view: 'Open in a new tab',
        download: 'Download',
        load: 'Load embed',
        unload: 'Close embed',
        failed: 'Could not load the media.',
        missing: 'No supported media URL was supplied.',
        unsupported: 'This browser does not support this media.',
      }
}

function mediaUrl(host, value, kind) {
  if (!value?.trim()) return null
  try {
    const doc = host.ownerDocument
    const url = new URL(value, mediaBases.get(host) || doc.baseURI)
    if (url.username || url.password) return null
    if (['http:', 'https:'].includes(url.protocol)) return url.href
    if (kind === 'embed') return null
    if (url.protocol === 'file:' && doc.location?.protocol === 'file:')
      return url.href
    if (dataMedia[kind]?.test(url.href)) return url.href
  } catch {
    // Invalid URLs are rendered with the missing-media message.
  }
  return null
}

function addLink(root, href, label, download) {
  const link = root.ownerDocument.createElement('a')
  link.href = href
  link.textContent = label
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  if (download !== undefined) link.download = download
  root.querySelector('.actions').append(link)
  return link
}

function report(host, kind, action, src, player) {
  const detail = { id: host.dataset.id ?? '', kind, action, src }
  if (player) detail.currentTime = player.currentTime
  emitUiEvent(host, 'mde-media-action', detail)
}

function playback(kind) {
  return class extends HTMLElement {
    #player

    connectedCallback() {
      if (this.shadowRoot) return
      this.#player = this.constructor.initialize(
        this,
        this.attachShadow({ mode: 'open' }),
      )
    }

    static initialize(host, root, signal) {
      const doc = host.ownerDocument
      const messages = messagesFor(host)
      const settings = host.dataset
      createMediaRoot(root, host, settings.title)
      const status = root.querySelector('.status')
      const sources = Array.from(host.children)
        .filter((child) => uiTag(child) === 'mde-ui-source')
        .map((child) => ({
          src: mediaUrl(host, child.dataset.src, kind),
          type: child.dataset.type,
        }))
      sources.push({
        src: mediaUrl(host, settings.src, kind),
        type: settings.type,
      })
      const playable = sources.filter(({ src }) => src)
      if (!playable.length) {
        status.textContent = messages.missing
        return
      }

      const player = doc.createElement(kind)
      player.controls = true
      player.preload = settings.preload || 'metadata'
      player.autoplay = settings.autoplay === 'true'
      player.defaultMuted = player.muted = settings.muted === 'true'
      player.loop = settings.loop === 'true'
      player.setAttribute(
        'aria-label',
        settings.title ||
          settings.caption ||
          (kind === 'audio' ? 'Audio' : 'Video'),
      )
      if (['anonymous', 'use-credentials'].includes(settings.crossorigin))
        player.crossOrigin = settings.crossorigin
      if (kind === 'video') {
        player.playsInline = true
        const poster = mediaUrl(host, settings.poster, 'picture')
        if (poster) player.poster = poster
      }
      player.append(doc.createTextNode(messages.unsupported))

      const activeSrc = () => player.currentSrc || playable[0].src
      let failed = false
      const fail = () => {
        if (failed) return
        failed = true
        status.textContent = messages.failed
        report(host, kind, 'error', activeSrc(), player)
      }
      const failedSources = new Set()
      for (const { src, type } of playable) {
        const source = doc.createElement('source')
        source.src = src
        if (type) source.type = type
        source.addEventListener('error', () => {
          failedSources.add(source)
          if (failedSources.size === playable.length) fail()
        })
        player.append(source)
      }
      for (const descriptor of host.children) {
        if (uiTag(descriptor) !== 'mde-ui-track') continue
        const trackSrc = mediaUrl(host, descriptor.dataset.src, 'track')
        if (!trackSrc) continue
        const track = doc.createElement('track')
        track.kind = descriptor.dataset.kind || 'captions'
        track.label =
          descriptor.dataset.label || descriptor.dataset.srclang || track.kind
        track.srclang = descriptor.dataset.srclang || ''
        track.default = descriptor.dataset.default === 'true'
        track.src = trackSrc
        player.append(track)
      }

      const fallback = playable[0].src
      const directLink = fallback.startsWith('data:')
        ? undefined
        : addLink(root, fallback, messages.open)
      player.addEventListener('loadedmetadata', () => {
        failed = false
        failedSources.clear()
        status.textContent = ''
        if (directLink && !activeSrc().startsWith('data:'))
          directLink.href = activeSrc()
        report(host, kind, 'ready', activeSrc(), player)
      })
      player.addEventListener('error', fail)
      for (const action of ['play', 'pause', 'ended']) {
        player.addEventListener(action, () => {
          if (host.isConnected) report(host, kind, action, activeSrc(), player)
        })
      }
      root.querySelector('.content').append(player)
      signal?.addEventListener('abort', () => player.pause(), { once: true })
      return player
    }

    disconnectedCallback() {
      this.#player?.pause()
    }
  }
}

const Picture = component('', (root, host) => {
  const { dataset, ownerDocument: doc } = host
  createMediaRoot(root, host, dataset.title)
  const status = root.querySelector('.status')
  const messages = messagesFor(host)
  const src = mediaUrl(host, dataset.src, 'picture')
  if (!src) {
    status.textContent = messages.missing
    return
  }

  const picture = doc.createElement('picture')
  for (const descriptor of host.children) {
    if (uiTag(descriptor) !== 'mde-ui-source') continue
    const candidate = mediaUrl(host, descriptor.dataset.src, 'picture')
    if (!candidate) continue
    const source = doc.createElement('source')
    source.srcset = candidate
    if (descriptor.dataset.type) source.type = descriptor.dataset.type
    if (descriptor.dataset.media) source.media = descriptor.dataset.media
    picture.append(source)
  }
  const image = doc.createElement('img')
  image.loading = dataset.loading === 'eager' ? 'eager' : 'lazy'
  image.decoding = 'async'
  image.alt = dataset.alt ?? dataset.title ?? ''
  for (const name of ['width', 'height']) {
    if (/^[1-9]\d{0,4}$/.test(dataset[name] ?? ''))
      image.setAttribute(name, dataset[name])
  }
  image.addEventListener('load', () => {
    status.textContent = ''
    report(host, 'picture', 'ready', image.currentSrc || src)
  })
  image.addEventListener('error', () => {
    status.textContent = messages.failed
    report(host, 'picture', 'error', image.currentSrc || src)
  })
  image.src = src
  picture.append(image)
  root.querySelector('.content').append(picture)
})

function embedSource(host, linkUrl) {
  const url = new URL(linkUrl)
  switch (host.dataset.provider) {
    case 'youtube': {
      const short = url.hostname === 'youtu.be' && url.pathname.slice(1)
      const youtube = [
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'www.youtube-nocookie.com',
      ].includes(url.hostname)
      const id =
        short ||
        (youtube &&
          (url.pathname === '/watch'
            ? url.searchParams.get('v')
            : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]))
      return id && /^[\w-]{11}$/.test(id)
        ? 'https://www.youtube-nocookie.com/embed/' + id
        : null
    }
    case 'vimeo': {
      const vimeo = ['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(
        url.hostname,
      )
      const id = vimeo && url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1]
      if (!id) return null
      const player = new URL('https://player.vimeo.com/video/' + id)
      const hash = url.searchParams.get('h')
      if (hash) player.searchParams.set('h', hash)
      return player.href
    }
    default:
      return url.href
  }
}

class Embed extends HTMLElement {
  #open
  #close

  connectedCallback() {
    if (this.shadowRoot) {
      if (this.dataset.open === 'true') this.#open?.()
      return
    }
    const controls = Embed.initialize(this, this.attachShadow({ mode: 'open' }))
    this.#open = controls?.open
    this.#close = controls?.close
  }

  static initialize(host, root, signal) {
    const doc = host.ownerDocument
    const settings = host.dataset
    const messages = messagesFor(host)
    createMediaRoot(root, host, settings.title)
    const href = mediaUrl(host, settings.src, 'embed')
    const src = href && embedSource(host, href)
    if (!src) {
      root.querySelector('.status').textContent = messages.missing
      return
    }
    addLink(root, href, messages.view)
    const content = root.querySelector('.content')
    const toggle = doc.createElement('button')
    toggle.type = 'button'
    toggle.className = 'embed-toggle'
    toggle.textContent = settings.loadLabel || messages.load
    toggle.setAttribute('aria-expanded', 'false')
    content.id = localId(root, 'frame')
    toggle.setAttribute('aria-controls', content.id)
    root.querySelector('.actions').prepend(toggle)

    let frame
    const close = () => {
      frame?.remove()
      frame = undefined
      toggle.textContent = settings.loadLabel || messages.load
      toggle.setAttribute('aria-expanded', 'false')
    }
    const open = () => {
      if (frame) return
      frame = doc.createElement('iframe')
      frame.title = settings.title || 'Embedded media'
      const providerVideo =
        settings.provider === 'youtube' || settings.provider === 'vimeo'
      const crossOrigin = new URL(src).origin !== doc.location?.origin
      frame.setAttribute(
        'sandbox',
        providerVideo && crossOrigin
          ? 'allow-scripts allow-presentation allow-same-origin'
          : 'allow-scripts allow-presentation',
      )
      frame.setAttribute(
        'allow',
        'fullscreen; encrypted-media; picture-in-picture',
      )
      frame.allowFullscreen = true
      // Some video providers require the embedding origin to play.
      frame.referrerPolicy = providerVideo
        ? 'strict-origin-when-cross-origin'
        : 'no-referrer'
      const ratio = settings.ratio?.match(/^([1-9]\d{0,2}):([1-9]\d{0,2})$/)
      frame.style.aspectRatio = ratio ? ratio[1] + ' / ' + ratio[2] : '16 / 9'
      frame.src = src
      content.append(frame)
      toggle.textContent = settings.closeLabel || messages.unload
      toggle.setAttribute('aria-expanded', 'true')
      report(host, 'embed', 'load', src)
    }
    toggle.addEventListener('click', () => {
      if (frame) {
        close()
        report(host, 'embed', 'unload', src)
      } else open()
    })
    if (settings.open === 'true') open()
    signal?.addEventListener('abort', close, { once: true })
    return { open, close }
  }

  disconnectedCallback() {
    this.#close?.()
  }
}

const File = component('', (root, host) => {
  createMediaRoot(root, host, host.dataset.title)
  const messages = messagesFor(host)
  const href = mediaUrl(host, host.dataset.src, 'file')
  if (!href) {
    root.querySelector('.status').textContent = messages.missing
    return
  }
  if (!href.startsWith('data:'))
    addLink(root, href, host.dataset.openLabel || messages.open)
  if (host.dataset.download !== undefined && host.dataset.download !== 'false')
    addLink(
      root,
      href,
      host.dataset.downloadLabel || messages.download,
      host.dataset.download === 'true' ? '' : host.dataset.download,
    )
})

const mediaDirectives = [
  directive('audio', playback('audio'), playbackOptions),
  directive('video', playback('video'), { ...playbackOptions, poster: {} }),
  directive('picture', Picture, {
    id: {},
    src: sourceOption,
    alt: {},
    title: {},
    caption: {},
    lang: {},
    width: {},
    height: {},
    loading: { values: ['lazy', 'eager'] },
  }),
  directive('source', class extends HTMLElement {}, {
    src: sourceOption,
    type: {},
    media: {},
  }),
  directive('track', class extends HTMLElement {}, {
    src: sourceOption,
    srclang: {},
    label: {},
    default: booleanOption,
    kind: {
      values: ['captions', 'subtitles', 'descriptions', 'chapters', 'metadata'],
    },
  }),
  directive('embed', Embed, {
    id: {},
    src: sourceOption,
    title: { required: true },
    caption: {},
    lang: {},
    ratio: {},
    provider: { values: ['youtube', 'vimeo', 'iframe'] },
    open: booleanOption,
    'load-label': {},
    'close-label': {},
  }),
  directive('file', File, {
    src: sourceOption,
    title: { required: true },
    caption: {},
    lang: {},
    download: {},
    'open-label': {},
    'download-label': {},
  }),
  galleryPlugin,
]

export const mediaPlugin = {
  name: 'mde-ui-media',
  setup(context) {
    for (const plugin of mediaDirectives) plugin.setup(context)
    context.afterRender(({ root, assetBase }) => {
      if (assetBase)
        for (const host of root.querySelectorAll(mediaTags))
          mediaBases.set(host, assetBase)
    })
    context.markdown.core.ruler.push(
      'mde_media_structure',
      ({ tokens, env }) => {
        const blocks = []
        const parents = {
          source: ['audio', 'video', 'picture'],
          track: ['audio', 'video'],
        }
        const diagnostics = (env.diagnostics ??= [])
        for (const token of tokens) {
          if (token.type === 'mde_directive_close') blocks.pop()
          if (token.type !== 'mde_directive_open') continue
          const { name } = token.meta
          const allowed = Object.hasOwn(parents, name) ? parents[name] : null
          const parent = blocks.at(-1)
          if (
            allowed &&
            (!allowed.includes(parent?.meta.name) ||
              token.level !== parent.level + 1)
          ) {
            diagnostics.push({
              directive: name,
              code: 'invalid-parent',
              line: token.map[0] + 1,
              message: `Place “${name}” directly inside ${allowed.map((item) => `“${item}”`).join(', ')}.`,
            })
          }
          blocks.push(token)
        }
      },
    )
  },
}
