# MDE · Markdown Web Components

Convert Markdown into interactive documents in the browser. MDE parses Markdown with `markdown-it` and renders `mde-` Custom Elements. Each component uses Shadow DOM for buttons and controls while keeping HTML content in Light DOM via `<slot>`, so text selection, heading links, and external theming all work naturally.

**[Live Playground →](https://winai543.github.io/mde/)** · **[Online Documentation →](https://winai543.github.io/mde/docs/)**

![MDE mascot, a folded-corner Markdown sheet waving](public/brand/mde.webp)

Browse the [online MDE Documentation](https://winai543.github.io/mde/docs/) (or [local Markdown docs](docs/index.md)) for the getting-started guide, Markdown syntax, and API reference.

## Install from npm

With Node.js 22.14 or later, install [`@winai/mde` from npmjs](https://www.npmjs.com/package/@winai/mde) in your app.

```sh
npm install @winai/mde
```

The package includes the engine, the `<mde-viewer>` Web Component, the MDE UI plugins, and the HTML, Tailwind CSS, and MJML renderers. Start with the [engine example](#using-the-engine-in-another-project) or [Web Component example](#using-as-a-web-component).

## Why MDE

MDE lets you maintain one Markdown source and choose how to publish it. A product update can use interactive tabs on the web, ship as a styled HTML file, and supply the content for an email. You can switch renderers in the Playground to see how each format handles the same headings, links, and content blocks. [See how MDE’s renderers work](docs/engine.md#why-mde-offers-multiple-renderers).

See how teams can publish release updates, onboard staff, share operational reports, and collect requests. [MDE in practice](docs/use-cases.md)

## Example projects

Explore full starter repositories built with `@winai/mde`:

- **[mde-blogs](https://github.com/winai543/mde-blogs)** — Blog platform powered by MDE Markdown documents.
- **[mde-email](https://github.com/winai543/mde-email)** — Email and newsletter workflow using MDE's MJML renderer.
- **[mde-wiki](https://github.com/winai543/mde-wiki)** — Knowledge base and wiki built with MDE.

### From Markdown to an email

Write the announcement once. MDE turns its headings and copy into email-safe MJML, and turns tabs into expandable email sections.

```markdown
---
title: Fieldnote is here
preview: A calmer way to keep your team in sync
webUrl: https://example.com/fieldnote
---
# Meet Fieldnote

Plan the week together, with **less busywork** and a clearer view of what matters.

:::: tabs {label="See what’s inside"}
::: tab {title="Plan"}
Bring notes and next steps into one shared space.
:::
::: tab {title="Share"}
Give everyone a useful view of the work ahead.
:::
::::

::: button {title="Explore Fieldnote" href="https://example.com/fieldnote"}
:::
```

Save the source as `fieldnote.md`, then compile it to an editable `.mjml` template and ready-to-send `.html` file:

```js
import { readFile, writeFile } from 'node:fs/promises'
import { createEngine } from '@winai/mde'
import { mjmlRenderer } from '@winai/mde/renderers/mjml'

const engine = createEngine().use(mjmlRenderer)
const markdown = await readFile('fieldnote.md', 'utf8')
const { mjml, html, diagnostics } = await engine.renderTo(markdown, {
  renderer: 'mjml',
})

for (const issue of diagnostics) console.warn(`Line ${issue.line}: ${issue.message}`)
await writeFile('fieldnote.mjml', mjml)
await writeFile('fieldnote.html', html)
```

The generated MJML is a complete template. Paste it into an MJML renderer, or open `fieldnote.mjml` in an editor and render it there:

```xml
<mjml>
  <mj-head>
    <mj-title>Fieldnote is here</mj-title>
    <mj-preview>A calmer way to keep your team in sync</mj-preview>
    <mj-attributes>
      <mj-all font-family="Arial, sans-serif" />
      <mj-text color="#303342" font-size="16px" line-height="1.6" />
      <mj-table color="#303342" font-size="14px" />
      <mj-button background-color="#6543d4" color="#ffffff" border-radius="6px" />
      <mj-divider border-color="#dedee7" border-width="1px" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#f4f5f9" width="600px">
    <mj-section background-color="#ffffff" padding="20px 0">
      <mj-column>
        <mj-text><h1 style="margin:0;line-height:1.25">Meet Fieldnote</h1></mj-text>
        <mj-text><p style="margin:0">Plan the week together, with <strong>less busywork</strong> and a clearer view of what matters.</p></mj-text>
        <mj-text><p><strong>See what’s inside</strong></p></mj-text>
        <mj-accordion border="1px solid #dedee7" font-family="Arial, sans-serif" icon-width="16px" icon-height="16px">
          <mj-accordion-element>
            <mj-accordion-title background-color="#f3f1fb" color="#303342" font-size="16px" font-weight="bold">Plan</mj-accordion-title>
            <mj-accordion-text background-color="#ffffff" color="#303342" font-size="16px" line-height="160%"><p style="margin:0">Bring notes and next steps into one shared space.</p></mj-accordion-text>
          </mj-accordion-element>
          <mj-accordion-element>
            <mj-accordion-title background-color="#f3f1fb" color="#303342" font-size="16px" font-weight="bold">Share</mj-accordion-title>
            <mj-accordion-text background-color="#ffffff" color="#303342" font-size="16px" line-height="160%"><p style="margin:0">Give everyone a useful view of the work ahead.</p></mj-accordion-text>
          </mj-accordion-element>
        </mj-accordion>
        <mj-button href="https://example.com/fieldnote">Explore Fieldnote</mj-button>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>
```

MDE carries the same source into the web preview and email output, while adapting interactive content to email-friendly markup. [See the MJML renderer guide](docs/engine.md#creating-an-email) for image URLs, options, and content support.

## Quick start

Try MDE directly in the online [Playground](https://winai543.github.io/mde/). To run the Playground from a source checkout, use Node.js 22.14+ and run these commands in the repository directory.

```sh
npm ci
npm run dev
```

Open the URL shown by Vite, then select **Quick start** to edit an example right away, or choose **Blank document** and paste the Markdown below. On narrow screens, you can switch between **Editor** and **Preview**.

~~~~markdown
# Release notes

::: callout {type=tip title="Before publishing"}
Run the tests and review the changes.
:::

:::: tabs {label="Installation commands"}
::: tab {title="npm"}
```sh
npm install @winai/mde
```
:::
::: tab {title="pnpm"}
```sh
pnpm add @winai/mde
```
:::
::::

- [ ] Publish the release
~~~~

Select **Product guide** to explore a workspace setup guide featuring step-by-step instructions, tabbed invitation methods, an interactive permissions picker, a checklist, and a filterable status table. The source file is in [examples/product-guide.md](examples/product-guide.md).

Open **Docs** in the Playground for a quick overview, then click the link to open the full documentation center at `/docs/`. When running Vite, you can also open `.md` file URLs directly.

- **Sync scroll** scrolls both panes proportionally to the document length.
- Check off tasks in the Preview to update the checkboxes in the Markdown source immediately.
- **Reset** restores the original source of the current example (use Undo to revert).
- **Export .md** downloads the current Markdown source; images referenced by URL keep their original links.
- **Export .html** downloads a self-contained HTML file with CSS and JavaScript that opens directly in any browser.
- Edits to each example are kept in memory until the page reloads, so export before closing the tab.

Run `npm run build` to build the site into `dist/`, and `npm test` to run the Playwright test suite (after installing Chromium with `npx playwright install chromium`). The test suite verifies keyboard navigation, the accessibility tree, HTML sanitization, and opening exported HTML files directly from disk.

## Using the engine in another project

After [installing the package](#install-from-npm), add `<article id="post"></article><script type="module" src="/src/main.js"></script>` to your Vite app's `index.html`, then put the following in `src/main.js`.

```js
import { createEngine } from '@winai/mde'

const engine = createEngine()

const post = document.querySelector('#post')
const source = "# Today's notes\n\n- [ ] Read the guide"
const env = {}
const root = engine.render(source, post, {
  theme: 'ocean',
  env,
  anchorPrefix: 'post-42-',
  taskStorageKey: 'post-42',
  dividerVariant: 'gradient',
  dividerLabel: '✦',
  bulletStyle: 'square',
  dropCap: true
})
console.log(env.diagnostics)

post.addEventListener('mde-task-change', event => {
  const { title, index, line, checked } = event.detail
  console.log(title, index, line, checked)
})
```

`engine.render(source, target, options?)` takes a Markdown string and a DOM element, replaces the target's contents, and immediately returns `mde-document`. Syntax highlighting, math, and diagrams are lazy-loaded when present in the document. Call it again whenever `source` changes; open/closed states, table filters, and sort order will reset.

| Option | Default | Description |
| --- | --- | --- |
| `anchorPrefix` | Empty string | Namespaces element IDs across multiple documents on the same page, including internal links and footnotes |
| `theme` | Inherited CSS | Choose `light`, `dark`, or `ocean` |
| `allowDemos` | `false` | Enables the **Run demo** button for trusted documents |
| `env` | New object | Read `env.diagnostics` after rendering and pass data to plugins |
| `taskStorageKey` | Empty string | Document identifier to enable `localStorage` persistence for tasks |
| `dropCap` | `false` | Enlarges the first letter of the first main paragraph |
| `dividerVariant` | `solid` | Choose `solid`, `dashed`, or `gradient` |
| `dividerLabel` | Empty string | Centered text label inside horizontal dividers |
| `bulletStyle` | Empty string | CSS `list-style-type` value such as `circle` or `square` |

Events always bubble up to parent elements. `line` is 1-based and `index` is 0-based, counting only tasks with the same title. When `taskStorageKey` is enabled, stored task states take precedence over the checkboxes in `source`. Use a new key to isolate datasets; renaming tasks or reordering duplicate task titles may change how stored states match. The Playground updates `source` directly via events, so it leaves `taskStorageKey` disabled.

## Using as a Web Component

In a Vite app with `@winai/mde` installed, add `import '@winai/mde/viewer'` to your main JavaScript file to register `<mde-viewer>` with the browser.

```html
<mde-viewer theme="ocean">
  <script type="text/markdown">
# User guide

- [ ] Read installation steps
- [ ] Try it out
  </script>
</mde-viewer>

<mde-viewer src="/docs/product-guide.md" ui></mde-viewer>
```

Place files where your server serves them as Markdown (for example, `public/docs/product-guide.md` in a Vite app). Relative links and images resolve against the source file's location; cross-origin files must allow CORS for your app.

`ui` is a boolean attribute. Add it when using MDE UI plugins such as `:badge[Beta]`, `::: card`, or `flow` code fences. The component loads the UI plugin suite when this attribute is present; remove the attribute to disable it.

You can set Markdown from JavaScript using the `markdown` property, which takes precedence over `src` and inline Markdown. Set it to `null` to fall back to the HTML attributes or inline script.

```js
import '@winai/mde/viewer'

const viewer = document.querySelector('mde-viewer')
viewer.addEventListener('mde-render', ({ detail }) => {
  console.log(detail.env.diagnostics)
})
viewer.addEventListener('mde-error', ({ detail }) => {
  console.error(detail.error)
})
viewer.markdown = '# Updated document'
```

Use `theme="light"`, `theme="dark"`, or `theme="ocean"` to pick a theme, `anchor-prefix` to keep heading IDs stable across page loads, and `task-storage-key` to persist checklist state.

## MDE UI

![MDE UI mascot holding a turquoise tab panel](public/brand/mde-ui.webp)

Enable the official UI plugin suite with `.use(mdeUI)` on an existing engine, or create a new engine as shown below:

```js
import { createEngine } from '@winai/mde'
import { mdeUI } from '@winai/mde/ui'

const engine = createEngine().use(mdeUI)
engine.render(':badge[Ready] Press :kbd[Enter] to ==get started==', document.querySelector('#post'))
```

Select **MDE UI** in the Playground to try the [example](examples/mde-ui.md) and export HTML with the plugins bundled.

The suite includes 26 plugins covering presentations, diagrams, charts, content boxes, card layouts, stat metrics, progress bars, timelines, and spoilers. To enable paragraph side-bars or disable the outline, pass options such as `.use(mdeUI, { paragraph: true, outline: false })`. To use only flow diagrams, import `flowPlugin` from `@winai/mde/ui` and call `.use(flowPlugin)`. See the [full list of plugins and options](ui/README.md).

For projects already on MDE 1.x that want a separate package, run `npm pack ./ui` from the MDE directory, install the resulting archive with `npm install /path/to/mde-ui-1.1.1.tgz` in your app, and update the import to `import { mdeUI } from 'mde-ui'`. The add-on shares the existing engine via a peer dependency.

## Interactive blocks and directive validation

| Directive | Options | Content |
| --- | --- | --- |
| `callout` | `type` (`note`, `tip`, `info`, `warning`, `caution`, or `important`) and text `title` | Standard Markdown; `type` defaults to `note` |
| `tabs` | `label` for the tab group name | One or more `tab` blocks |
| `tab` | `title` (required) for the tab label | Tab Markdown, nested directly inside `tabs` |
| `steps` | `label` for the step list name | One or more `step` blocks |
| `step` | `title` (required) for the step heading | Step Markdown, nested directly inside `steps` |
| `demo` | `title` for the preview heading | One direct code fence (`html`, `js`, or `javascript`); optional Markdown description |

Focus tabs with `Tab`, switch between tabs with the Left and Right arrow keys, jump to the first or last tab with `Home` and `End`, and press `Tab` to move into the active panel. Table filters announce the matching row count, and column headers expose their sort order.

Select **Demo calculator** in the Playground to estimate pricing by choosing presets, adjusting hours, and adding contingency. Toggle between **Preview** and **Code** to inspect or copy the code while preserving your current inputs. **Fit**, **Tablet**, and **Phone** resize the preview width within the available space. **Run again** restarts the demo, and **Clear preview** stops and closes it.

`engine.validate(source)` validates directives against the engine's registered plugins without needing a DOM target. `engine.render(source, target, { env })` populates the same diagnostics in `env.diagnostics` on every render. Each entry contains `directive`, `code`, a 1-based `line`, and a `message` explaining how to fix it. In the Playground, open **Directive issues** and click a line number to jump straight to that line in the editor.

```js
const issues = engine.validate('::: callout {type=urgent}\nCheck the list\n:::')
console.log(issues[0])
// { directive: 'callout', code: 'invalid-value', line: 1, message: '...' }
```

When option syntax is malformed, MDE preserves the text in the document. When a value fails schema validation, MDE reports a diagnostic and falls back to the component default. Duplicate options use the first value. Unclosed blocks terminate at their parent block boundary or the end of the document.

## Plugins for developers

Each engine created with `createEngine()` maintains its own parser, plugins, and component overrides. Register plugins with `engine.use()` before rendering.

```js
import { createEngine } from '@winai/mde'

const engine = createEngine().use({
  name: 'acme-heading',
  setup({ overrideComponent }, { tag }) {
    overrideComponent('mde-heading', tag)
  },
}, { tag: 'acme-heading' })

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

~~~~markdown
```flow
Markdown -> Plugin -> Preview
```
~~~~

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
customElements.define('acme-badge', class extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    const badge = document.createElement('mark')
    badge.style.background = this.dataset.variant === 'accent' ? '#fce388' : '#e5e7eb'
    badge.append(document.createElement('slot'))
    this.attachShadow({ mode: 'open' }).append(badge)
  }
})
```

~~~~markdown
:::: notice {variant="warning"}
**Review before publishing** :badge[Draft]{variant=muted}

::: notice
- Nested blocks still support Markdown
:::
::::
~~~~

- Directive names use lowercase letters, digits, and hyphens, starting with a letter.
- Block directives open with at least three colons followed by the name, and close with at least as many colons on their own line. When nesting, use more colons for the outer block than the inner block. Colon lines inside code fences are treated as code.
- Inline directives use `:name[text]`. The text supports inline Markdown such as bold and italic; escape square brackets with a backslash.
- Options use `{key=value key2="multiple words"}` with unquoted, single-quoted, or double-quoted values. MDE exposes them as escaped `data-*` attributes (e.g., read `variant` via `this.dataset.variant`).
- Unregistered names remain plain Markdown. Registering the same name twice in the same category replaces the previous handler for that engine. Plugins passing `options.attributes` can declare allowed keys, set `required: true` for non-empty values, and restrict allowed values with `values`.

### Front matter and post-render hook

Enable front matter from a plugin with `enableFrontMatter()`, then place a YAML mapping fenced by `---` at the first line of the document.

~~~~markdown
---
title: User guide
toc: true
---

# Getting started
~~~~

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

## Components

| Markdown | Component | Behavior |
| --- | --- | --- |
| Document | `mde-document` | Document boundary and theme scope |
| H1–H6 | `mde-heading` | Generates IDs (including Unicode/Thai), deduplicates with suffixes, adds anchor link and copy button |
| Paragraph | `mde-paragraph` | Controls measure, line height, and drop cap |
| Horizontal rule | `mde-divider` | Configurable variant and centered label |
| List | `mde-list` | Preserves `ol`, `ul`, `li`, and nesting |
| Task list | `mde-task-list`, `mde-task-item` | Interactive checkboxes with change events |
| Inline code | `mde-inline-code` | Click to copy |
| Code block | `mde-code-block` | Highlight.js common bundle, line numbers, copy button, and line wrapping |
| Blockquote | `mde-callout` | Supports `quote`, `tip`, `note`, `info`, `important`, `warning`, and `caution` |
| Table | `mde-table` | Horizontal scroll, search filter, and column sorting |
| Link | `mde-link` | Shows destination on hover; opens external links in a new tab |
| Image | `mde-image` | Lazy loads near viewport, uses `title` or `alt` as caption, click-to-zoom (except linked images) |
| Footnote | `mde-footnote` | Displays popover on hover or focus |
| Diagram | `mde-mermaid` | Zoom with `+`/`-` and drag to pan |
| Math | `mde-math` | KaTeX inline and display equations |
| Collapsible | `mde-details` | Uses native `<details>` and `<summary>` |

`strong`, `em`, `s`, and table sub-elements remain native HTML to minimize Shadow Root overhead. Use the render API to generate the internal structure each component expects.

## Syntax examples

Add line ranges in curly braces after the language name. Unrecognized languages render as plain text.

~~~~markdown
```js {1,3-4}
const a = 1
const b = 2
const c = a + b
console.log(c)
```

> [!TIP]
> Helpful advice

Read more in the footnote[^1].

[^1]: Additional details

$E=mc^2$

$$
a^2 + b^2 = c^2
$$

```mermaid
flowchart LR
  A[Markdown] --> B[Preview]
```

<details>
<summary>Read more</summary>

**Markdown** content
</details>
~~~~

Write `<details>` across separate lines as shown above. Use `<details open>` to expand it by default. Plain-text summaries and single-level disclosures are supported.

## Themes

Choose `light`, `dark`, or `ocean` via `render(..., { theme })` or the theme toggle in the Playground. Set `root.dataset.theme = 'dark'` to switch themes while keeping active tabs and table filters intact. When using a preset, set CSS custom properties directly on `mde-document` to override preset colors:

```css
#post > mde-document {
  --mde-font: system-ui, sans-serif;
  --mde-mono: monospace;
  --mde-size: 16px;
  --mde-leading: 1.8;
  --mde-measure: 70ch;
  --mde-heading: #171726;
  --mde-text: #38384a;
  --mde-accent: #6543d4;
  --mde-border: #dedee7;
  --mde-muted: #79798d;
}
```

## Publishing as HTML

Pick a theme and click **Export .html** in the Playground. Double-click `mde-document.html` to open it in a browser, share it with others, or upload it as a single file to any static host.

The exported HTML embeds CSS, JavaScript, math fonts, and the bundled images for the **Media & details** example. Themes, sample plugins, tabs, tables, math, diagrams, and demos all work when opened directly from disk. External image URLs still load from their origin, while other relative image paths resolve relative to the HTML file's location. Checklist state starts from the exported Markdown and persists when the browser allows `localStorage`.

## Scope and limitations

- Targets browsers and bundlers supporting ESM, CSS, and dynamic imports; no SSR.
- Requires HTTPS or `localhost` for the Clipboard API to work.
- Raw HTML is disabled except for the supported `<details>` format, and parser HTML output is sanitized with DOMPurify before rendering. Mermaid runs in strict mode with separate SVG sanitization. External images still make requests to their origin hosts.
- Enable `allowDemos` only for trusted documents. The Playground and exported HTML enable this option. Demo code only runs when clicked, inside a sandboxed cross-origin iframe with a Content Security Policy restricting resource loading. Users should still review code before running it, as demos can execute JavaScript and navigate within their own iframe.
- When accepting documents from untrusted sources, enforce size limits and image-source policies in your application before rendering. The engine processes the entire document on the main thread.

## Contributing

Read the setup and testing instructions in the [Contributing Guide](CONTRIBUTING.md). This project is licensed under the [MIT License](LICENSE).

See the background on both mascot illustrations in [Brand Assets Notes](public/brand/README.md).
