import { updateDocumentLinks } from './playground/documents.js'
import {
  createEngine,
  createExampleEngine,
  createUIEngine,
} from './playground/engines.js'
import { exampleGroups, initialExample, markdownExamples } from './playground/examples.js'
import { setupExamplePicker } from './playground/example-picker.js'
import { createHtmlExport } from './playground/export.js'
import { EditorView, keymap, lineNumbers } from '@codemirror/view'
import { history, historyKeymap, defaultKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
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
  RotateCcw,
} from 'lucide'

const baseUrl = new URL(import.meta.env.BASE_URL, location.href)
const select = (selector) => document.querySelector(selector)
const previewPane = select('#preview')
const uiCheckbox = select('#enable-ui')
const docsDialog = select('dialog')
const mascot = select('#mascot')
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
  '#source b': FileText,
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
const uiSettings = new Map()
let selectedExample = initialExample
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

function updatePreview(editorDocument) {
  const text = editorDocument.toString()
  drafts.set(selectedExample, text)
  const offset = previewPane.scrollTop
  const engine = uiCheckbox.checked
    ? (usesExamplePlugins() ? exampleUIEngine : uiEngine)
    : (usesExamplePlugins() ? exampleEngine : defaultEngine)
  const env = {}
  const root = engine.render(text, previewPane, {
    theme,
    env,
    allowDemos: true,
    allowFormRequests: true,
  })
  updateDocumentLinks(root, '', baseUrl, {
    newTab: true,
    resolveAssets: false,
  })
  updateDiagnostics(env.diagnostics)
  previewPane.scrollTop = offset
  select('#stats').textContent =
    editorDocument.lines + ' lines   ·   ' + text.length + ' characters'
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
  doc: markdownExamples[selectedExample],
  extensions: [
    lineNumbers(),
    history(),
    keymap.of([...defaultKeymap, ...historyKeymap]),
    markdown(),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ 'aria-label': 'Markdown editor' }),
    syntaxHighlighting(
      HighlightStyle.define([
        { tag: tags.heading, color: 'var(--purple)', fontWeight: 'bold' },
        { tag: tags.strong, fontWeight: 'bold' },
        { tag: tags.emphasis, fontStyle: 'italic' },
        { tag: [tags.quote, tags.string], color: 'var(--green)' },
        {
          tag: [tags.monospace, tags.processingInstruction, tags.link],
          color: 'var(--purple)',
        },
        { tag: tags.url, color: 'var(--blue)' },
      ]),
    ),
    EditorView.updateListener.of((update) => {
      if (update.docChanged) updatePreview(update.state.doc)
      const cursorPosition = update.state.selection.main.head
      const line = update.state.doc.lineAt(cursorPosition)
      select('#position').textContent =
        'Ln ' + line.number + ', Col ' + (cursorPosition - line.from + 1)
    }),
  ],
})
updatePreview(editor.state.doc)
previewPane.addEventListener('mde-task-change', ({ detail }) => {
  if (
    !Number.isInteger(detail.line) ||
    detail.line < 1 ||
    detail.line > editor.state.doc.lines
  )
    return
  const line = editor.state.doc.line(detail.line)
  const marker = line.text.search(/\[[ xX]\]/)
  if (marker < 0) return
  const from = line.from + marker + 1
  editor.dispatch({
    changes: { from, to: from + 1, insert: detail.checked ? 'x' : ' ' },
  })
  previewPane
    .querySelector('li[data-line="' + detail.line + '"] input')
    ?.focus({ preventScroll: true })
})
select('#position').textContent = 'Ln 1, Col 1'
function loadExample(text) {
  if (text === editor.state.doc.toString()) {
    editor.dispatch({ selection: { anchor: 0 } })
    updatePreview(editor.state.doc)
  } else {
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: text },
      selection: { anchor: 0 },
    })
  }
  previewPane.scrollTop = editor.scrollDOM.scrollTop = 0
}
setupExamplePicker(select('#examples'), exampleGroups, selectedExample, (name) => {
  selectedExample = name
  updateUISetting()
  loadExample(drafts.get(selectedExample) ?? markdownExamples[selectedExample])
})
uiCheckbox.onchange = () => {
  uiSettings.set(selectedExample, uiCheckbox.checked)
  updateUISetting()
  updatePreview(editor.state.doc)
}
select('#reset').onclick = () => {
  loadExample(markdownExamples[selectedExample])
  announceStatus('Source reset · Undo with Ctrl/Cmd + Z')
}
select('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(editor.state.doc.toString())
    announceStatus('Markdown copied')
  } catch {
    announceStatus('Clipboard unavailable')
  }
}
select('#download').onclick = () => {
  const downloadLink = document.createElement('a')
  downloadLink.download = 'document.md'
  const objectUrl = URL.createObjectURL(
    new Blob([editor.state.doc.toString()], { type: 'text/markdown' }),
  )
  downloadLink.href = objectUrl
  downloadLink.click()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}
select('#downloadHtml').onclick = async (event) => {
  const button = event.currentTarget
  button.disabled = true
  try {
    const blob = await createHtmlExport(editor.state.doc.toString(), {
      title: selectedExample,
      theme,
      plugins: usesExamplePlugins(),
      ui: uiCheckbox.checked,
      allowDemos: true,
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
function setLayout(mode) {
  document.body.dataset.mode = mode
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
