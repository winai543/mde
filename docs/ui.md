# MDE UI

Add components for product documentation and guides, including badges, cards, grids, and timelines.

## Using in the Playground

The **MDE UI** checkbox in the **Preview** header is enabled by default, so `card`, `disclosure`, `:kbd[…]`, and other UI components work right away. Uncheck it to disable the suite. The Playground remembers this setting per draft as you switch examples, and **Export .html** matches the Preview state.

## Enabling the plugin suite

Run `npm install @winai/mde` in your app to get the bundled plugin suite. Enable it with `.use(mdeUI)`.

```js
import { createEngine } from '@winai/mde'
import { mdeUI } from '@winai/mde/ui'

const engine = createEngine().use(mdeUI)
engine.render(
  ':badge[Ready] Press :kbd[Enter] to ==get started==',
  document.querySelector('#post'),
)
```

The suite includes plugins for presentations, diagrams, charts, content boxes, card layouts, stat metrics, progress bars, timelines, spoilers, QR codes, and barcodes. To enable paragraph side-bars or disable the outline, pass options such as `.use(mdeUI, { paragraph: true, outline: false })`. To use only flow diagrams, import `flowPlugin` from `@winai/mde/ui` and call `.use(flowPlugin)`. See the [full list of plugins and options](../ui/README.md).

For projects already on MDE 1.x that want a separate package, run `npm pack ./ui` from the MDE directory, install the resulting archive with `npm install /path/to/mde-ui-1.1.1.tgz` in your app, and update the import to `import { mdeUI } from 'mde-ui'`. The add-on shares the existing engine via a peer dependency.

## Dashboards

Use `dashboard`, `panel`, and `kpi` to build multi-column layouts where charts, tables, and KPIs share a dataset and update together as filters change. Start with the [Dashboard guide](dashboard.md) or select **Sales dashboard**, **Project dashboard**, or **Survey dashboard** in the Playground.

## Presentations

Use `presentation` and `slide` to author slide decks in Markdown with layouts, themes, full-screen presentation mode, speaker notes, and a Presenter view window. Start with the [Presentation guide](presentation.md) or select **Presentation** in the Playground.

## Charts

Use a `chart` code fence to render 13 chart types. See the [copy-paste snippets](../ui/README.md#chart), [basic chart examples](../examples/mde-ui.md#charts), and [dashboard charts](../examples/dashboard.md). Enable only charts with `.use(chartPlugin)` from `@winai/mde/ui`.

## Ready-to-use examples

Select **QR & barcodes** in the Playground to try a QR code, a registration barcode, and an EAN-13 product code. [Copy-paste examples for all plugins](../ui/README.md#copy-paste-examples).

```markdown
:badge[Beta] Press :kbd[Enter] to begin

::: card {title="Project setup"}
Open the Playground to try Markdown
:::
```

For `<mde-viewer>`, add the `ui` attribute. See [Web Component](viewer.md) and the [interactive MDE UI demo](../examples/mde-ui.md).

## Forms and Dialogs

Select **Forms & Dialogs** in the Playground or open the [example in Reader](../examples/forms-and-dialogs.md). Forms support all 22 HTML input types along with `textarea`, `select`, `optgroup`, and `fieldset`. Required fields are marked with `*`, and validation displays errors under each field while moving focus to the first field that needs attention. Set `endpoint` to submit to an API and configure status messages, dialogs, form resets, or post-submit redirects. The **HTTP POST test** example uses httpbin for sample data. See [Form options and API](../ui/README.md#forms).

Use `:alert[…]`, `:confirm[…]`, and `:prompt[…]` to add dialog triggers in Markdown, or import `mdeAlert`, `mdeConfirm`, and `mdePrompt` to invoke them from JavaScript. Dialogs render in-page with full keyboard support. See [Form syntax](../ui/README.md#forms), [Dialog API](../ui/README.md#dialogs), and [Events](events.md#forms-and-dialogs).

## Media

Select **Media UI** in the Playground to try audio and video players with WebVTT captions, responsive pictures, galleries, embedded media, and file downloads. `audio` and `video` blocks support multiple fallback sources, while `embed` loads its frame on click (or immediately on render with `open=true`). See the [example](../examples/media-ui.md), [block options](../ui/README.md#media), and [Media events](events.md#media).
