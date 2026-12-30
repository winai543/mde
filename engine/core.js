import { createMarkdownParser } from './markdown-parser.js'
import { buildDocument } from './document.js'
import { applyComponentOverrides } from './component-overrides.js'
import { builtInBlockDirectives, installDirectives } from './directives.js'
import DOMPurify from 'dompurify'
import { installFrontMatter } from './front-matter.js'
import { createRendererRegistry } from './renderers.js'

const customElementTagPattern = /^[a-z][a-z0-9._]*-[a-z0-9._-]*$/
const directiveNamePattern = /^[a-z][a-z0-9-]*$/
const fenceLanguagePattern = /^[a-z0-9][a-z0-9_+-]*$/

const activeRenders = new WeakMap()

export function createEngine() {
  const outputs = new Map()
  const registry = createRendererRegistry()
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
    registerOutputRenderer({ name, render }) {
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        typeof render !== 'function'
      )
        throw new TypeError('Expected an output renderer name and function')
      if (outputs.has(name))
        throw new Error('Output renderer already registered: ' + name)
      outputs.set(name, render)
    },
    registerRenderer: registry.registerRenderer,
    registerComponentRenderer: registry.registerComponentRenderer,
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

    async renderTo(source, { renderer, env = {}, ...options }) {
      const render = outputs.get(renderer)
      if (!render) throw new Error('Unknown output renderer: ' + renderer)
      env.diagnostics = []
      const result = await render({
        options,
        env,
        markdown,
        parse: () => markdown.parse(source, env),
      })
      return { ...result, diagnostics: sortDiagnostics(env.diagnostics) }
    },

    unmount(target) {
      const current = activeRenders.get(target)
      if (current?.engine !== engine) return
      activeRenders.delete(target)
      if (current.root.parentNode === target) current.root.remove()
      current.controller.abort()
    },

    validate(source) {
      const env = { diagnostics: [] }
      markdown.parse(source, env)
      return sortDiagnostics(env.diagnostics)
    },

    render(
      source,
      target,
      {
        renderer = 'web-component',
        env = {},
        theme,
        allowDemos = false,
        allowFormRequests = false,
        allowDatasetRequests = false,
        datasetFetch,
        assetBase,
        ...documentOptions
      } = {},
    ) {
      if (theme !== undefined && !['light', 'dark', 'ocean'].includes(theme))
        throw new TypeError('Expected theme to be light, dark, or ocean')
      const renderTree = registry.resolve(renderer)
      env.diagnostics = []
      const html = markdown.render(source, env)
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
      const document = target.ownerDocument
      const web = renderer === 'web-component'
      const tree = buildDocument(
        web ? document : fragment.ownerDocument,
        fragment,
        { ...documentOptions, assetBase },
        document.baseURI,
      )
      const controller = new AbortController()
      let root
      try {
        const mounts = []
        root = renderTree(tree, {
          document,
          env,
          signal: controller.signal,
          beforeMount(callback) {
            mounts.push(callback)
          },
        })
        if (theme !== undefined) root.dataset.theme = theme
        if (allowDemos) root.dataset.allowDemos = ''
        if (web) applyComponentOverrides(root, componentOverrides, env)
        sortDiagnostics(env.diagnostics)
        for (const callback of renderCallbacks.slice())
          callback({
            root,
            renderer,
            env,
            allowFormRequests: allowFormRequests === true,
            allowDatasetRequests: allowDatasetRequests === true,
            datasetFetch,
            assetBase,
            signal: controller.signal,
          })
        // Build parent layouts before activating their projected children.
        for (const mount of mounts.reverse()) mount(root)
        target.replaceChildren(root)
      } catch (error) {
        controller.abort()
        throw error
      }
      const previous = activeRenders.get(target)
      activeRenders.set(target, { engine, root, controller })
      previous?.controller.abort()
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
