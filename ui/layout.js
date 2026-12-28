import { component, directive, fillText } from './component.js'

const surface = `
  :host {
    display: block;
    margin-block: 1em;
    min-inline-size: 0;
    padding: 1em 1.2em;
    border: 1px solid var(--mde-border, #dedee7);
    border-radius: .8em;
    background: var(--mde-panel, Canvas);
  }
  ::slotted(:first-child) { margin-block-start: 0; }
  ::slotted(:last-child) { margin-block-end: 0; }
`

const Grid = component(`
  <style>
    :host { display: block; margin-block: 1em; container-type: inline-size; }
    div { display: grid; gap: 1rem; }
    @container (min-width: 32rem) {
      div { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @container (min-width: 46rem) {
      :host([data-columns="3"]) div { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    ::slotted(*) { margin-block: 0; min-inline-size: 0; }
  </style>
  <div><slot></slot></div>
`)

const Hero = component(
  `
  <style>
    ${surface}
    :host {
      padding: clamp(1.25rem, 5%, 2.5rem);
      background: linear-gradient(135deg, var(--mde-tint, #efebff), var(--mde-panel, Canvas));
    }
    p { margin: 0 0 .75em; font-size: .9em; }
  </style>
  <p></p><slot></slot>
`,
  (root, host) => fillText(root, { p: host.dataset.eyebrow }),
)

const Metric = component(
  `
  <style>
    ${surface}
    dl, dd { margin: 0; }
    dt { color: var(--mde-muted, currentColor); }
    dd {
      color: var(--mde-heading, currentColor);
      font-size: 1.85em;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1.25;
    }
  </style>
  <dl><dt></dt><dd></dd></dl><slot></slot>
`,
  (root, host) =>
    fillText(root, { dt: host.dataset.label, dd: host.dataset.value }),
)

const Quote = component(
  `
  <style>
    ${surface}
    :host { border-inline-start: .25em solid var(--mde-accent, #7047e9); }
    blockquote { margin: 0; }
    footer { margin-block-start: .65em; color: var(--mde-muted, currentColor); }
  </style>
  <blockquote><slot></slot><footer></footer></blockquote>
`,
  (root, host) => fillText(root, { footer: host.dataset.by }),
)

const Figure = component(
  `
  <style>
    :host { display: block; margin-block: 1.2em; }
    figure { margin: 0; }
    figcaption {
      margin-block-start: .5em;
      color: var(--mde-muted, currentColor);
      font-size: .9em;
    }
    ::slotted(:last-child) { margin-block-end: 0; }
  </style>
  <figure><slot></slot><figcaption></figcaption></figure>
`,
  (root, host) => fillText(root, { figcaption: host.dataset.caption }),
)

const Timeline = component(
  `
  <style>
    :host {
      display: block;
      margin-block: 1.2em;
      --timeline-gap: .8em;
      --timeline-indent: 1.65em;
      --timeline-track-color: color-mix(in srgb,
        var(--mde-accent, #7047e9) 40%, var(--mde-border, #dedee7));
    }
    p {
      margin: 0 0 .65em;
      color: var(--mde-heading, currentColor);
      font-weight: 700;
    }
    .track {
      display: grid;
      gap: var(--timeline-gap);
      padding-inline-start: var(--timeline-indent);
    }
    ::slotted(mde-ui-milestone) {
      margin-block: 0;
      --milestone-marker: "";
      --milestone-rail: "";
    }
    ::slotted(mde-ui-milestone:last-of-type) { --milestone-rail: none; }
  </style>
  <div>
    <p id="label"></p>
    <div class="track"><slot></slot></div>
  </div>
`,
  (root, host) => {
    const { label } = host.dataset
    fillText(root, { p: label })
    if (label) {
      const group = root.querySelector('div')
      group.setAttribute('role', 'group')
      group.setAttribute('aria-labelledby', 'label')
    }
  },
)

const Milestone = component(
  `
  <style>
    :host {
      display: block;
      position: relative;
      min-inline-size: 0;
      margin-block: 1em;
      --milestone-accent: var(--mde-accent, #7047e9);
      --milestone-panel: var(--mde-panel, Canvas);
      --milestone-track-inset: calc(.38em - var(--timeline-indent, 2em));
      --milestone-track-center: 1.45em;
    }
    :host::before,
    :host::after {
      position: absolute;
      pointer-events: none;
    }
    :host::before {
      content: var(--milestone-rail, none);
      inset-block-start: var(--milestone-track-center);
      inset-block-end: calc(-1 * (var(--timeline-gap, .8em) + var(--milestone-track-center)));
      inset-inline-start: calc(var(--milestone-track-inset) - 1px);
      inline-size: 2px;
      background: var(--timeline-track-color);
    }
    :host::after {
      content: var(--milestone-marker, none);
      inset-block-start: calc(var(--milestone-track-center) - .29em);
      inset-inline-start: calc(var(--milestone-track-inset) - .29em);
      inline-size: .58em;
      block-size: .58em;
      border-radius: 50%;
      background: var(--milestone-accent);
      box-shadow: 0 0 0 .15em var(--milestone-panel),
        0 0 0 .22em var(--timeline-track-color);
    }
    article {
      overflow-wrap: anywhere;
      min-inline-size: 0;
      padding: .8em clamp(.7em, 4%, 1.1em);
      border: 1px solid var(--mde-border, #dedee7);
      border-inline-start: .2em solid var(--timeline-track-color,
        var(--milestone-accent));
      border-radius: .65em;
      background: linear-gradient(135deg,
        color-mix(in srgb, var(--milestone-accent) 5%, var(--milestone-panel)),
        var(--milestone-panel) 65%);
    }
    header {
      display: grid;
      justify-items: start;
      gap: .3em;
    }
    strong {
      color: var(--mde-heading, currentColor);
      font-size: 1.08em;
      line-height: 1.35;
    }
    .date {
      padding: .15em .55em;
      border-radius: .35em;
      background: var(--mde-tint, #efebff);
      color: var(--milestone-accent);
      font-size: .78em;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      line-height: 1.45;
    }
    /* The light DOM document styles set margins on Markdown blocks. */
    ::slotted(:first-child) { margin-block-start: .45em !important; }
    ::slotted(:last-child) { margin-block-end: 0 !important; }
    @media (forced-colors: active) {
      :host::before { background: CanvasText; forced-color-adjust: none; }
      :host::after {
        background: Highlight;
        box-shadow: 0 0 0 .15em Canvas, 0 0 0 .22em Highlight;
        forced-color-adjust: none;
      }
      .date { border: 1px solid; }
    }
  </style>
  <article>
    <header><span class="date"></span><strong></strong></header>
    <slot></slot>
  </article>
  `,
  (root, host) => {
    const { date, title } = host.dataset
    fillText(root, { '.date': date, strong: title })
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    const parsed = new Date(date)
    if (!Number.isFinite(+parsed) || !parsed.toISOString().startsWith(date))
      return
    const time = host.ownerDocument.createElement('time')
    time.dateTime = date
    time.textContent = date
    root.querySelector('.date').replaceChildren(time)
  },
)

export const gridPlugin = directive('grid', Grid, {
  columns: { values: ['2', '3'] },
})
export const heroPlugin = directive('hero', Hero, { eyebrow: {} })
export const metricPlugin = directive('metric', Metric, {
  label: { required: true },
  value: { required: true },
})
export const quotePlugin = directive('quote', Quote, { by: {} })
export const figurePlugin = directive('figure', Figure, {
  caption: { required: true },
})
export const timelinePlugin = directive('timeline', Timeline, { label: {} })
export const milestonePlugin = directive('milestone', Milestone, {
  title: { required: true },
  date: {},
})
