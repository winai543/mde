import { updateDocumentLinks } from './playground/documents.js'
import {
  createEngine,
  createExampleEngine,
  createUIEngine,
  mdeAlert,
  mdeConfirm,
  mdePrompt,
} from './playground/engines.js'
import {
  exampleGroups,
  initialExample,
  javascriptExamples,
  markdownExamples,
} from './playground/examples.js'
import { setupExamplePicker } from './playground/example-picker.js'
import { createHtmlExport } from './playground/export.js'
import { EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers } from '@codemirror/view'
import { history, historyKeymap, defaultKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { javascript } from '@codemirror/lang-javascript'
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import {
  createElement,
  BookOpen,
  Moon,
  Sun,
  Waves,
  Download,
  Layers,
  ChevronDown,
  CodeXml,
  Columns2,
  Eye,
  RefreshCcw,
  Copy,
  Maximize,
  Minimize,
  X,
  FileText,
  FileCode2,
  RotateCcw,
} from 'lucide'

const baseUrl = new URL(import.meta.env.BASE_URL, location.href)
const select = (selector) => document.querySelector(selector)
const previewPane = select('#preview')
const uiCheckbox = select('#enable-ui')
const docsDialog = select('dialog')
const mascot = select('#mascot')
const tabMarkdown = select('#tab-markdown')
const tabJavascript = select('#tab-javascript')
const jsConsole = select('#js-console')
const jsConsoleCount = select('#js-console-count')
const jsConsoleLog = select('#js-console-log')
const jsError = select('#js-error')
const mascotUrl = (filename) => import.meta.env.BASE_URL + 'brand/' + filename

function prependIcon(selector, glyph) {
  select(selector).prepend(createElement(glyph))
}
for (const [selector, glyph] of Object.entries({
  '#docs': BookOpen,
  '#download': Download,
  '#downloadHtml': Download,
  '#example-trigger': Layers,
  '#sync': RefreshCcw,
  '#tab-markdown': FileText,
  '#tab-javascript': FileCode2,
  '#output b': Eye,
  '#copy': Copy,
  '#reset': RotateCcw,
  '#expand': Maximize,
  '#close': X,
}))
  prependIcon(selector, glyph)
select('#example-trigger').append(createElement(ChevronDown))
document
  .querySelectorAll('button[aria-label]')
  .forEach((button) => (button.title = button.ariaLabel))

let statusTimeout
function announceStatus(text) {
  const status = select('[role=status]')
  status.textContent = text
  clearTimeout(statusTimeout)
  statusTimeout = setTimeout(() => (status.textContent = ''), 2000)
}

const defaultEngine = createEngine()
const exampleEngine = createExampleEngine()
const uiEngine = createUIEngine()
const exampleUIEngine = createExampleEngine({ ui: true })
const drafts = new Map()
const jsDrafts = new Map()
const uiSettings = new Map()
let selectedExample = initialExample
let activeTab = 'markdown'
const usesExamplePlugins = () =>
  selectedExample === 'Plugins' || selectedExample === 'Plugin directives'

function updateUISetting() {
  const enabled = uiSettings.get(selectedExample) ?? true
  uiCheckbox.checked = enabled
  mascot.src = mascotUrl(enabled ? 'mde-ui.webp' : 'mde.webp')
  mascot.classList.toggle('mascot-ui', enabled)
}
updateUISetting()

const themes = ['light', 'dark', 'ocean']
let theme = themes[0]
function applyTheme() {
  const next = themes[(themes.indexOf(theme) + 1) % themes.length]
  document.body.dataset.theme = theme
  document.body.classList.toggle('dark', theme === 'dark')
  const button = select('#theme')
  button.replaceChildren(
    createElement({ light: Sun, dark: Moon, ocean: Waves }[theme]),
  )
  button.title = button.ariaLabel = `Theme: ${theme}. Switch to ${next}.`
}
applyTheme()

let scriptController = null
let scriptTimer = null
let renderedRoot = null
let logCount = 0

function clearConsole() {
  logCount = 0
  jsConsoleCount.textContent = '0'
  jsConsoleLog.replaceChildren()
}

function appendConsoleLog(tag, ...args) {
  const text = args
    .map((value) => {
      if (typeof value === 'string') return value
      try {
        return JSON.stringify(value)
      } catch {
        return String(value)
      }
    })
    .join(' ')
  const item = document.createElement('li')
  const time = document.createElement('span')
  time.className = 'js-log-time'
  time.textContent = new Date().toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const label = document.createElement('span')
  label.className = 'js-log-tag'
  label.textContent = String(tag)
  const msg = document.createElement('span')
  msg.className = 'js-log-msg'
  msg.textContent = text
  item.append(time, label, msg)
  jsConsoleLog.append(item)
  if (jsConsoleLog.children.length > 50) jsConsoleLog.firstElementChild.remove()
  logCount += 1
  jsConsoleCount.textContent = String(logCount)
  jsConsole.hidden = false
  jsConsoleLog.scrollTop = jsConsoleLog.scrollHeight
}

select('#js-console-clear').onclick = (event) => {
  event.preventDefault()
  clearConsole()
}

function updateJsIndicator(code) {
  tabJavascript.classList.toggle('has-code', code.trim().length > 0)
}

function runUserScript(code, { clear = false } = {}) {
  clearTimeout(scriptTimer)
  scriptController?.abort()
  scriptController = null
  jsError.hidden = true
  jsError.textContent = ''
  updateJsIndicator(code)

  const trimmed = code.trim()
  if (!trimmed) {
    if (clear) {
      clearConsole()
      jsConsole.hidden = true
    }
    return
  }

  jsConsole.hidden = false
  if (clear) clearConsole()
  scriptController = new AbortController()
  const { signal } = scriptController
  const on = (eventName, handler) =>
    previewPane.addEventListener(eventName, handler, { signal })
  const log = (tag, ...args) => {
    if (args.length === 0) appendConsoleLog('log', tag)
    else appendConsoleLog(tag, ...args)
  }

  try {
    const fn = new Function(
      'preview',
      'root',
      'on',
      'log',
      'signal',
      'mdeAlert',
      'mdeConfirm',
      'mdePrompt',
      code,
    )
    fn(
      previewPane,
      renderedRoot,
      on,
      log,
      signal,
      mdeAlert,
      mdeConfirm,
      mdePrompt,
    )
  } catch (error) {
    jsError.textContent =
      error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    jsError.hidden = false
    jsConsole.open = true
  }
}

function scheduleUserScript(code) {
  clearTimeout(scriptTimer)
  scriptTimer = setTimeout(() => runUserScript(code, { clear: true }), 300)
}

function updateStats(doc) {
  select('#stats').textContent =
    doc.lines + ' lines   ·   ' + doc.length + ' characters'
}

function updatePosition(state) {
  const cursorPosition = state.selection.main.head
  const line = state.doc.lineAt(cursorPosition)
  select('#position').textContent =
    'Ln ' + line.number + ', Col ' + (cursorPosition - line.from + 1)
}

const highlightStyle = HighlightStyle.define([
  { tag: tags.heading, color: 'var(--purple)', fontWeight: 'bold' },
  { tag: tags.strong, fontWeight: 'bold' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: [tags.quote, tags.string], color: 'var(--green)' },
  {
    tag: [tags.monospace, tags.processingInstruction, tags.link, tags.keyword],
    color: 'var(--purple)',
  },
  { tag: [tags.url, tags.number, tags.bool], color: 'var(--blue)' },
  { tag: tags.comment, color: 'var(--dim)', fontStyle: 'italic' },
  {
    tag: [tags.function(tags.variableName), tags.propertyName],
    color: 'var(--blue)',
  },
])

function createLanguageState(doc, lang) {
  return EditorState.create({
    doc,
    extensions: [
      lineNumbers(),
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      lang === 'javascript' ? javascript() : markdown(),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({
        'aria-label':
          lang === 'javascript' ? 'JavaScript editor' : 'Markdown editor',
      }),
      syntaxHighlighting(highlightStyle),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          if (lang === 'markdown') {
            markdownState = update.state
            syncMarkdownPreview(
              update.startState.doc,
              update.changes,
              update.state.doc,
            )
          } else {
            javascriptState = update.state
            const code = update.state.doc.toString()
            jsDrafts.set(selectedExample, code)
            updateStats(update.state.doc)
            scheduleUserScript(code)
          }
        }
        updatePosition(update.state)
      }),
    ],
  })
}

let markdownState = createLanguageState(
  markdownExamples[selectedExample],
  'markdown',
)
let javascriptState = createLanguageState(
  javascriptExamples[selectedExample] ?? '',
  'javascript',
)

function currentMarkdownText() {
  return (activeTab === 'markdown' ? editor.state : markdownState).doc.toString()
}

function currentJavaScriptText() {
  return (
    activeTab === 'javascript' ? editor.state : javascriptState
  ).doc.toString()
}

function switchSourceTab(tab) {
  if (tab === activeTab) return
  if (activeTab === 'markdown') markdownState = editor.state
  else javascriptState = editor.state

  activeTab = tab
  tabMarkdown.setAttribute('aria-selected', String(tab === 'markdown'))
  tabJavascript.setAttribute('aria-selected', String(tab === 'javascript'))
  const copyButton = select('#copy')
  copyButton.title = copyButton.ariaLabel =
    tab === 'javascript' ? 'Copy JavaScript' : 'Copy Markdown'

  editor.setState(tab === 'markdown' ? markdownState : javascriptState)
  updateStats(editor.state.doc)
  updatePosition(editor.state)
  editor.focus()
}

tabMarkdown.onclick = () => switchSourceTab('markdown')
tabJavascript.onclick = () => switchSourceTab('javascript')

function updatePreview(editorDocument, { resetConsole = false } = {}) {
  const text = editorDocument.toString()
  drafts.set(selectedExample, text)
  const offset = previewPane.scrollTop
  const engine = uiCheckbox.checked
    ? usesExamplePlugins()
      ? exampleUIEngine
      : uiEngine
    : usesExamplePlugins()
      ? exampleEngine
      : defaultEngine
  const env = {}
  renderedRoot = engine.render(text, previewPane, {
    theme,
    env,
    allowDemos: true,
    allowFormRequests: true,
  })
  updateDocumentLinks(renderedRoot, '', baseUrl, {
    newTab: true,
    resolveAssets: false,
  })
  updateDiagnostics(env.diagnostics)
  previewPane.scrollTop = offset
  if (activeTab === 'markdown') updateStats(editorDocument)
}

function taskMarkerOffset(line) {
  const marker = line.text.search(/\[[ xX]\]/)
  return marker < 0 ? -1 : line.from + marker + 1
}

function syncMarkdownPreview(previousDoc, changes, doc) {
  const tasks = []
  let onlyTasks = true
  changes.iterChanges((from, to, _newFrom, _newTo, inserted) => {
    if (!onlyTasks) return
    const marker = inserted.toString()
    const line = previousDoc.lineAt(from)
    if (
      to !== from + 1 ||
      !/^[ xX]$/.test(marker) ||
      from !== taskMarkerOffset(line)
    ) {
      onlyTasks = false
      return
    }
    const item = renderedRoot?.querySelector(
      `li.task[data-line="${line.number}"]`,
    )
    const checkbox = item?.querySelector(
      ':scope > mde-task-item > input, :scope > mde-paragraph > p > mde-task-item > input',
    )
    if (!checkbox) {
      onlyTasks = false
      return
    }
    tasks.push({ checkbox, checked: marker !== ' ' })
  })

  if (!onlyTasks || !tasks.length) {
    updatePreview(doc)
    return
  }
  // A checkbox marker only changes the state of its existing preview control.
  for (const { checkbox, checked } of tasks) checkbox.checked = checked
  drafts.set(selectedExample, doc.toString())
  if (activeTab === 'markdown') updateStats(doc)
}

function updateDiagnostics(diagnostics) {
  const panel = select('#diagnostics')
  panel.hidden = diagnostics.length === 0
  const count = panel.querySelector('summary')
  count.textContent =
    diagnostics.length +
    (diagnostics.length === 1 ? ' directive issue' : ' directive issues')
  const list = panel.querySelector('ul')
  list.replaceChildren(
    ...diagnostics.map(({ line, directive, message }) => {
      const item = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = `Line ${line} · ${directive}`
      button.onclick = () => {
        if (activeTab !== 'markdown') switchSourceTab('markdown')
        const position = editor.state.doc.line(
          Math.min(line, editor.state.doc.lines),
        ).from
        if (document.body.dataset.mode === 'preview') setLayout('editor')
        editor.dispatch({
          selection: { anchor: position },
          scrollIntoView: true,
        })
        editor.focus()
      }
      item.append(button, document.createTextNode(' ' + message))
      return item
    }),
  )
}

const editor = new EditorView({
  parent: select('#editor'),
  state: markdownState,
})
updatePreview(editor.state.doc)
runUserScript(currentJavaScriptText(), { clear: true })

previewPane.addEventListener('mde-task-change', ({ detail }) => {
  const root = renderedRoot
  queueMicrotask(() => {
    if (root !== renderedRoot) return
    const mdState = activeTab === 'markdown' ? editor.state : markdownState
    if (
      !Number.isInteger(detail.line) ||
      detail.line < 1 ||
      detail.line > mdState.doc.lines
    )
      return
    const from = taskMarkerOffset(mdState.doc.line(detail.line))
    if (from < 0) return
    const change = { from, to: from + 1, insert: detail.checked ? 'x' : ' ' }
    if (activeTab === 'markdown') {
      editor.dispatch({ changes: change })
    } else {
      const update = mdState.update({ changes: change })
      markdownState = update.state
      syncMarkdownPreview(mdState.doc, update.changes, markdownState.doc)
    }
  })
})
select('#position').textContent = 'Ln 1, Col 1'

function loadExample(mdText, jsText) {
  if (activeTab === 'markdown') {
    if (mdText === editor.state.doc.toString()) {
      editor.dispatch({ selection: { anchor: 0 } })
    } else {
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: mdText },
        selection: { anchor: 0 },
      })
    }
    markdownState = editor.state
    javascriptState = createLanguageState(jsText, 'javascript')
  } else {
    if (jsText === editor.state.doc.toString()) {
      editor.dispatch({ selection: { anchor: 0 } })
    } else {
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: jsText },
        selection: { anchor: 0 },
      })
    }
    javascriptState = editor.state
    markdownState = createLanguageState(mdText, 'markdown')
  }
  jsDrafts.set(selectedExample, jsText)
  jsConsole.open = jsText.trim().length > 0
  updatePreview(markdownState.doc)
  runUserScript(jsText, { clear: true })
  updateStats(editor.state.doc)
  updatePosition(editor.state)
  previewPane.scrollTop = editor.scrollDOM.scrollTop = 0
}

setupExamplePicker(
  select('#examples'),
  exampleGroups,
  selectedExample,
  (name) => {
    selectedExample = name
    updateUISetting()
    loadExample(
      drafts.get(selectedExample) ?? markdownExamples[selectedExample],
      jsDrafts.get(selectedExample) ??
        javascriptExamples[selectedExample] ??
        '',
    )
  },
)

uiCheckbox.onchange = () => {
  uiSettings.set(selectedExample, uiCheckbox.checked)
  updateUISetting()
  updatePreview(markdownState.doc)
}

select('#reset').onclick = () => {
  loadExample(
    markdownExamples[selectedExample],
    javascriptExamples[selectedExample] ?? '',
  )
  announceStatus('Source reset · Undo with Ctrl/Cmd + Z')
}

select('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(editor.state.doc.toString())
    announceStatus(
      activeTab === 'javascript' ? 'JavaScript copied' : 'Markdown copied',
    )
  } catch {
    announceStatus('Clipboard unavailable')
  }
}

select('#download').onclick = () => {
  const downloadLink = document.createElement('a')
  downloadLink.download = 'document.md'
  const objectUrl = URL.createObjectURL(
    new Blob([currentMarkdownText()], { type: 'text/markdown' }),
  )
  downloadLink.href = objectUrl
  downloadLink.click()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

select('#downloadHtml').onclick = async (event) => {
  const button = event.currentTarget
  button.disabled = true
  try {
    const blob = await createHtmlExport(currentMarkdownText(), {
      title: selectedExample,
      theme,
      plugins: usesExamplePlugins(),
      ui: uiCheckbox.checked,
      allowDemos: true,
      script: currentJavaScriptText(),
    })
    const objectUrl = URL.createObjectURL(blob)
    const downloadLink = document.createElement('a')
    downloadLink.download = 'mde-document.html'
    downloadLink.href = objectUrl
    downloadLink.click()
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    announceStatus('HTML document downloaded')
  } catch (error) {
    announceStatus(
      'HTML export failed: ' +
        (error instanceof Error ? error.message : String(error)),
    )
  } finally {
    button.disabled = false
  }
}

select('#theme').onclick = () => {
  theme = themes[(themes.indexOf(theme) + 1) % themes.length]
  applyTheme()
  previewPane.firstElementChild.dataset.theme = theme
}
select('#docs').onclick = () => {
  docsDialog.showModal()
  docsDialog.scrollTop = 0
}
select('#close').onclick = () => docsDialog.close()

const mobileViewport = matchMedia('(max-width:740px)')
const panels = select('#panels')
const panelDivider = select('#panel-divider')
let editorShare = 50
let panelDrag

function updatePanelWidths(requestedShare = editorShare) {
  const dividerWidth = panelDivider.offsetWidth
  if (!dividerWidth) return
  const paneWidth = panels.clientWidth - dividerWidth
  if (paneWidth <= 0) return

  const min = Math.min(45, Math.ceil((320 / paneWidth) * 100))
  const max = 100 - min
  const share = Math.round(Math.max(min, Math.min(max, requestedShare)))
  panels.style.setProperty('--editor-share', share / 100)
  panelDivider.setAttribute('aria-valuemin', min)
  panelDivider.setAttribute('aria-valuemax', max)
  panelDivider.setAttribute('aria-valuenow', share)
  return share
}

function resizePanels(share) {
  editorShare = updatePanelWidths(share) ?? editorShare
}

panelDivider.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return
  event.preventDefault()
  panelDivider.focus({ preventScroll: true })
  panelDivider.setPointerCapture(event.pointerId)
  panelDivider.dataset.dragging = ''
  panelDrag = {
    x: event.clientX,
    share: Number(panelDivider.getAttribute('aria-valuenow')),
  }
})
panelDivider.addEventListener('pointermove', (event) => {
  if (!panelDrag || !panelDivider.hasPointerCapture(event.pointerId)) return
  const width = panels.clientWidth - panelDivider.offsetWidth
  const delta = ((event.clientX - panelDrag.x) / width) * 100
  resizePanels(panelDrag.share + delta)
})
panelDivider.addEventListener('lostpointercapture', () => {
  panelDrag = undefined
  delete panelDivider.dataset.dragging
})
panelDivider.addEventListener('dblclick', () => resizePanels(50))
panelDivider.addEventListener('keydown', (event) => {
  const current = Number(panelDivider.getAttribute('aria-valuenow'))
  const widths = {
    ArrowLeft: current - 2,
    ArrowRight: current + 2,
    Home: 0,
    End: 100,
  }
  if (!Object.hasOwn(widths, event.key)) return
  event.preventDefault()
  resizePanels(widths[event.key])
})
new ResizeObserver(() => updatePanelWidths()).observe(panels)

function setLayout(mode) {
  document.body.dataset.mode = mode
  updatePanelWidths()
  document
    .querySelectorAll('[data-mode].mode')
    .forEach((button) =>
      button.setAttribute('aria-pressed', button.dataset.mode === mode),
    )
  select('#expand').replaceChildren(
    createElement(mode === 'preview' ? Minimize : Maximize),
  )
  select('#expand').title = select('#expand').ariaLabel =
    mode === 'preview' ? 'Restore editor' : 'Expand preview'
  select('#sync').disabled = mode !== 'split'
  editor.requestMeasure()
}
const layoutIcons = { editor: CodeXml, split: Columns2, preview: Eye }
document.querySelectorAll('#modes button').forEach((button) => {
  button.prepend(createElement(layoutIcons[button.dataset.mode]))
  button.onclick = () => setLayout(button.dataset.mode)
})
const restoreDefaultLayout = () =>
  setLayout(mobileViewport.matches ? 'editor' : 'split')
mobileViewport.onchange = restoreDefaultLayout
restoreDefaultLayout()
select('#expand').onclick = () =>
  document.body.dataset.mode === 'preview'
    ? restoreDefaultLayout()
    : setLayout('preview')

const syncScrollButton = select('#sync')
syncScrollButton.onclick = () =>
  syncScrollButton.setAttribute(
    'aria-pressed',
    syncScrollButton.getAttribute('aria-pressed') !== 'true',
  )
const syncedScrollPositions = new WeakMap()
for (const [sourcePane, destinationPane] of [
  [editor.scrollDOM, previewPane],
  [previewPane, editor.scrollDOM],
]) {
  sourcePane.addEventListener('scroll', () => {
    if (
      syncScrollButton.disabled ||
      syncScrollButton.getAttribute('aria-pressed') !== 'true'
    )
      return
    const syncedPosition = syncedScrollPositions.get(sourcePane)
    syncedScrollPositions.delete(sourcePane)
    if (Math.abs(sourcePane.scrollTop - syncedPosition) < 1) return

    const sourceScrollRange = sourcePane.scrollHeight - sourcePane.clientHeight
    const progress = sourcePane.scrollTop / Math.max(1, sourceScrollRange)
    const destinationScrollRange =
      destinationPane.scrollHeight - destinationPane.clientHeight
    destinationPane.scrollTop = progress * destinationScrollRange
    syncedScrollPositions.set(destinationPane, destinationPane.scrollTop)
  })
}
if (location.hash)
  document
    .getElementById(decodeURIComponent(location.hash.slice(1)))
    ?.scrollIntoView()
