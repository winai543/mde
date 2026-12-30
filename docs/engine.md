# Engine API

Use `createEngine()` when you need full control over rendering, events, or plugin registration from JavaScript.

## Installing and rendering

In a Vite app, install from this directory with `npm install /path/to/MDE`, or run `npm pack` and install the generated `.tgz` file. This example uses the local package name (not yet published to npm).

Add `<article id="post"></article><script type="module" src="/src/main.js"></script>` to `index.html`, then put the following in `src/main.js`:

```js
import { createEngine } from 'mde'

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
  dropCap: true,
})
console.log(env.diagnostics)

post.addEventListener('mde-task-change', (event) => {
  const { title, index, line, checked } = event.detail
  console.log(title, index, line, checked)
})
```

`engine.render(source, target, options?)` takes a Markdown string and a DOM element, replaces the target's contents, and immediately returns the rendered root element (`mde-document` by default). Syntax highlighting, math, and diagrams are lazy-loaded when present in the document. Call it again whenever `source` changes; open/closed states, table filters, and sort order will reset.

## Why MDE offers multiple renderers

MDE keeps your Markdown source editable while the renderer adapts it to where readers will see it. You can update the content in one place and use the Playground’s **Preview** picker to check each output before publishing.

| Renderer | What MDE gives you |
| --- | --- |
| **Web Components** | Turn Markdown into an interactive guide in a web app. MDE wires up components such as tabs, checklists, and disclosures so you can describe them in Markdown and reuse them across pages. |
| **HTML** | Move a document into an existing site or share it as a styled HTML file. MDE generates native markup you can inspect and style. The export includes readable markup and CSS, with JavaScript for interactive features such as tabs and table filters. |
| **Tailwind CSS** | Get the same native HTML with Tailwind utility classes and compiled styles included by MDE. You can inspect the classes in **Code** and use the exported file directly from disk. |
| **MJML** | Reuse the document’s content for an email. MDE generates both an editable MJML template and compiled email HTML. It adapts web components such as charts and dashboards into readable summaries or tables for email. |

For example, write a product update once and preview it as a web page with tabs. Export it as HTML for a site you control, then switch to MJML to check the email layout. The headings, copy, and links come from the same source. Interactive blocks can appear differently in email. Review the preview and its diagnostics before sending.

## Choosing a DOM renderer

Install the HTML renderer once per engine and select it for each target that needs native markup.

```js
import { createEngine } from 'mde'
import { htmlRenderer } from 'mde/renderers/html'
import { mdeUI } from 'mde/ui'

const engine = createEngine().use(htmlRenderer).use(mdeUI)
const env = {}
engine.render(source, article, { renderer: 'html', env })
engine.render(source, preview) // Web Components
```

The HTML renderer creates an `<article class="mde-document">` with native DOM children. Headings carry their own IDs. Table filters, sorting, image zoom, permalink and copy buttons, checklists, tabs, disclosures, math and diagrams run in the browser. Demos require `allowDemos: true` and run in sandboxed frames.

With MDE UI installed, the HTML renderer also handles charts, dashboards, presentations, forms, dialogs, media, layout and feedback directives. Requests and redirects from forms require `allowFormRequests: true`. Interactive templates use scoped CSS via `@scope`. Host application styles can reach these elements.

For a third-party component without an HTML handler, MDE displays the Markdown children or fenced source and adds an `unsupported-component` entry to `env.diagnostics`. Directives with only attributes have no body to display. See [renderer plugins](plugins.md#dom-renderers) to add a handler.

Call `engine.unmount(target)` when removing a view to release listeners, observers and pending requests. Rendering again into the same target automatically disposes the previous render after a successful replacement.

## Rendering with Tailwind CSS

Choose **Tailwind CSS** in the Playground to preview native HTML with Tailwind utilities, inspect the classes in **Code**, or download an interactive standalone HTML file. The exported file includes the compiled CSS and can open directly from disk.

In a browser project with a bundler that handles CSS imports, install the renderer plugin and select it when rendering. MDE includes the compiled stylesheet.

```js
import { createEngine } from 'mde'
import { tailwindRenderer } from 'mde/renderers/tailwind'

createEngine()
  .use(tailwindRenderer)
  .render(source, target, { renderer: 'tailwind' })
```

The renderer uses the same native HTML components as the HTML renderer. Its stylesheet uses the `tw:` prefix and leaves out Preflight to avoid resetting the host page. MDE compiles its own utilities with Tailwind v4 during development and packaging. Run `npm run build:tailwind` when changing the utilities in the renderer.

## Creating an email

Choose **MJML** in the Playground or install the plugin on an engine in Node.js or a browser. Save this example as `newsletter.md` and replace the example URLs with public destinations.

```markdown
---
title: Product news
preview: See what changed this week
assetBase: https://example.org/news/
webUrl: https://example.org/news/report
---
# This week

![Product update](release.jpg)

The **April release** is ready.

::: button {title="Read the report" href="report"}
:::
```

Run this ES module in Node.js without a browser or MDE UI.

```js
import { readFile, writeFile } from 'node:fs/promises'
import { createEngine } from 'mde'
import { mjmlRenderer } from 'mde/renderers/mjml'

const engine = createEngine().use(mjmlRenderer)
const source = await readFile('newsletter.md', 'utf8')
const { mjml, html, diagnostics } = await engine.renderTo(source, {
  renderer: 'mjml',
})
for (const issue of diagnostics) console.warn(issue.line, issue.message)
await writeFile('newsletter.mjml', mjml)
await writeFile('newsletter.html', html)
```

The renderer generates a 600px single-column template. By default it loads the MJML compiler on demand and validates the template in strict mode. Compilation errors reject the promise. Set `compile: false` to get only `mjml` and `diagnostics`. The email service sets the subject and sends the message.

- Options `title`, `preview`, `assetBase` and `webUrl` override the corresponding YAML fields. The first heading supplies a default title. Use `theme` to select a palette.
- Relative images and links resolve against `assetBase`. End a directory URL with a slash. Images require HTTP or HTTPS. Links also accept `mailto:` and `tel:`. Invalid destinations leave visible text and a warning.
- The `button` directive also works in both DOM renderers, where it produces a styled link. Use an absolute URL to share one destination across web and email previews.
- Charts show their data in tables or as a numeric summary, and flow diagrams become numbered steps. For a chart, flow or Mermaid diagram, supply a public image with `images: { 12: 'chart.png' }`. The key is the opening fence's line number, counting from 1 including front matter. Mermaid can also link to `webUrl`.
- Dashboard KPIs, charts and tables show a static snapshot of all records in the dashboard. Only the data used by those components appears in the email. Standalone dataset fences and speaker notes are omitted.
- Tabs become MJML accordions. Email clients that support the accordion let readers expand each panel. The panels display expanded in the fallback layout and when nested inside another text panel. Disclosures show their contents, and presentations retain their slide text.
- Forms show their instructions and field labels. Video can show a linked poster. A `webUrl` can point readers to the interactive version.

## Render options

| Option | Default | Description |
| --- | --- | --- |
| `renderer` | `web-component` | Name registered on this engine. Install `htmlRenderer` to select `html`. |
| `anchorPrefix` | Empty string | Namespaces element IDs across multiple documents on the same page, including internal links and footnotes |
| `theme` | Inherited CSS | Choose `light`, `dark`, or `ocean` |
| `allowDemos` | `false` | Enables the **Run demo** button for trusted documents |
| `allowFormRequests` | `false` | Allows MDE UI forms to call APIs and redirect after submission |
| `allowDatasetRequests` | `false` | Enables [API datasets](dashboard.md#loading-a-dataset-from-an-api) in MDE UI dashboards |
| `datasetFetch` | Browser `fetch` | Fetch-compatible function supplied by the host for dashboard API requests |
| `assetBase` | Page URL | Base URL for relative paths in MDE UI media blocks |
| `env` | New object | Read `env.diagnostics` after rendering and pass data to plugins |
| `taskStorageKey` | Empty string | Document identifier to enable `localStorage` persistence for tasks |
| `dropCap` | `false` | Enlarges the first letter of the first main paragraph |
| `dividerVariant` | `solid` | Choose `solid`, `dashed`, or `gradient` |
| `dividerLabel` | Empty string | Centered text label inside horizontal dividers |
| `bulletStyle` | Empty string | CSS `list-style-type` value such as `circle` or `square` |

## Checklist events

See the [Events API](events.md) for the full list of events and JavaScript examples.

Events always bubble up to parent elements. `line` is 1-based and `index` is 0-based, counting only tasks with the same title. When `taskStorageKey` is enabled, stored task states take precedence over the checkboxes in `source`. Use a new key to isolate datasets; renaming tasks or reordering duplicate task titles may change how stored states match. The Playground updates `source` directly via events, so it leaves `taskStorageKey` disabled.

## validate(source) and use(plugin, options?)

Use `validate()` to check directives before rendering (see [Markdown & interactive blocks](markdown.md)). Use `use()` to register plugins—it returns the engine for chaining (see [Authoring plugins](plugins.md) for the `setup()` API).
