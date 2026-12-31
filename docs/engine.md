# Engine API

Use `createEngine()` when you need full control over rendering, events, or plugin registration from JavaScript.

## Installing and rendering

Run `npm install @winai/mde` in your Vite app to install the engine. [Package on npmjs](https://www.npmjs.com/package/@winai/mde)

Add `<article id="post"></article><script type="module" src="/src/main.js"></script>` to `index.html`, then put the following in `src/main.js`:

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
import { createEngine } from '@winai/mde'
import { htmlRenderer } from '@winai/mde/renderers/html'
import { mdeUI } from '@winai/mde/ui'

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
import { createEngine } from '@winai/mde'
import { tailwindRenderer } from '@winai/mde/renderers/tailwind'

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
import { createEngine } from '@winai/mde'
import { mjmlRenderer } from '@winai/mde/renderers/mjml'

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
- Relative images and links resolve against `assetBase`. Set `defaultAssetBase` to supply a fallback when neither the options nor the front matter provides `assetBase`. End a directory URL with a slash and use a host that email recipients can reach. Images require HTTP or HTTPS. Links also accept `mailto:` and `tel:`. Links such as `#release-timeline` can jump to headings in email clients that support fragment links. Invalid destinations leave visible text and a warning.
- The `button` directive also works in both DOM renderers, where it produces a styled link. Use an absolute URL to share one destination across web and email previews.
- Charts show their data in tables or as a numeric summary. Flow diagrams and continuous Mermaid flowchart chains with plain labels use step cards connected by arrows. Short, top-level left-to-right flows can run horizontally in wider previews and compatible email clients. The stacked layout fits narrow views and provides a fallback when responsive styles are unavailable. For a chart, flow or Mermaid diagram, supply a public image with `images: { 12: 'chart.png' }`. The key is the opening fence's line number, counting from 1 including front matter. More complex Mermaid diagrams can also link to `webUrl`.
- Equations render as email-safe HTML for common notation, including superscripts, subscripts, fractions, roots, and operator limits. More complex notation falls back to escaped TeX with a diagnostic. Supply a public image for a display equation with `images: { 5: 'equation.png' }`, using the line of its opening `$$` delimiter.
- Dashboard KPIs, charts and tables show a static snapshot of all available records. Dataset fences supply data to these components. Tables generated from data with five or more columns show each record as a group of labels and values. Use `email-description` on a dashboard or panel to adapt its description for email, or set it to an empty string to omit the description. Set `webUrl` to link to the interactive dashboard.
- Presentations show each slide as a section, with slide columns stacked in reading order. Speaker notes only appear if the author sets `email=true` on that notes block. Set `webUrl` to link to the full presentation.
- Timelines show milestones in source order on a vertical track. Each card displays the optional date, title and Markdown details. Use a standalone `milestone` for a single event.
- Tabs and collapsed, top-level disclosures become MJML accordions. Email clients that support the accordion let readers expand each panel. The panels display expanded in the fallback layout and when nested inside another text panel.
- Inline spoilers omit their answer from the email by default. Set `webUrl` to link to the web version or set `email=true` on the spoiler to show its content immediately in the email.
- Demos render their Markdown description and direct `email-summary` blocks as static email content. Set the demo's `href` to add a text link to the interactive version. For a demo without a description or summary, the document's `webUrl` can supply a fallback link. The executable demo fence is excluded from the email.
- Galleries show each image in order. A `picture` uses its fallback `src` or an unconditional source. Use PNG, JPEG, or GIF for images aimed at a broad range of email clients. Audio, video, embeds, and files link to their public URLs or to `webUrl` when provided as a fallback. Videos can show a linked poster and links to caption files.
- Forms summarize each field's type, required status, options, and relevant limits. Set the form's `href` to add a text link to its public page. An `email-summary` block replaces the form's description in email. Dialogs show their messages, and prompts also show the expected input and whether it is required. A dialog's explicit `href` adds a text link to its web version.
- QR and barcode directives show their labels and values as text. Set `src` to a public PNG containing the same code, or supply an image via `images` keyed by the directive's opening line. Relative image URLs use `assetBase`.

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
