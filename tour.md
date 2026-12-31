# Welcome to MDE

Turn **Markdown** into interactive web components. Edit the
source on the left to see your changes in *real time*.

> [!TIP]
> Try checking a task, copying code, or sorting a table.

## Code blocks

Syntax highlighting, line numbers, and one-click copy.

```js
import { createEngine } from '@winai/mde'

const engine = createEngine()

const source = '# Hello, world!'
engine.render(source, document.body)
```

## Task list

- [x] Explore the playground
- [ ] Write some Markdown
- [ ] Export your document

## Component library

| Component | Feature |
| --- | --- |
| Heading | Copy link |
| Image | Zoom |
| Table | Sort & filter |

## Interactive blocks

::: callout {type=tip title="No extra JavaScript"}
These blocks are built in. Write Markdown and MDE supplies the accessible controls.
:::

:::: tabs {label="Code examples"}
::: tab {title="HTML"}
Use a tab to group related Markdown content.
:::
::: tab {title="Markdown"}
**Formatting** works inside each tab.
:::
::::

:::: steps
::: step {title="Write"}
Add a built-in directive to your Markdown.
:::
::: step {title="Render"}
MDE turns it into an interactive component.
:::
::::

::::: demo {title="Project quote calculator"}
```html
<main class="quote">
  <header>
    <h2>Build a project quote</h2>
    <p>Start with a preset, then adjust the estimate.</p>
  </header>
  <div class="presets" role="group" aria-label="Project presets">
    <button type="button" data-hours="12" data-rate="60">Quick fix</button>
    <button type="button" data-hours="32" data-rate="90">Launch page</button>
    <button type="button" data-hours="64" data-rate="120">Full site</button>
  </div>
  <div class="layout">
    <div class="inputs">
      <label for="hours">Estimated hours <output id="hours-value" for="hours"></output></label>
      <input id="hours" type="range" min="4" max="80" step="4" value="32">
      <label for="rate">Hourly rate</label>
      <select id="rate">
        <option value="60">$60 / hour</option>
        <option value="90" selected>$90 / hour</option>
        <option value="120">$120 / hour</option>
      </select>
      <label class="check"><input id="buffer" type="checkbox"> Add 10% contingency</label>
    </div>
    <section class="total" aria-label="Quote summary">
      <span>Estimated total</span>
      <output id="total" aria-live="polite"></output>
      <dl>
        <div><dt>Work</dt><dd id="labor"></dd></div>
        <div><dt>Contingency</dt><dd id="extra"></dd></div>
      </dl>
    </section>
  </div>
</main>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: clamp(12px, 4vw, 32px); background: #f7f7fc; color: #20213a; font: 14px/1.35 system-ui, sans-serif; }
  .quote { max-width: 690px; margin: auto; }
  h2 { margin: 0; font-size: clamp(22px, 5vw, 32px); letter-spacing: -.035em; }
  p { margin: 4px 0 12px; color: #57586e; }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  button, select { color: inherit; font: inherit; border: 1px solid #d6d5e5; border-radius: 8px; background: white; }
  button { padding: 6px 10px; cursor: pointer; }
  button[aria-pressed="true"] { border-color: #6543d4; background: #eee9ff; color: #482aa4; font-weight: 650; }
  :focus-visible { outline: 2px solid #6543d4; outline-offset: 2px; }
  .layout { display: grid; gap: 10px; }
  .inputs, .total { border-radius: 12px; padding: 12px; }
  .inputs { display: grid; align-content: start; gap: 5px; background: white; border: 1px solid #dddbeb; }
  .inputs label { font-weight: 600; }
  #hours-value { float: inline-end; color: #5633bf; }
  input { accent-color: #6543d4; }
  input[type="range"] { width: 100%; margin: 0 0 3px; }
  select { min-height: 30px; padding-inline: 5px; }
  .inputs .check { display: flex; align-items: center; margin-top: 2px; font-weight: 400; }
  .total { background: #28214f; color: white; }
  .total span, dt { color: #e2dbff; }
  #total { display: block; margin: 2px 0 7px; font-size: clamp(25px, 6vw, 38px); font-weight: 720; letter-spacing: -.035em; font-variant-numeric: tabular-nums; }
  dl { margin: 0; border-top: 1px solid #a9a0cb66; padding-top: 5px; }
  dl div { display: flex; justify-content: space-between; gap: 8px; margin-top: 3px; }
  dd { margin: 0; font-variant-numeric: tabular-nums; }
  @media (min-width: 520px) {
    .layout { grid-template-columns: 1fr 1fr; }
    .inputs, .total { padding: 18px; }
  }
</style>
<script>
  const hours = document.querySelector('#hours')
  const rate = document.querySelector('#rate')
  const buffer = document.querySelector('#buffer')
  const presets = [...document.querySelectorAll('[data-hours]')]
  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
  const outputs = {
    hours: document.querySelector('#hours-value'),
    labor: document.querySelector('#labor'),
    extra: document.querySelector('#extra'),
    total: document.querySelector('#total'),
  }

  function updateQuote() {
    const labor = Number(hours.value) * Number(rate.value)
    const contingency = buffer.checked ? Math.round(labor * 0.1) : 0
    outputs.hours.value = hours.value + ' h'
    outputs.labor.textContent = currency.format(labor)
    outputs.extra.textContent = currency.format(contingency)
    outputs.total.value = currency.format(labor + contingency)
    for (const preset of presets) {
      preset.setAttribute('aria-pressed', String(preset.dataset.hours === hours.value && preset.dataset.rate === rate.value))
    }
  }

  for (const field of [hours, rate, buffer]) field.addEventListener('input', updateQuote)
  for (const preset of presets) {
    preset.addEventListener('click', () => {
      hours.value = preset.dataset.hours
      rate.value = preset.dataset.rate
      updateQuote()
    })
  }
  updateQuote()
</script>
```

:::: email-summary
::: kpi {label="Launch page estimate" value="$2,880" description="32 hours at $90 per hour"}
:::

| Preset | Work | Estimate |
| --- | --- | ---: |
| Quick fix | 12 h × $60/h | $720 |
| Launch page | 32 h × $90/h | $2,880 |
| Full site | 64 h × $120/h | $7,680 |

The base estimate is hours × hourly rate. All amounts are in USD. For Launch page, 10% contingency adds **$288**, bringing the estimate to **$3,168**.
::::
:::::

## More to explore

See [Markdown syntax](https://commonmark.org/help/) or click
`mde-heading` to copy the tag name.[^1]

<details>
<summary>How does it work?</summary>

MDE wraps semantic HTML in **Web Components**.
</details>

[^1]: Footnotes show a preview on hover or focus.
