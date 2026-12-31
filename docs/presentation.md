# Creating Presentations with MDE UI

Select **Presentation** in the Playground or open the [Presentation demo](../examples/presentation.md) to try it out. Author slides in Markdown and click **Present** to present full screen, with slide overview, speaker notes, and print/PDF support built in.

## Copy-paste starter

```markdown
# Weekly team update

:::::: presentation {title="Team progress" theme=ocean ratio=16:9}

::::: slide {layout=cover title="Weekly team update" subtitle="Progress and key decisions"}
June 8–14
:::::

::::: slide {layout=split title="Two sides of the week"}

:::: slide-column

### Completed

- Published the first guide
- Made examples copy-paste ready
  ::::

:::: slide-column

### Up next

- Test with a new group of users
- Collect frequently asked questions
  ::::

:::: speaker-notes
Start with the trial results, then ask the team which topic to prioritize first.
::::
:::::

::::: slide {layout=section tone=contrast title="Questions & feedback"}
:::::
::::::
```

## Choosing layouts

| Block | Options |
| --- | --- |
| `presentation` | `title` (deck title), `theme` (`indigo`, `ocean`, `forest`, or `mono`), `ratio` (`16:9` or `4:3`) |
| `slide` | `title`, `subtitle`, `layout`, and `tone` (`neutral`, `accent`, or `contrast`) |
| `slide-column` | Place two blocks inside a `split` or `visual` slide to divide content into columns |
| `speaker-notes` | Speaker notes in plain text or Markdown as a direct child of `slide`. Set `email=true` to include this block in MJML. |

Use `cover` for title slides, `content` for standard slides, `split` for two equal columns, `visual` to give the right column more room for charts or images, and `section` for dividers or closing slides. Columns stack vertically when space is tight.

Slides support standard Markdown including images, tables, code blocks, and MDE UI charts. Use more colons for outer blocks than inner blocks, and leave a blank line before closing a block that ends with a table.

## Presenting and speaker notes

- **Present** enters full-screen mode (or fills the viewport if the browser blocks Fullscreen). Press **Hide controls** or `H` to hide the control bar while presenting.
- **All slides** opens an overview grid to jump to any slide.
- **Notes** toggles speaker notes in reading mode (hidden during presentation).
- **Presenter view** opens a separate window showing the current slide, next slide title, speaker notes, and a timer, with full slide navigation controls.

When focus is on the deck, use Left/Right arrow keys or `Page Up`/`Page Down` to navigate, `Space` to advance, `Shift + Space` to go back, `Home`/`End` for the first/last slide, and `Escape` to close overview or exit presentation mode.

## Exporting and embedding

Use **Export .html** in the Playground for offline presentations with full controls (external image URLs still load from their origin).

Use **Print / PDF** and choose **Save as PDF** to save slides matching the deck's `16:9` or `4:3` aspect ratio with backgrounds fitted to each slide. Controls and speaker notes are hidden automatically when printing. For physical paper, choose your paper size and scale to fit in the print dialog.

Use `<mde-viewer ui>` to embed a deck on a web page, or enable only the plugins you need:

```js
import { createEngine } from '@winai/mde'
import { presentationPlugin, chartPlugin } from '@winai/mde/ui'

const engine = createEngine().use(presentationPlugin).use(chartPlugin)

engine.render(markdown, document.querySelector('#presentation'))
```
