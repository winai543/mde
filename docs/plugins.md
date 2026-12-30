# Authoring plugins

## Registering plugins and using PluginContext

Each engine created with `createEngine()` maintains its own parser, plugins, and component overrides. Register plugins with `engine.use()` before rendering.

```js
import { createEngine } from '@winai/mde'

const engine = createEngine().use(
  {
    name: 'acme-heading',
    setup({ overrideComponent }, { tag }) {
      overrideComponent('mde-heading', tag)
    },
  },
  { tag: 'acme-heading' },
)

engine.render('# Heading', document.querySelector('#post'))
```

In this example, your app defines `acme-heading` via `customElements.define()` and uses `<slot>` to display the original heading. Passing a tag name automatically transfers attributes and children, including anchor IDs. To customize the existing component instead, pass a function `(element, { env }) => HTMLElement | undefined` that returns a replacement element or `undefined` to keep the original.

| API | When to use |
| --- | --- |
| `engine.use({ name, setup }, options?)` | Register a plugin before rendering; `setup` runs synchronously once per name per engine and throws on duplicate names |
| `setup({ markdown }, options)` | Call `markdown.use(plugin, options)` for markdown-it plugins or add rules via `markdown.inline.ruler`, `markdown.block.ruler`, and `markdown.renderer.rules` |
| `registerFence(language, tag)` | Route fenced code blocks of a given language to a Custom Element |
| `registerBlockDirective(name, tag, options?)` | Wrap rendered Markdown inside `::: name` with a Custom Element |
| `registerInlineDirective(name, tag, options?)` | Turn `:name[text]` into an inline Custom Element |
| `enableFrontMatter()` | Parse leading YAML front matter into `env.frontMatter` |
| `afterRender(callback)` | Inspect or modify the rendered document DOM before it is mounted |
| `overrideComponent(tag, replacement)` | Modify or replace Custom Elements inside `mde-document` after MDE builds the tree and before mounting; runs bottom-up, and the last registered override for a tag wins |
| `engine.render(source, target, { env })` | Pass per-render data to parser rules, renderers, and override callbacks; defaults to a fresh object each render |

### DOM renderers

Each engine has a renderer registry. `registerRenderer` supplies a synchronous handler for every component. `registerComponentRenderer` supplies a more specific handler for one renderer and component type. You can install the two plugins in either order. Feature plugins can supply `{ fallback: true }` as the fourth argument to `registerComponentRenderer`. An explicit application handler takes precedence over a feature fallback, then the renderer handles any remaining types. Duplicate renderer names, duplicate handler pairs at the same priority and unknown renderer selections throw errors.

```js
import { createEngine } from '@winai/mde'
import { htmlRenderer } from '@winai/mde/renderers/html'
import { badgePlugin } from '@winai/mde/ui'

const custom = {
  name: 'site-renderers',
  setup({ registerRenderer, registerComponentRenderer }) {
    registerRenderer({
      name: 'minimal',
      render({ type, content, document }) {
        if (type !== 'document') return content
        const section = document.createElement('section')
        section.append(content)
        return section
      },
    })

    registerComponentRenderer('html', 'ui:badge', ({ content, document }) => {
      const mark = document.createElement('mark')
      mark.append(content)
      return mark
    })
  },
}

const engine = createEngine().use(custom).use(htmlRenderer).use(badgePlugin)
engine.render(':badge[Draft]', target, { renderer: 'html' })
engine.render('# Title', preview, { renderer: 'minimal' })
```

Handlers receive a single context object. The engine processes descendants first, so `content` is a `DocumentFragment` containing sanitized Markdown and already rendered children. Append it once or return it directly. Return an `Element` or `DocumentFragment` for each component and an `HTMLElement` for `document`. Use `document` from the context to create nodes. Renderer code is trusted. Use `textContent` for user text and validate URLs you introduce.

- `type` maps `mde-heading` to `heading`, `mde-ui-badge` to `ui:badge` and keeps other plugin tags such as `acme-note` intact.
- `attributes` holds string values including `id`, `level` and directive options such as `data-title`.
- `fence` identifies a registered fenced source. `line` gives the one-based source line for directives and registered fences, defaulting to 1 elsewhere.
- `env` is the caller's render environment. `signal` aborts on a failed render, on `engine.unmount(target)`, or after another successful render into the same target. Use it for cancellable work.
- `beforeMount(callback)` schedules DOM work that requires the full tree. Callbacks receive the rendered root after plugin hooks run, from parent to child, before the target is replaced.
- `afterRender` receives the selected `renderer` name and the resulting root before mounting. Existing `overrideComponent` callbacks apply to `web-component` only.

### Output renderers

Use `registerOutputRenderer` for a document export such as [MJML](engine.md#creating-an-email). The engine keeps these plugins separate from DOM renderers. Each call to `await engine.renderTo(source, { renderer: 'headings' })` returns the plugin's fields plus sorted diagnostics.

```js
engine.use({
  name: 'heading-export',
  setup({ registerOutputRenderer }) {
    registerOutputRenderer({
      name: 'headings',
      render({ parse }) {
        const tokens = parse()
        const headings = tokens.flatMap((token, i) =>
          token.type === 'heading_open' ? [tokens[i + 1].content] : [],
        )
        return { headings }
      },
    })
  },
})
```

The handler also receives `options`, `markdown` and `env`. It may return a promise. Append warnings to `env.diagnostics` with a source line, directive, code and message.

### Adding syntax and using existing plugins

MDE plugins use `name` and `setup` as their entry point, while Markdown rules use the `markdown-it` v14 API under the hood. This example passes a `markdown-it` plugin directly to the parser ([markdown-it v14 guide](https://github.com/markdown-it/markdown-it/tree/14.1.0#plugins-load)):

```js
// Install markdown-it-container in your app before using this example
import { createEngine } from '@winai/mde'
import container from 'markdown-it-container'

const notice = {
  name: 'acme-notice',
  setup({ markdown }) {
    markdown.use(container, 'notice')
  },
}

const engine = createEngine().use(notice)
engine.render('::: notice\n**Announcement**\n:::', document.querySelector('#post'))
```

Select the **Plugins** example in the Playground to try `==text==` rendered as `<demo-highlight>` and an override that adds a border to `mde-paragraph`. See the code in `examples/highlight-plugin.js`.

The package includes TypeScript declarations for `MdePlugin<Options>`, `PluginContext`, and `RenderOptions`. Prefix rule names and Custom Element tags with your plugin namespace to avoid collisions, since browsers share a single Custom Elements registry per page even though each engine's parser is isolated.

Plugins execute JavaScript with your app's privileges. Only install plugins from trusted sources, keep raw HTML disabled for untrusted documents, and call `markdown.utils.escapeHtml()` before interpolating token text into HTML.

### Creating a Mermaid-style plugin

Use `registerFence('flow', 'demo-flow')` when a plugin reads from a triple-backtick code fence with a language identifier, such as:

````markdown
```flow
Markdown -> Plugin -> Preview
```
````

```js
import { createEngine } from '@winai/mde'
import { FlowElement } from './flow-element.js'

const flowPlugin = {
  name: 'example-flow',
  setup({ registerFence }) {
    if (!customElements.get('example-flow'))
      customElements.define('example-flow', FlowElement)
    registerFence('flow', 'example-flow')
  },
}

const engine = createEngine().use(flowPlugin)
```

Inside `connectedCallback()`, read the fence content from `this.textContent` and the language plus info string from `this.dataset.info` (for example, `flow compact`). MDE escapes content and options before passing them to the element; use `textContent` when displaying text, or a renderer safe for untrusted input when drawing diagrams.

Language names are case-insensitive. Registrations apply only to the engine where the plugin is installed; unregistered languages continue to render as regular code blocks. Mermaid uses the same mechanism—to replace the Mermaid renderer, register `mermaid` with a new tag (the last registration wins).

Select **Plugins** in the Playground to try `flow`. Separate steps with `->` or `→`; the diagram stacks vertically in narrow containers or when there are more than four steps. See the implementation in `examples/flow-plugin.js`.

### Block and inline directives

Use directives when a component needs to receive already-rendered Markdown content. Register directive names with Custom Elements inside `setup()`.

```js
const directives = {
  name: 'acme-directives',
  setup({ registerBlockDirective, registerInlineDirective }) {
    registerBlockDirective('notice', 'acme-notice')
    registerInlineDirective('badge', 'acme-badge', {
      attributes: {
        variant: { required: true, values: ['muted', 'accent'] },
      },
    })
  },
}
```

Register `acme-notice` with `customElements.define()` and render its Markdown children via `<slot>`. In this example, the badge reads the attribute passed from Markdown and projects its content through a slot:

```js
customElements.define(
  'acme-badge',
  class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return
      const badge = document.createElement('mark')
      badge.style.background =
        this.dataset.variant === 'accent' ? '#fce388' : '#e5e7eb'
      badge.append(document.createElement('slot'))
      this.attachShadow({ mode: 'open' }).append(badge)
    }
  },
)
```

```markdown
:::: notice {variant="warning"}
**Review before publishing** :badge[Draft]{variant=muted}

::: notice

- Nested blocks still support Markdown
  :::
  ::::
```

- Directive names use lowercase letters, digits, and hyphens, starting with a letter.
- Block directives open with at least three colons followed by the name, and close with at least as many colons on their own line. When nesting, use more colons for the outer block than the inner block. Colon lines inside code fences are treated as code.
- Inline directives use `:name[text]`. The text supports inline Markdown such as bold and italic; escape square brackets with a backslash.
- Options use `{key=value key2="multiple words"}` with unquoted, single-quoted, or double-quoted values. MDE exposes them as escaped `data-*` attributes (e.g., read `variant` via `this.dataset.variant`).
- Unregistered names remain plain Markdown. Registering the same name twice in the same category replaces the previous handler for that engine. Plugins passing `options.attributes` can declare allowed keys, set `required: true` for non-empty values, and restrict allowed values with `values`.

### Front matter and post-render hook

Enable front matter from a plugin with `enableFrontMatter()`, then place a YAML mapping fenced by `---` at the first line of the document.

```markdown
---
title: User guide
toc: true
---

# Getting started
```

```js
import { createEngine } from '@winai/mde'

const engine = createEngine().use({
  name: 'acme-document-metadata',
  setup({ enableFrontMatter, afterRender }) {
    enableFrontMatter()
    afterRender(({ root, env }) => {
      const title = env.frontMatter?.title
      if (typeof title === 'string') root.setAttribute('aria-label', title)
    })
  },
})

const env = {}
engine.render(source, document.querySelector('#post'), { env })
console.log(env.frontMatter)
```

Parsed data is available on `env.frontMatter` and stripped from the rendered body. Line numbers are preserved so task events still match the source. If a closed YAML block is invalid, MDE keeps the raw text in place and reports the error in `env.frontMatterError`. Nested mappings are supported; YAML aliases are disabled.

`afterRender(callback)` runs synchronously in registration order after component overrides are applied and before the document is mounted into `target`. Use `root` to inspect the tree, build a table of contents, or set attributes from metadata. Layout measurements are not yet available at this stage, and async-loaded components may not be ready yet.

Select **Plugin directives** in the Playground to test both directive types, front matter, a table of contents, and `flow` code fences in a single document. See the code in `examples/directives-plugin.js`.
