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

`engine.render(source, target, options?)` takes a Markdown string and a DOM element, replaces the target's contents, and immediately returns `mde-document`. Syntax highlighting, math, and diagrams are lazy-loaded when present in the document. Call it again whenever `source` changes; open/closed states, table filters, and sort order will reset.

## Render options

| Option | Default | Description |
| --- | --- | --- |
| `anchorPrefix` | Empty string | Namespaces element IDs across multiple documents on the same page, including internal links and footnotes |
| `theme` | Inherited CSS | Choose `light`, `dark`, or `ocean` |
| `allowDemos` | `false` | Enables the **Run demo** button for trusted documents |
| `allowFormRequests` | `false` | Allows MDE UI forms to call APIs and redirect after submission |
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
