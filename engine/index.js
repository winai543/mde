import { createMarkdownParser } from './markdown-parser.js'
import { buildDocument } from './document.js'
import { applyComponentOverrides } from './component-overrides.js'
import { builtInBlockDirectives, installDirectives } from './directives.js'
import DOMPurify from 'dompurify'
import { installFrontMatter } from './front-matter.js'
import './components/index.js'
import './style.css'

const customElementTagPattern = /^[a-z][a-z0-9._]*-[a-z0-9._-]*$/
const directiveNamePattern = /^[a-z][a-z0-9-]*$/
const fenceLanguagePattern = /^[a-z0-9][a-z0-9_+-]*$/

export function createEngine() {
  const fenceTags = new Map([['mermaid', 'mde-mermaid']])
  const blockDirectives = new Map(builtInBlockDirectives)
  const inlineDirectives = new Map()
  const componentOverrides = new Map()
  const renderCallbacks = []
  const installedPluginNames = new Set()
  const markdown = createMarkdownParser(fenceTags)
  installDirectives(markdown, { blockDirectives, inlineDirectives })
  let frontMatterEnabled = false

  const pluginContext = {
    markdown,
    registerFence(language, tagName) {
      const normalizedLanguage =
        typeof language === 'string' ? language.trim().toLowerCase() : ''
      if (!fenceLanguagePattern.test(normalizedLanguage))
        throw new TypeError('Expected a fenced code language name')
      assertCustomElementTag(tagName)
      fenceTags.set(normalizedLanguage, tagName)
    },
    registerBlockDirective(name, tagName, options) {
      registerDirective(blockDirectives, name, tagName, options)
    },
    registerInlineDirective(name, tagName, options) {
      registerDirective(inlineDirectives, name, tagName, options)
    },
    overrideComponent(tagName, replacement) {
      assertCustomElementTag(tagName)
      if (tagName === 'mde-document')
        throw new TypeError('Expected a custom element inside mde-document')
      if (typeof replacement !== 'function') assertCustomElementTag(replacement)
      componentOverrides.set(tagName, replacement)
    },
    afterRender(callback) {
      if (typeof callback !== 'function')
        throw new TypeError('Expected an afterRender callback')
      renderCallbacks.push(callback)
    },
    enableFrontMatter() {
      if (frontMatterEnabled) return
      installFrontMatter(markdown)
      frontMatterEnabled = true
    },
  }

  const engine = {
    use(plugin, options) {
      const { name, setup } = plugin ?? {}
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        typeof setup !== 'function'
      )
        throw new TypeError(
          'An MDE plugin requires a name and a setup function',
        )
      if (installedPluginNames.has(name))
        throw new Error('MDE plugin already installed: ' + name)
      // Reserve the name during setup to detect recursive installations.
      installedPluginNames.add(name)
      try {
        plugin.setup(pluginContext, options)
      } catch (error) {
        installedPluginNames.delete(name)
        throw error
      }
      return engine
    },

    validate(source) {
      const env = { diagnostics: [] }
      markdown.parse(source, env)
      return sortDiagnostics(env.diagnostics)
    },

    render(
      source,
      target,
      { env = {}, theme, allowDemos = false, allowFormRequests = false, assetBase, ...documentOptions } = {},
    ) {
      if (theme !== undefined && !['light', 'dark', 'ocean'].includes(theme))
        throw new TypeError('Expected theme to be light, dark, or ocean')
      env.diagnostics = []
      const html = markdown.render(source, env)
      sortDiagnostics(env.diagnostics)
      const customTags = new Set([
        ...fenceTags.values(),
        ...Array.from(blockDirectives.values(), ({ tag }) => tag),
        ...Array.from(inlineDirectives.values(), ({ tag }) => tag),
      ])
      const fragment = DOMPurify.sanitize(html, {
        RETURN_DOM_FRAGMENT: true,
        FORBID_TAGS: ['style', 'form', 'iframe', 'input', 'template'],
        FORBID_ATTR: ['srcset', 'autofocus'],
        CUSTOM_ELEMENT_HANDLING: {
          tagNameCheck: (tag) =>
            customTags.has(tag) || !!customElements.get(tag),
          attributeNameCheck: (name, tag) =>
            (tag === 'mde-code-block' && name === 'lines') ||
            (tag === 'mde-math' && name === 'display'),
        },
      })
      for (const element of fragment.querySelectorAll('[style]')) {
        const alignment = element.matches('th,td') && element.style.textAlign
        element.removeAttribute('style')
        if (/^(left|center|right)$/.test(alignment))
          element.style.textAlign = alignment
      }
      const root = buildDocument(
        target.ownerDocument,
        fragment,
        documentOptions,
      )
      if (theme !== undefined) root.dataset.theme = theme
      if (allowDemos) root.dataset.allowDemos = ''
      applyComponentOverrides(root, componentOverrides, env)
      for (const callback of renderCallbacks.slice())
        callback({ root, env, allowFormRequests: allowFormRequests === true, assetBase })
      target.replaceChildren(root)
      return root
    },
  }
  return engine
}

function assertCustomElementTag(tagName) {
  if (typeof tagName !== 'string' || !customElementTagPattern.test(tagName))
    throw new TypeError('Expected a custom element tag name')
}

function registerDirective(directives, name, tagName, { attributes } = {}) {
  if (typeof name !== 'string' || !directiveNamePattern.test(name))
    throw new TypeError('Expected a lowercase directive name')
  assertCustomElementTag(tagName)
  directives.set(name, { tag: tagName, attributes })
}

function sortDiagnostics(diagnostics) {
  return diagnostics.sort((first, second) => first.line - second.line)
}
