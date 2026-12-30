# Web Component

Use `<mde-viewer>` to render Markdown from inline HTML or external files, letting the component handle loading and rendering automatically.

## Registering and rendering documents

In your Vite app, run `npm install @winai/mde`. Add `import '@winai/mde/viewer'` to your main JavaScript file to register `<mde-viewer>` with the browser.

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

MDE UI media blocks such as `video`, `audio`, and `track` also resolve relative paths against the source file's location. When using inline Markdown or `viewer.markdown`, they resolve against the page URL.

`ui` is a boolean attribute. Add it when using MDE UI plugins such as `:badge[Beta]`, `::: card`, or `flow` code fences. The component loads the UI plugin suite when this attribute is present; remove the attribute to disable it.

## Updating documents from JavaScript

Set Markdown from JavaScript via the `markdown` property. It takes precedence over `src` and inline Markdown. Set it to `null` to fall back to HTML attributes or the inline script.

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

## Attributes and properties

| Name | Description |
| --- | --- |
| `src` | URL of a Markdown file |
| `markdown` | JavaScript property accepting a string or `null` |
| `renderer` | Defaults to `web-component`. Use `renderer="html"` for native HTML or `renderer="tailwind"` to add [Tailwind CSS utilities](engine.md#rendering-with-tailwind-css). |
| `theme` | `light`, `dark`, or `ocean` |
| `anchor-prefix` | Prefix for heading IDs and internal links |
| `task-storage-key` | Enables checklist persistence under the given document key |
| `ui` | Enables the [MDE UI](ui.md) plugin suite when present |
| `allow-form-requests` | Used with `ui` to allow documents to call APIs and redirect after form submission |
| `allow-dataset-requests` | Used with `ui` to enable [API datasets in dashboards](dashboard.md#loading-a-dataset-from-an-api) |

The Tailwind renderer ships its compiled CSS. A Vite app can use `<mde-viewer renderer="tailwind">` with its existing CSS pipeline.

Markdown source precedence is `markdown` → `src` → `<script type="text/markdown">` inside the viewer.

## Events

See the [Events API](events.md) for examples of listening to events from the viewer and elements inside the document.

| Event | `detail` payload |
| --- | --- |
| `mde-render` | `{ root, env }` after rendering; read `env.diagnostics` for validation results |
| `mde-error` | `{ error }` when loading or rendering fails |
| `mde-task-change` | `{ title, index, line, checked }` from checklists inside the document |
