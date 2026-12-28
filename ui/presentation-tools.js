const consoleStyle = `
  :root { color-scheme: light dark; font: 16px/1.55 system-ui, sans-serif; }
  body { margin: 0; padding: clamp(1rem, 4vw, 2.2rem); background: Canvas; color: CanvasText; }
  main { width: min(100%, 54rem); margin: auto; }
  header, nav { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem .8rem; }
  header { justify-content: space-between; margin-block-end: 1rem; }
  h1, h2, p { margin: 0; overflow-wrap: anywhere; }
  h1 { font-size: 1.4rem; }
  h2 { font-size: 1.12rem; margin-block-end: .55rem; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr)); gap: .8rem; }
  section { border: 1px solid color-mix(in srgb, CanvasText 18%, Canvas); padding: 1rem; border-radius: .75rem; }
  .notes { margin-block: .8rem; white-space: pre-wrap; }
  button { padding: .55rem .8rem; font: inherit; border: 1px solid color-mix(in srgb, CanvasText 25%, Canvas); border-radius: .55rem; color: CanvasText; background: Canvas; cursor: pointer; }
  button:disabled { opacity: .48; cursor: default; }
  output { font-variant-numeric: tabular-nums; font-weight: 700; }
`

export function openPresenter(owner, { go, read }) {
  const popup = owner.defaultView.open(
    '',
    '_blank',
    'popup,width=740,height=620',
  )
  if (!popup) return null

  const doc = popup.document
  doc.title = 'Presenter view · MDE'
  doc.documentElement.lang = owner.documentElement.lang || 'en'
  const viewport = doc.createElement('meta')
  viewport.name = 'viewport'
  viewport.content = 'width=device-width, initial-scale=1'
  const style = doc.createElement('style')
  style.textContent = consoleStyle
  doc.head.append(viewport, style)
  const main = doc.createElement('main')
  main.innerHTML = `
    <header><h1>Presenter view</h1><output aria-label="Elapsed time">00:00</output></header>
    <div class="cards">
      <section><h2>Current slide</h2><p class="current" aria-live="polite"></p></section>
      <section><h2>Next slide</h2><p class="next"></p></section>
    </div>
    <section class="notes"><h2>Speaker notes</h2><p class="note"></p></section>
    <nav aria-label="Presentation controls">
      <button type="button" class="back">Previous</button>
      <button type="button" class="forward">Next</button>
      <button type="button" class="reset">Reset timer</button>
    </nav>
  `
  doc.body.replaceChildren(main)

  const back = main.querySelector('.back')
  const forward = main.querySelector('.forward')
  const output = main.querySelector('output')
  let started = Date.now()
  const updateTimer = () => {
    const seconds = Math.floor((Date.now() - started) / 1000)
    output.value = [Math.floor(seconds / 60), seconds % 60]
      .map((part) => String(part).padStart(2, '0'))
      .join(':')
  }
  back.onclick = () => go(-1)
  forward.onclick = () => go(1)
  main.querySelector('.reset').onclick = () => {
    started = Date.now()
    updateTimer()
  }
  main.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const direction = { ArrowLeft: -1, PageUp: -1, ArrowRight: 1, PageDown: 1 }[
      event.key
    ]
    if (!direction) return
    event.preventDefault()
    go(direction)
  }
  const tick = owner.defaultView.setInterval(() => {
    if (popup.closed) owner.defaultView.clearInterval(tick)
    else updateTimer()
  }, 1000)
  return {
    get closed() {
      return popup.closed
    },
    focus: () => popup.focus(),
    update() {
      if (popup.closed) return
      const state = read()
      main.querySelector('.current').textContent =
        `${state.index + 1} / ${state.total} · ${state.title}`
      main.querySelector('.next').textContent =
        state.next ?? 'End of presentation'
      main.querySelector('.note').textContent =
        state.notes || 'No speaker notes for this slide.'
      back.disabled = state.index === 0
      forward.disabled = state.index + 1 === state.total
    },
    close() {
      owner.defaultView.clearInterval(tick)
      if (!popup.closed) popup.close()
    },
  }
}

const printAttribute = 'data-mde-print-presentation'
const pendingPrints = new WeakMap()
const printRules = `
  @media print {
    [${printAttribute}="path"] > :not([${printAttribute}]) { display: none !important; }
    [${printAttribute}="path"], [${printAttribute}="target"] {
      display: block !important;
      position: static !important;
      box-sizing: border-box !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: none !important;
      height: auto !important;
      min-height: 0 !important;
      max-height: none !important;
      overflow: visible !important;
      margin: 0 !important;
      padding: 0 !important;
      background: transparent !important;
    }
  }
`

export function printDeck(host) {
  const doc = host.ownerDocument
  const win = doc.defaultView
  pendingPrints.get(doc)?.()
  const pageWidth = host.dataset.ratio === '4:3' ? 960 : 1280
  const roots = new Set([doc.head])
  const elements = []
  for (let element = host; element;) {
    elements.push(element)
    element.setAttribute(printAttribute, element === host ? 'target' : 'path')
    const parent = element.parentElement
    if (parent) {
      element = parent
    } else {
      const root = element.getRootNode()
      if (root !== doc && root.host) roots.add(root)
      element = root.host
    }
  }
  const styles = Array.from(roots, (root) => {
    const style = doc.createElement('style')
    style.textContent =
      (root === doc.head
        ? `@page { size: ${pageWidth}px 720px; margin: 0; }\n`
        : '') + printRules
    root.append(style)
    return style
  })
  function cleanup() {
    win.removeEventListener('afterprint', cleanup)
    for (const style of styles) style.remove()
    for (const element of elements) element.removeAttribute(printAttribute)
    pendingPrints.delete(doc)
  }
  pendingPrints.set(doc, cleanup)
  win.addEventListener('afterprint', cleanup, { once: true })
  try {
    win.print()
  } catch (error) {
    cleanup()
    throw error
  }
}
