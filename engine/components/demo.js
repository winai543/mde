import {
  createElement,
  AppWindow,
  CodeXml,
  Monitor,
  Play,
  RotateCcw,
  Smartphone,
  Square,
  Tablet,
} from 'lucide'
import { createButton, defineComponent } from './shared.js'
import { emitMdeEvent } from '../events.js'

let nextDemo = 0
const sandboxPolicy =
  "default-src 'none'; script-src 'unsafe-inline'; script-src-attr 'none'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"

defineComponent(
  'demo',
  (host, shadowRoot) => {
    const codeBlocks = host.querySelectorAll(':scope > mde-code-block, :scope > .mde-code-block')
    const codeBlock = codeBlocks[0]
    const code = codeBlock?.querySelector('code')
    const language = codeBlock?.getAttribute('lang')?.toLowerCase()
    const title = host.dataset.title || 'Interactive code demo'
    const canRun = host
      .closest('mde-document, article.mde-document')
      ?.hasAttribute('data-allow-demos')

    const template = document.createElement('template')
    template.innerHTML = `
      <header class="header">
        <div class="identity"><span class="icon"></span><strong></strong></div>
        <div class="views" role="group" aria-label="Demo view"></div>
      </header>
      <slot></slot>
      <div class="preview" id="demo-preview">
        <div class="welcome">
          <span class="welcome-icon"></span>
          <div class="start"></div>
          <p>Runs in an isolated preview.</p>
        </div>
        <div class="running" hidden>
          <div class="toolbar">
            <div class="sizes" role="group" aria-label="Preview width"></div>
            <div class="actions"></div>
          </div>
          <div class="stage"></div>
        </div>
      </div>
      <div class="source" id="demo-source" hidden><slot name="source"></slot></div>
      <span class="status" role="status"></span>`

    const ui = template.content
    const find = (selector) => ui.querySelector(selector)
    find('.identity strong').textContent = title
    find('.icon').append(decorativeIcon(AppWindow))
    const header = find('.header')
    const views = find('.views')
    const preview = find('.preview')
    const sourcePanel = find('.source')
    if (!shadowRoot.host) {
      const id = ++nextDemo
      preview.id += '-' + id
      sourcePanel.id += '-' + id
    }

    if (
      !canRun ||
      codeBlocks.length !== 1 ||
      !code ||
      !['html', 'js', 'javascript'].includes(language)
    ) {
      views.remove()
      const notice = document.createElement('p')
      notice.className = 'notice'
      notice.textContent = canRun
        ? 'Add one HTML or JavaScript code fence directly inside this demo.'
        : 'Demo execution is disabled in this document.'
      shadowRoot.prepend(header, notice)
      return
    }

    const welcome = find('.welcome')
    const running = find('.running')
    const stage = find('.stage')
    const status = find('.status')
    const sandboxHtml = makeDemoDocument(code.textContent, language)
    let frame
    let currentView
    let currentWidth = '100%'
    const report = (action, detail = {}) =>
      emitMdeEvent(host, 'mde-demo-action', { title, action, ...detail })

    const previewButton = createButton(
      'Preview',
      AppWindow,
      () => showView(true),
      true,
    )
    const codeButton = createButton(
      'Code',
      CodeXml,
      () => showView(false),
      true,
    )
    previewButton.setAttribute('aria-controls', preview.id)
    codeButton.setAttribute('aria-controls', sourcePanel.id)
    views.append(previewButton, codeButton)

    function showView(showPreview) {
      const view = showPreview ? 'preview' : 'code'
      const changed = currentView && currentView !== view
      currentView = view
      previewButton.setAttribute('aria-pressed', String(showPreview))
      codeButton.setAttribute('aria-pressed', String(!showPreview))
      preview.hidden = !showPreview
      sourcePanel.hidden = showPreview
      if (changed) report('view', { view })
    }

    const start = createButton(
      'Run demo',
      Play,
      () => {
        frame = document.createElement('iframe')
        frame.title = title
        frame.setAttribute('sandbox', 'allow-scripts')
        frame.referrerPolicy = 'no-referrer'
        frame.srcdoc = sandboxHtml
        stage.append(frame)
        running.hidden = false
        welcome.hidden = true
        restart.focus({ preventScroll: true })
        status.textContent = 'Preview opened: ' + title
        report('run')
      },
      true,
    )
    start.className = 'primary'
    find('.welcome-icon').append(decorativeIcon(Play))
    find('.start').append(start)

    const restart = createButton(
      'Run again',
      RotateCcw,
      () => {
        frame.srcdoc = sandboxHtml
        status.textContent = 'Preview restarted: ' + title
        report('restart')
      },
      true,
    )
    const stop = createButton(
      'Clear preview',
      Square,
      () => {
        frame.remove()
        frame = undefined
        welcome.hidden = false
        running.hidden = true
        start.focus({ preventScroll: true })
        status.textContent = 'Preview cleared: ' + title
        report('stop')
      },
      true,
    )
    find('.actions').append(restart, stop)

    const sizes = [
      { label: 'Fit', icon: Monitor, width: '100%' },
      { label: 'Tablet', icon: Tablet, width: '768px' },
      { label: 'Phone', icon: Smartphone, width: '360px' },
    ]
    const sizeButtons = sizes.map(({ label, icon, width }) =>
      createButton(
        label,
        icon,
        ({ currentTarget }) => {
          stage.style.setProperty('--preview-width', width)
          for (const control of sizeButtons)
            control.setAttribute(
              'aria-pressed',
              String(control === currentTarget),
            )
          if (currentWidth !== width) {
            currentWidth = width
            report('resize', { width })
          }
        },
        true,
      ),
    )
    sizeButtons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === 0))
      button.title =
        index === 0
          ? 'Fit available width'
          : sizes[index].label + ' · up to ' + sizes[index].width
    })
    find('.sizes').append(...sizeButtons)

    codeBlock.slot = 'source'
    code.closest('pre')?.setAttribute('tabindex', '0')
    showView(true)
    shadowRoot.querySelector('slot').replaceWith(ui)
  },
  `
    :host {
      display: block;
      position: relative;
      --demo-accent: var(--mde-accent, #6543d4);
      --demo-panel: var(--mde-panel, #fff);
      --demo-border: var(--mde-border, #dddbe8);
      --demo-muted: var(--mde-muted, #646478);
      --demo-tint: var(--mde-tint, #f1eefb);
      margin-block: 1.25em;
      border: 1px solid var(--demo-border);
      border-radius: 14px;
      background: var(--demo-panel);
      overflow: hidden;
    }
    [hidden] { display: none !important; }
    .header, .toolbar, .identity, .views, .sizes, .actions {
      display: flex;
      align-items: center;
      gap: .375rem;
    }
    .header, .toolbar { flex-wrap: wrap; justify-content: space-between; padding: .65rem .8rem; }
    .header { border-block-end: 1px solid var(--demo-border); }
    .identity { gap: .55rem; min-width: 0; }
    .identity strong { font-size: .93em; line-height: 1.3; }
    .icon, .welcome-icon {
      display: grid;
      place-items: center;
      flex: none;
      color: var(--demo-accent);
      background: var(--demo-tint);
    }
    .icon { width: 2rem; height: 2rem; border-radius: 7px; }
    .views {
      gap: .125rem;
      padding: .175rem;
      border: 1px solid var(--demo-border);
      border-radius: 9px;
      background: var(--demo-tint);
    }
    button { color: inherit; min-height: 2rem; padding: .25rem .6rem; font-size: .82em; white-space: nowrap; }
    button:focus-visible { outline: 2px solid var(--demo-accent); outline-offset: 2px; }
    button[aria-pressed='true'] { background: var(--demo-panel); color: var(--demo-accent); }
    .views button[aria-pressed='true'] { box-shadow: 0 1px 3px #15122922; }
    .welcome {
      display: grid;
      justify-items: center;
      align-content: center;
      gap: .65rem;
      min-height: 12rem;
      padding: 1rem;
      text-align: center;
      background: radial-gradient(ellipse at 50% 12%, var(--demo-tint), transparent 70%), var(--demo-panel);
    }
    .welcome-icon { width: 3rem; height: 3rem; border: 1px solid var(--demo-border); border-radius: 13px; }
    .welcome-icon svg { width: 20px; height: 20px; }
    .welcome p, .notice { color: var(--demo-muted); font-size: .85em; }
    .notice { margin: .7rem .8rem; }
    .welcome p { margin: 0; }
    .primary {
      min-height: 2.45rem;
      padding-inline: .9rem;
      border-radius: 8px;
      color: #fff;
      background: #6543d4;
      font-weight: 650;
    }
    .primary:hover { background: #5032b8; color: #fff; }
    .toolbar { background: var(--demo-tint); border-block-end: 1px solid var(--demo-border); }
    .toolbar button { padding-inline: .45rem; }
    .stage { padding: clamp(.35rem, 2.5%, .8rem); background: var(--demo-tint); }
    iframe {
      display: block;
      box-sizing: border-box;
      width: var(--preview-width, 100%);
      max-width: 100%;
      height: var(--mde-demo-height, 27rem);
      margin-inline: auto;
      border: 1px solid var(--demo-border);
      border-radius: 9px;
      background: white;
    }
    .status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
)

function decorativeIcon(icon) {
  const svg = createElement(icon)
  svg.setAttribute('aria-hidden', 'true')
  return svg
}

function makeDemoDocument(source, language) {
  const content =
    language === 'html'
      ? source
      : `<script>${source.replace(/<\/script/gi, '<\\/script')}</script>`
  return (
    '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    sandboxPolicy +
    '"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    content
  )
}
