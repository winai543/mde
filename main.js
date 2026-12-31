import { updateDocumentLinks } from './playground/documents.js'
import {
  createEngine,
  createExampleEngine,
  createUIEngine,
  htmlRenderer,
  tailwindRenderer,
  mdeAlert,
  mdeConfirm,
  mdePrompt,
} from './playground/engines.js'
import {
  emailExampleNames,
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
  Mail,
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
const renderer = select('#renderer')
function addSelectIcons(control, iconClass = '') {
  const icon = document.createElement('span')
  icon.className = 'select-picker-icon'
  if (iconClass) icon.classList.add(iconClass)
  icon.setAttribute('aria-hidden', 'true')
  const chevron = createElement(ChevronDown)
  chevron.classList.add('select-picker-chevron')
  chevron.setAttribute('aria-hidden', 'true')
  control.before(icon)
  control.after(chevron)
  return glyph => icon.replaceChildren(createElement(glyph))
}

const setRendererIcon = addSelectIcons(renderer, 'renderer-icon')
function updateRendererIcon() {
  setRendererIcon({ html: CodeXml, tailwind: Waves, mjml: Mail, 'web-component': Layers }[renderer.value])
}
updateRendererIcon()
const uiCheckbox = select('#enable-ui')
const docsDialog = select('dialog[aria-labelledby="docs-title"]')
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
  '#downloadMjml': Download,
  '#view-generated-code': CodeXml,
  '#copy-generated-code': Copy,
  '#close-generated-code': X,
  '#example-trigger': Layers,
  '#sync': RefreshCcw,
  '#tab-markdown': FileText,
  '#tab-javascript': FileCode2,
  '#output b': Eye,
  '.email-loading-icon': Mail,
  '#copy': Copy,
  '#reset': RotateCcw,
  '#expand': Maximize,
  '#close': X,
}))
  prependIcon(selector, glyph)
const exampleChevron = createElement(ChevronDown)
exampleChevron.classList.add('example-chevron')
exampleChevron.setAttribute('aria-hidden', 'true')
select('#example-trigger').append(exampleChevron)
document
  .querySelectorAll('button[aria-label]')
  .forEach((button) => (button.title = button.ariaLabel))

let statusTimeout
function announceStatus(text) {
  const status = select('body > [role=status]')
  status.textContent = text
  clearTimeout(statusTimeout)
  statusTimeout = setTimeout(() => (status.textContent = ''), 2000)
}

const addRenderers = engine => engine.use(htmlRenderer).use(tailwindRenderer)
const defaultEngine = addRenderers(createEngine())
const exampleEngine = addRenderers(createExampleEngine())
const uiEngine = addRenderers(createUIEngine())
const exampleUIEngine = addRenderers(createExampleEngine({ ui: true }))
const drafts = new Map()
const jsDrafts = new Map()
const uiSettings = new Map()
const requestedExample = new URLSearchParams(location.search).get('example')
let selectedExample = Object.hasOwn(markdownExamples, requestedExample)
  ? requestedExample
  : initialExample
let rendererBeforeEmailExample = renderer.value
if (emailExampleNames.includes(selectedExample)) renderer.value = 'mjml'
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

  const trimmed = renderer.value === 'mjml' ? '' : code.trim()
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

let previewEngine
let emailVersion = 0
let emailTimer
let emailLoadingTimer
let emailResult
const emailLoading = select('#email-loading')
const emailLoadingLabel = select('.email-loading-label')
const downloadMjml = select('#downloadMjml')
const downloadHtml = select('#downloadHtml')
const viewGeneratedCode = select('#view-generated-code')
const generatedCodeDialog = select('#generated-code-dialog')
const generatedCodeFormat = select('#generated-code-format')
const generatedCodePicker = select('.generated-code-picker')
const setGeneratedCodeIcon = addSelectIcons(generatedCodeFormat)
const generatedCodeSource = select('#generated-code-source')
const generatedCodeStatus = select('#generated-code-status')
const copyGeneratedCode = select('#copy-generated-code')
let codeOptions
let codeVersion = 0
let codeView

async function updateGeneratedCodeSource() {
  const version = ++codeVersion
  const option = codeOptions[generatedCodeFormat.value]
  setGeneratedCodeIcon(generatedCodeFormat.value === 'mjml' ? FileCode2 : CodeXml)
  copyGeneratedCode.disabled = true
  generatedCodeSource.setAttribute('aria-busy', 'true')
  generatedCodeStatus.textContent = 'Preparing code…'
  let code = option.code
  try {
    const { createCodeView, formatMarkup, markupWithLayoutHints } = await import('./playground/generated-code.js')
    if (option.root) {
      try {
        code = await formatMarkup(markupWithLayoutHints(option.root))
      } catch {
        // The original markup is still available if formatting fails.
      }
    }
    if (version !== codeVersion || !generatedCodeDialog.open) return
    codeView ??= createCodeView(generatedCodeSource)
    codeView.dispatch({
      changes: { from: 0, to: codeView.state.doc.length, insert: code },
      selection: { anchor: 0 },
      scrollIntoView: true,
    })
    codeView.scrollDOM.scrollTop = codeView.scrollDOM.scrollLeft = 0
    generatedCodeStatus.textContent = ''
    copyGeneratedCode.disabled = false
  } catch {
    if (version === codeVersion) generatedCodeStatus.textContent = 'Unable to open code.'
  } finally {
    if (version === codeVersion) generatedCodeSource.removeAttribute('aria-busy')
  }
}

viewGeneratedCode.onclick = () => {
  if (renderer.value === 'mjml') {
    if (!emailResult) return
    codeOptions = {
      mjml: { label: 'MJML', code: emailResult.mjml },
      html: { label: 'Compiled HTML', code: emailResult.html },
    }
  } else {
    if (!renderedRoot) return
    codeOptions = {
      markup: {
        label: {
          html: 'HTML markup',
          tailwind: 'Tailwind CSS markup',
          'web-component': 'Web Components markup',
        }[renderer.value],
        code: renderedRoot.outerHTML,
        root: renderedRoot,
      },
    }
  }
  generatedCodeFormat.replaceChildren(
    ...Object.entries(codeOptions).map(([value, { label }]) => new Option(label, value)),
  )
  generatedCodePicker.hidden = renderer.value !== 'mjml'
  select('#generated-code-title').textContent = generatedCodePicker.hidden
    ? codeOptions.markup.label
    : 'Generated code'
  generatedCodeDialog.showModal()
  updateGeneratedCodeSource()
}
generatedCodeFormat.onchange = updateGeneratedCodeSource
generatedCodeDialog.addEventListener('close', () => {
  if (generatedCodeDialog.open) return
  codeVersion++
  codeView?.destroy()
  codeView = undefined
})
copyGeneratedCode.onclick = async () => {
  const version = codeVersion
  let message = 'Copied'
  try {
    await navigator.clipboard.writeText(codeView.state.doc.toString())
  } catch {
    message = 'Clipboard unavailable'
    if (generatedCodeDialog.open && codeVersion === version) {
      codeView.dispatch({ selection: { anchor: 0, head: codeView.state.doc.length } })
      codeView.focus()
    }
  }
  if (generatedCodeDialog.open && codeVersion === version)
    generatedCodeStatus.textContent = message
}

function hideEmailLoading() {
  clearTimeout(emailLoadingTimer)
  emailLoading.hidden = true
}

function previewEmail(text, version) {
  previewEngine?.unmount(previewPane)
  previewEngine = null
  renderedRoot = null
  emailResult = null
  viewGeneratedCode.disabled = downloadMjml.disabled = downloadHtml.disabled = true
  previewPane.setAttribute('aria-busy', 'true')
  const refreshing = previewPane.firstElementChild?.localName === 'iframe'
  const showLoading = () => {
    emailLoading.classList.toggle('is-refreshing', refreshing)
    emailLoading.hidden = false
    emailLoadingLabel.textContent = refreshing ? 'Updating preview…' : 'Preparing email…'
  }
  if (refreshing) {
    // Brief edits usually finish without needing a second loading indicator.
    if (emailLoading.hidden) emailLoadingTimer = setTimeout(showLoading, 300)
  } else {
    previewPane.replaceChildren()
    showLoading()
  }
  emailTimer = setTimeout(async () => {
    try {
      const { compileEmail } = await import('./playground/email.js')
      if (version !== emailVersion) return
      const bundledAssets = ['Media UI', 'Media & details', 'QR & barcodes'].includes(selectedExample)
      const result = await compileEmail(text, theme, bundledAssets ? baseUrl : undefined)
      if (version !== emailVersion) return
      const frame = document.createElement('iframe')
      frame.title = 'Email preview'
      frame.setAttribute('sandbox', '')
      frame.referrerPolicy = 'no-referrer'
      frame.srcdoc = result.html
      previewPane.replaceChildren(frame)
      updateDiagnostics(result.diagnostics)
      emailResult = result
      viewGeneratedCode.disabled = downloadMjml.disabled = downloadHtml.disabled = false
    } catch (error) {
      if (version !== emailVersion) return
      previewPane.textContent = 'Unable to compile email. ' + error.message
      updateDiagnostics([])
    } finally {
      if (version === emailVersion) {
        hideEmailLoading()
        previewPane.removeAttribute('aria-busy')
      }
    }
  }, 180)
}

function updatePreview(editorDocument) {
  const text = editorDocument.toString()
  drafts.set(selectedExample, text)
  clearTimeout(emailTimer)
  clearTimeout(emailLoadingTimer)
  emailVersion++
  if (renderer.value === 'mjml') {
    previewEmail(text, emailVersion)
    if (activeTab === 'markdown') updateStats(editorDocument)
    return
  }
  hideEmailLoading()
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
    renderer: renderer.value,
    theme,
    env,
    allowDemos: true,
    allowFormRequests: true,
    allowDatasetRequests: true,
  })
  previewEngine = engine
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
      ':scope > mde-task-item > input, :scope > mde-paragraph > p > mde-task-item > input, :scope > input[type=checkbox], :scope > p > input[type=checkbox]',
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
syncRendererControls()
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
    const wasEmailExample = emailExampleNames.includes(selectedExample)
    if (emailExampleNames.includes(name)) {
      if (!wasEmailExample) rendererBeforeEmailExample = renderer.value
      renderer.value = 'mjml'
    } else if (wasEmailExample && renderer.value === 'mjml') {
      renderer.value = rendererBeforeEmailExample
    }
    selectedExample = name
    syncRendererControls()
    updateUISetting()
    loadExample(
      drafts.get(selectedExample) ?? markdownExamples[selectedExample],
      jsDrafts.get(selectedExample) ??
        javascriptExamples[selectedExample] ??
        '',
    )
  },
)

function syncRendererControls() {
  const email = renderer.value === 'mjml'
  document.body.classList.toggle('email-mode', email)
  downloadMjml.hidden = !email
  viewGeneratedCode.disabled = email
  downloadHtml.disabled = false
  previewPane.removeAttribute('aria-busy')
  if (email && activeTab === 'javascript') switchSourceTab('markdown')
  updateRendererIcon()
}

renderer.onchange = () => {
  syncRendererControls()
  updatePreview(markdownState.doc)
  runUserScript(currentJavaScriptText(), { clear: true })
}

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

function saveEmail(format) {
  if (!emailResult) return
  const blob = new Blob([emailResult[format]], {
    type: format === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'mde-email.' + format
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function createCurrentHtmlExport() {
  return createHtmlExport(currentMarkdownText(), {
    title: selectedExample,
    renderer: renderer.value,
    theme,
    plugins: usesExamplePlugins(),
    ui: uiCheckbox.checked,
    allowDemos: true,
    script: currentJavaScriptText(),
    root: renderedRoot,
  })
}

downloadMjml.onclick = () => saveEmail('mjml')
downloadHtml.onclick = async (event) => {
  if (renderer.value === 'mjml') return saveEmail('html')
  const button = event.currentTarget
  button.disabled = true
  try {
    const blob = await createCurrentHtmlExport()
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
    if (renderer.value !== 'mjml') button.disabled = false
  }
}

select('#theme').onclick = () => {
  theme = themes[(themes.indexOf(theme) + 1) % themes.length]
  applyTheme()
  if (renderer.value === 'mjml') updatePreview(markdownState.doc)
  else previewPane.firstElementChild.dataset.theme = theme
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
