# MDE UI

The official UI plugin suite is included in [`@winai/mde` on npmjs](https://www.npmjs.com/package/@winai/mde).

```sh
npm install @winai/mde
```

```js
import { createEngine } from '@winai/mde'
import { mdeUI } from '@winai/mde/ui'

const engine = createEngine().use(mdeUI)
engine.render(':badge[Ready] Press :kbd[Enter] to ==get started==', document.querySelector('#post'), { theme: 'ocean' })
```

If you installed the separate `mde-ui` archive built with `npm pack ./ui`, import `mdeUI` from `mde-ui`. Use one import path per engine. Styles are included.

## Plugin list

Click any plugin name below to jump to its example, then press **Copy** on the code block. All Markdown snippets work in the Playground when **MDE UI** is enabled in the Preview header.

| Option | Plugin | Syntax |
| --- | --- | --- |
| [highlight](#highlight) | `highlightPlugin` | `==text==` |
| [flow](#flow) | `flowPlugin` | `flow` code fence with steps separated by `->` or `→` |
| [chart](#chart) | `chartPlugin` | `chart` code fence with JSON data for 13 chart types |
| [dashboard](#dashboard) | `dashboardPlugin` | `::: dashboard`, `::: panel`, and `::: kpi` for dashboards |
| [presentation](#presentation) | `presentationPlugin` | `::: presentation` and `::: slide` for interactive slide decks |
| [notice](#notice) | `noticePlugin` | `::: notice {variant=warning}` (`accent` or `warning`) |
| [badge](#badge) | `badgePlugin` | `:badge[Beta]{variant=muted}` (`accent` or `muted`) |
| [kbd](#kbd) | `kbdPlugin` | `:kbd[Ctrl] + :kbd[S]` |
| [card](#card) | `cardPlugin` | `::: card {title="Title"}` (title required) |
| [disclosure](#disclosure) | `disclosurePlugin` | `::: disclosure {title="Question" open=true}` (title required; collapsed by default) |
| [hero](#hero) | `heroPlugin` | `::: hero {eyebrow="Guide"}` with Markdown heading and copy inside |
| [grid](#grid) | `gridPlugin` | `::: grid {columns=3}` arranges child blocks into 2 or 3 responsive columns |
| [metric](#metric) | `metricPlugin` | `::: metric {label="Articles" value="12"}` |
| [progress](#progress) | `progressPlugin` | `::: progress {label="Reviewed" value=12 max=15}` (`max` defaults to 100) |
| [timeline](#timeline) | `timelinePlugin` | `::: timeline {label="Schedule"}` wraps milestone blocks |
| [milestone](#milestone) | `milestonePlugin` | `::: milestone {title="Launch" date=2026-12-28}` standalone or inside a timeline |
| [quote](#quote) | `quotePlugin` | `::: quote {by="Docs team"}` blockquote with attribution |
| [figure](#figure) | `figurePlugin` | `::: figure {caption="Test results"}` adds a caption to images, tables, or diagrams |
| [tag](#tag) | `tagPlugin` | `:tag[Docs]{tone=accent}` (`accent` or `neutral`) |
| [samp](#samp) | `sampPlugin` | `:samp[Build complete]` program output |
| [spoiler](#spoiler) | `spoilerPlugin` | `:spoiler[Answer]{label="Reveal"}` hides text until clicked |
| [forms](#forms) | `formPlugin` | `::: form` with inputs, textarea, select, and fieldset |
| [dialogs](#dialogs) | `dialogPlugin` | `:alert[…]`, `:confirm[…]`, and `:prompt[…]` |
| [media](#media) | `mediaPlugin` | `::: audio`, `::: video`, `::: picture`, `::: gallery`, `::: embed`, and `::: file` |
| [qrcode](#qrcode) | `qrcodePlugin` | `::: qrcode {value="https://example.com/check-in"}` |
| [barcode](#barcode) | `barcodePlugin` | `::: barcode {value="MDE-2027-001" format=CODE128}` |
| [outline](#outline) | `documentOutlinePlugin` | Reads YAML front matter (`title` for accessible label, `toc: true` for H2–H3 outline) |
| [paragraph](#paragraph) | `paragraphPlugin` | Adds a side accent bar to every paragraph via component override (disabled by default) |

## Copy-paste examples

### qrcode

Encode a URL or text in a QR code. Set `value` to the payload and add an optional `label` for the caption. The code is generated locally in the browser and the value remains selectable as text.

```markdown
::: qrcode {value="https://example.com/check-in" label="Event check-in"}
:::
```

### barcode

Encode a value as a linear barcode. `format` defaults to `CODE128`. Supported formats are `CODE128`, `CODE39`, `EAN13`, `EAN8`, and `UPC` (UPC-A). Keep values as strings to preserve leading zeros.

```markdown
::: barcode {value="5901234123457" format=EAN13 label="Product code"}
:::
```

Both components work in the Playground, `<mde-viewer ui>`, and exported HTML. For MJML, set `src` to a public PNG that encodes the same `value`. A relative `src` uses the email's `assetBase`. You can also pass the PNG through the renderer's `images` option using the directive's opening line. The email keeps the label and value as text for readers who have images turned off. Update the PNG when you change the encoded value.

### highlight

Highlight a word or phrase inside a paragraph.

```markdown
Draft saved. Status: ==Ready for review==
```

### flow

Draw a step diagram using a `flow` code fence with `->` or `→` between steps.

~~~~markdown
```flow
Draft -> Review -> Publish
```
~~~~

### chart

Use a `chart` code fence containing JSON with `type` and data. Charts include a legend and a **Chart data** menu for inspecting raw values. Works in the Playground, `<mde-viewer ui>`, and **Export .html**.

| Type | Required data |
| --- | --- |
| `bar`, `line`, `area`, `horizontal-bar`, `stacked-bar`, `heatmap` | `labels` and `series`, each with `name` and `values` matching the length of `labels` |
| `pie`, `donut` | `labels` and `values` of equal length; non-negative numbers with at least one value > 0 |
| `scatter` | `series`, each with `name` and `points` as `[x, y]` numeric pairs |
| `combo` | Same as `bar`, with `type: "bar"` or `"line"` on each series; all series share the Y axis |
| `histogram` | `values` as numeric samples; optional `bins` (1–100) |
| `sparkline` | `values` in sequence; optional `labels` of equal length |
| `gauge` | `value` between `min` and `max` (default 0–100); optional `target` marker in the same range |

Add `title` for a chart heading, and `xLabel` / `yLabel` for axis titles. Use JSON numbers such as `24`.

**Bar** — Compare values across categories; supports multiple series and negative values.

~~~~markdown
```chart
{
  "type": "bar",
  "title": "Monthly orders",
  "labels": ["Jan", "Feb", "Mar", "Apr"],
  "series": [
    {"name": "Online", "values": [24, 37, 29, 48]},
    {"name": "In-store", "values": [18, 25, 32, 30]}
  ]
}
```
~~~~

**Line** — Track trends across X-axis labels.

~~~~markdown
```chart
{
  "type": "line",
  "title": "Weekly visitors",
  "labels": ["Week 1", "Week 2", "Week 3", "Week 4"],
  "series": [
    {"name": "Visitors", "values": [140, 180, 165, 230]}
  ]
}
```
~~~~

**Area** — Line chart with shaded area down to the zero baseline.

~~~~markdown
```chart
{
  "type": "area",
  "title": "Documents read",
  "labels": ["Mon", "Tue", "Wed", "Thu", "Fri"],
  "series": [
    {"name": "Docs", "values": [18, 25, 22, 33, 43]}
  ]
}
```
~~~~

**Pie** — Show category proportions as a circle.

~~~~markdown
```chart
{
  "type": "pie",
  "title": "Document types",
  "labels": ["Guides", "Examples", "API"],
  "values": [12, 8, 5]
}
```
~~~~

**Donut** — Show proportions with the total displayed in the center.

~~~~markdown
```chart
{
  "type": "donut",
  "title": "Traffic channels",
  "labels": ["Search", "Direct", "Referral"],
  "values": [52, 28, 20]
}
```
~~~~

**Scatter** — Compare two numeric variables as `[x, y]` coordinate pairs.

~~~~markdown
```chart
{
  "type": "scatter",
  "title": "Reading time vs. length",
  "xLabel": "Pages",
  "yLabel": "Minutes",
  "series": [
    {"name": "Guides", "points": [[2, 4], [5, 8], [7, 13], [8, 12]]},
    {"name": "Examples", "points": [[2, 3], [4, 6], [6, 7], [8, 9]]}
  ]
}
```
~~~~

#### Dashboard charts

The [Dashboard layout](../examples/dashboard.md) example shows the charts below together in one layout. Edit any snippet and drop it into your own dashboard.

**Horizontal bar** — Ideal for long category labels with values along the X axis.

~~~~markdown
```chart
{"type":"horizontal-bar","title":"Sales by channel","labels":["Online","In-store"],"series":[{"name":"Sales","values":[140,92]}]}
```
~~~~

**Stacked bar** — Compare totals and their breakdown per category; positive and negative values stack separately from zero.

~~~~markdown
```chart
{
  "type":"stacked-bar",
  "labels":["Jan","Feb","Mar"],
  "series":[{"name":"Online","values":[28,35,42]},{"name":"In-store","values":[18,23,22]}]
}
```
~~~~

**Combo** — Combine bars and lines on the same axis, such as actuals vs. target.

~~~~markdown
```chart
{
  "type":"combo",
  "labels":["Jan","Feb","Mar"],
  "series":[
    {"name":"Actual","type":"bar","values":[46,58,64]},
    {"name":"Target","type":"line","values":[50,55,60]}
  ]
}
```
~~~~

**Histogram** — Bin numeric samples into equal-width intervals; the upper bound is included in the last bin.

~~~~markdown
```chart
{"type":"histogram","title":"Delivery time (days)","values":[1,2,2,2,3,3,4,4,5,6],"bins":5}
```
~~~~

**Heatmap** — Each series is a row; `labels` define the column headers.

~~~~markdown
```chart
{
  "type":"heatmap",
  "title":"Orders by time of day",
  "labels":["09:00","12:00","18:00"],
  "series":[{"name":"Monday","values":[12,32,46]},{"name":"Tuesday","values":[19,28,55]}]
}
```
~~~~

**Gauge** — Show a current value against a range and target marker.

~~~~markdown
```chart
{"type":"gauge","title":"Cumulative sales (%)","min":0,"max":100,"value":72,"target":80}
```
~~~~

**Sparkline** — Compact trend line designed to sit inside KPI cards.

~~~~markdown
```chart
{"type":"sparkline","title":"Revenue trend","values":[25,32,29,38,35,43]}
```
~~~~

### dashboard

Arrange KPIs, charts, and tables with `dashboard`, `panel`, and `kpi`. Declare a shared `dataset` with `dashboard-filter` and `data-table` for interactive filtering. See the [Dashboard guide and templates](../docs/dashboard.md).

```markdown
::::: dashboard {title="Sales summary" columns=3}
:::: kpi {label="Orders" value="1,284" change="+8.2%" tone=positive}
::::
:::: panel {title="Sales channels" span=2}
Online and in-store
::::
:::::
```

### presentation

Build slide decks with `presentation` and `slide`, using `speaker-notes` for notes and `slide-column` for multi-column layouts. See the [Presentation guide](../docs/presentation.md).

```markdown
::::: presentation {title="Monthly review" theme=ocean ratio=16:9}
:::: slide {layout=cover title="Monthly review"}
Three decisions for the team
::::
:::: slide {layout=section title="Questions & feedback"}
::::
:::::
```

### notice

Use `variant=warning` for alerts or `variant=accent` to highlight general information.

```markdown
::: notice {variant=warning}
Check internal links before publishing.
:::
```

### badge

Attach a short status or feature label inline.

```markdown
Search :badge[Beta]{variant=muted}
```

### kbd

Display keyboard keys or shortcuts inline.

```markdown
Press :kbd[Ctrl] + :kbd[S] to save
```

### card

Group content with a heading inside a card. Always provide `title`.

```markdown
::: card {title="Getting started"}
Pick an example document and edit it in the Playground.
:::
```

### disclosure

Collapse optional details until the reader expands them. Add `open=true` to start expanded.

```markdown
::: disclosure {title="How do I open exported HTML files?"}
Double-click the HTML file to open it directly in your browser.
:::
```

### hero

Use as a document header with a heading and intro copy inside the block.

```markdown
::: hero {eyebrow="Guide"}
## Getting started with Workspace

Create your first project and invite your team.
:::
```

### grid

Arrange child blocks in columns. This example nests two cards, so the outer grid uses four colons.

```markdown
:::: grid {columns=2}
::: card {title="Write"}
Draft content in Markdown
:::

::: card {title="Share"}
Export as standalone HTML
:::
::::
```

### metric

Display a key figure with a label and supporting description.

```markdown
::: metric {label="Articles" value="12"}
Total published articles
:::
```

### progress

`value` is the current progress and `max` is the maximum. This example displays 12 of 15.

```markdown
::: progress {label="Document review" value=12 max=15}
Reviewed 12 of 15 documents
:::
```

### timeline

Group a sequence of events using `milestone` child blocks.

```markdown
:::: timeline {label="Release schedule"}
::: milestone {title="Draft submitted" date=2026-12-12}
Sent to the team for review
:::

::: milestone {title="Published" date=2026-12-28}
Opened documentation to readers
:::
::::
```

### milestone

Display a single event, either standalone or inside a `timeline`.

```markdown
::: milestone {title="Guide launch" date=2026-12-28}
Published the first edition of the guide
:::
```

### quote

Display a quotation with speaker or source attribution.

```markdown
::: quote {by="Docs team"}
Include short, runnable examples so readers can try them right away.
:::
```

### figure

Wrap an image, table, or diagram with a caption. This example uses a table you can copy and test immediately.

```markdown
::: figure {caption="Document review status"}
| Document | Status |
| --- | --- |
| Quick start guide | Passed |
:::
```

### tag

Display a category tag with `tone=accent` or `tone=neutral`.

```markdown
Category :tag[Docs]{tone=accent}
```

### samp

Display sample output from a program or command.

```markdown
When the build succeeds, the CLI prints :samp[Build complete].
```

### spoiler

Hide text behind a toggle button whose text is set via `label`.

```markdown
Hint: :spoiler[Use Export .html to open the document offline]{label="Reveal"}
```

In MJML, the answer is omitted by default. Set `webUrl` to offer a link to the web version. Add `email=true` to display the answer directly in the email while keeping the toggle in the web version.

### outline

Place YAML front matter on the first line of the document. `title` sets the accessible document name and `toc: true` generates an outline from H2–H3 headings.

```markdown
---
title: Workspace Guide
toc: true
---

# Workspace Guide

## Getting started

Create your first workspace.

### Add members

Invite teammates to collaborate.

## Publishing

Share the document link with your team.
```

### paragraph

Enable `paragraph: true` to add a side accent bar to every paragraph. Use this JavaScript example in an app with MDE installed (import from `mde-ui` if using the standalone UI package):

```js
import { createEngine } from '@winai/mde'
import { mdeUI } from '@winai/mde/ui'

const engine = createEngine().use(mdeUI, { paragraph: true })
const target = document.body.appendChild(document.createElement('article'))

engine.render('First paragraph\n\nSecond paragraph', target)
```

## Combining multiple plugins

Close each block with `:::` on its own line. When nesting blocks, use `::::` (or more colons) for the outer block.

```markdown
:::: card {title="Guide"}
::: disclosure {title="How do I save?"}
Press :kbd[Ctrl] + :kbd[S]
:::
::::
```

`value` and `max` on `progress` accept numeric values where `max > 0`. Out-of-range values clamp to `0..max`; if values are invalid, the component displays only the label and description.

Every plugin is enabled by default except `paragraph`. Pass boolean options to disable specific plugins or enable paragraph side-bars, or register individual plugins directly:

```js
import { createEngine } from '@winai/mde'
import { mdeUI, badgePlugin, flowPlugin } from 'mde-ui'

const configured = createEngine().use(mdeUI, { outline: false, paragraph: true })
const minimal = createEngine().use(badgePlugin).use(flowPlugin)
```

Use `engine.validate(source)` to validate directive options, and `engine.render(source, target, { theme: 'dark' })` to match the document theme (`light`, `dark`, or `ocean`).

### Forms

Wrap form fields in `:::: form`, increasing the outer colon count when nesting blocks. Each field's `name` becomes its key in `FormData`, while `label` is the visible label.

```markdown
::::: form {id=contact lang=en title="Contact the team" submit="Send message" reset="Reset"}
::: input {type=email name=email label="Email" autocomplete=email required=true}
:::
:::: select {name=topic label="Topic" required=true}
::: option {value="" label="Choose a topic" disabled=true selected=true}
:::
::: option {value=question label="Question"}
:::
::: option {value=feedback label="Feedback"}
:::
::::
::: textarea {name=message label="Message" rows=4 maxlength=500 required=true}
:::
:::::
```

| Block | Options |
| --- | --- |
| `form` | `id` (event identifier), `title`, `submit` (submit button label, or `submit=false` to hide the auto-generated button), `reset` (reset button label), `lang` (default message locale: `en` or `th`), `novalidate=true` (skip validation on submit) |
| `input` | `type`, `name`, `label`, `help`, `value`, `required`, `disabled`, `readonly`, `placeholder`, `autocomplete`, `inputmode`, `minlength`, `maxlength`, `pattern`, `min`, `max`, `step`, `size`, `checked`, `multiple`, `accept`, `capture`, `max-file-size` (bytes), `src`, `width`, `height` |
| `textarea` | `name`, `label`, `help`, `value`, `required`, `disabled`, `readonly`, `placeholder`, `autocomplete`, `inputmode`, `minlength`, `maxlength`, `rows`, `cols`, `wrap` |
| `select` | `name`, `label`, `help`, `required`, `disabled`, `autocomplete`, `multiple`, `size` |
| `option` | `label` (or block content), `value`, `selected`, `disabled` |
| `optgroup` | `label`, `disabled` (used inside `select` to group `option` blocks) |
| `fieldset` | `label`, `disabled` (groups related fields such as radio buttons sharing a `name`) |

`input` supports `text`, `search`, `email`, `password`, `tel`, `url`, `number`, `range`, `date`, `time`, `datetime-local`, `month`, `week`, `color`, `file`, `checkbox`, `radio`, `hidden`, `button`, `submit`, `reset`, and `image` (defaults to `text`). Date/time picker presentation depends on the browser. Use `true`/`false` for boolean options and type-appropriate attributes (e.g. `checked=true` for checkbox, `multiple=true` for file). If you include an `input` of type `submit` or `image`, the form uses your custom button instead of generating one.

Fields with `required=true` display `*`. On submit, MDE UI shows inline errors under invalid fields and focuses the first field that needs attention. Set `required-error` for missing-value messages and `invalid-error` for other constraints (format, length, file type) on `input`, `textarea`, and `select`.

#### Submitting to an API

```markdown
:::: form {id=api-test lang=en endpoint="https://httpbin.org/post" method=POST encoding=json success-message="Submitted successfully" success-reset=true success-dialog=true}
::: input {name=sample label="Sample message" required=true}
:::
::::
```

| `form` option | Behavior |
| --- | --- |
| `endpoint` | Full HTTP(S) URL or path relative to the page hosting the form |
| `method` | `GET`, `HEAD`, `POST` (default), `PUT`, `PATCH`, or `DELETE` |
| `encoding` | `json` (default), `multipart` (for files), `urlencoded` (text fields); `GET` and `HEAD` send values as query parameters |
| `headers` | JSON object with string values, e.g. `headers='{"Accept":"application/json"}'` (stored in the document and visible to readers) |
| `timeout`, `cancel` | Timeout in milliseconds (default `30000`) and cancel button label while submitting (`cancel=false` hides it) |
| `invalid-message`, `pending-message` | Summary text shown when validation fails or while waiting for the API |
| `success-message`, `success-reset`, `success-dialog`, `success-redirect` | Status text on success (`success-message=false` hides inline message), reset fields when `true`, open dialog when `true`, and redirect to URL after closing the dialog |
| `error-message`, `error-dialog` | Error message and optional dialog on failure; entered values stay intact so users can edit and retry |
| `success-title`, `error-title`, `dialog-ok-label` | Dialog titles for success/error and the dismiss button label |

Any 2xx response triggers the success path. If an API returns an HTTP error with JSON such as `{"message":"Check your input","errors":{"sample":["This name is already taken"]}}`, MDE UI displays field errors mapped by `name`. Repeated field names serialize as arrays in JSON, and `FormData` holds strings or `File` instances.

The Playground and exported HTML allow form API requests. In embedded apps, pass `{ allowFormRequests: true }` to `engine.render()` or add `allow-form-requests` on `<mde-viewer ui>` for trusted documents. Cross-origin endpoints must enable CORS for the hosting origin (for local HTML files, use a full URL and an endpoint that allows the file origin). Requests use `credentials: 'omit'` and reject redirects. Apps needing sessions, auth tokens, or custom flows can intercept the cancelable `mde-form-submit` event.

See the [full example](../examples/forms-and-dialogs.md) and [handling form events](../docs/events.md#forms-and-dialogs).

### Dialogs

```markdown
:alert[Show notice]{message="Saved successfully" ok-label="Close"}

:confirm[Confirm]{message="Do you want to submit this data?" ok-label="Submit" cancel-label="Cancel"}

:prompt[Set name]{message="Enter a display name" input-label="Name" default-value="New project" required=true}
```

All three directives accept `message`, `title`, and `ok-label`. `confirm` and `prompt` also accept `cancel-label`, and `prompt` additionally accepts `input-label`, `default-value`, `placeholder`, `required`, `required-error`, and `lang`. Listen to `mde-dialog-close` to read results from in-document triggers.

```js
import { mdeAlert, mdeConfirm, mdePrompt } from '@winai/mde/ui'

const name = await mdePrompt('Enter a display name', {
  title: 'Name your project',
  inputLabel: 'Project name',
  defaultValue: 'New project',
  required: true,
  okLabel: 'Next',
  cancelLabel: 'Cancel',
})
if (name !== null && await mdeConfirm(`Use the name “${name}”?`)) {
  await mdeAlert('Project name confirmed')
}
```

`mdeAlert` resolves to `Promise<void>`, `mdeConfirm` resolves to `true` or `false`, and `mdePrompt` resolves to the entered string or `null` when canceled (empty string `""` is accepted when `required` is off). Press `Escape` to close or cancel. Pass `mount` to attach the dialog inside a connected element or Shadow Root to inherit its theme (defaults to `document.body`).

### Media

`mediaPlugin` is included in `mdeUI`. Use `.use(mediaPlugin)` to enable media blocks standalone, or `.use(mdeUI, { media: false })` to disable them.

| Block | Usage |
| --- | --- |
| `audio`, `video` | Native browser audio/video players with `src`, `type`, `id`, `title`, `caption`, `lang`, `preload` (`none`, `metadata`, `auto`), `autoplay`, `muted`, `loop`, and `crossorigin`; `video` also supports `poster` |
| `source` | Direct child of `audio`, `video`, or `picture` with `src` and `type` in preference order; `picture` also supports `media` queries |
| `track` | WebVTT captions/subtitles inside `audio` or `video` with `src`, `kind` (`captions`, `subtitles`, `descriptions`, `chapters`, `metadata`), `srclang`, `label`, and `default`; for cross-origin tracks, set `crossorigin=anonymous` on the player and enable CORS on the media host |
| `picture` | Responsive image with fallback `src`, plus `alt`, `width`, `height`, `loading` (`lazy` or `eager`), `title`, and `caption` |
| `gallery` | Image carousel displaying one image at a time; place Markdown images (each in its own paragraph) or `picture` blocks directly inside; supports buttons and arrow keys when focused, plus `title`, `lang`, `prev-label`, `next-label`, and `wrap=true` |
| `embed` | Embeds HTTP(S) URLs in a sandboxed iframe loaded on click (or immediately with `open=true`); supports `src`, `title`, `ratio` (e.g. `16:9`), `provider` (`iframe`, `youtube`, `vimeo`), `load-label`, and `close-label`, with a fallback link when embedding is blocked |
| `file` | Link to open PDFs or attachments with `src`, `title`, `caption`, and `download` (`true` or a filename) for a download link; cross-origin downloads follow browser and server policies |

```markdown
:::: video {id=walkthrough src="./walkthrough.mp4" type="video/mp4" title="Walkthrough" poster="./cover.webp"}
::: source {src="./walkthrough.webm" type="video/webm"}
:::
::: track {src="./captions-en.vtt" kind=captions srclang=en label="English" default=true}
:::
::::

::: audio {src="./sample.ogg" title="Audio sample" preload=none}
You can include a Markdown transcript inside the block.
:::

::: embed {src="./media/embed.html" title="Embedded media example" open=true}
:::

::: file {src="./guide.pdf" title="PDF Guide" download="guide.pdf"}
:::
```

Browsers try `source` children in order before falling back to the player's `src`. For `picture`, the browser selects the best matching format and media query and falls back to `src`. GIF, PNG, JPEG, WebP, AVIF, and SVG render wherever supported by the browser. See [Media events](../docs/events.md#media) or open the [Media UI example](../examples/media-ui.md).

Relative media URLs resolve against the page URL or the `assetBase` passed to `engine.render()`. When `<mde-viewer>` loads Markdown from `src`, they resolve against the Markdown file's URL. In HTML exported from the Playground, bundled audio, video, images, and captions from the Media UI example are embedded inline, while external media URLs and iframes load from their original locations.
