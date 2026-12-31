import { localId } from './html.js'
import { component, directive, fillText } from './component.js'
import { aggregates } from './dashboard-data.js'
import {
  connectDashboard,
  registerDashboardControls,
} from './dashboard-controls.js'

const chrome = `
  :host {
    display: block;
    min-inline-size: 0;
    padding: 1rem;
    border: 1px solid var(--mde-border, #dedee7);
    border-radius: .8rem;
    background: var(--mde-panel, Canvas);
  }
  :host, * { box-sizing: border-box; }
  h3, p { margin: 0; overflow-wrap: anywhere; }
  h3 { color: var(--mde-heading, currentColor); font-size: 1em; line-height: 1.35; }
  p { color: var(--mde-muted, currentColor); font-size: .85em; }
  ::slotted(:first-child) { margin-block-start: .7rem !important; }
  ::slotted(:last-child) { margin-block-end: 0 !important; }
`

const Dashboard = component(
  `
  <style>
    :host { display: block; container-type: inline-size; margin-block: 1.15em; }
    section {
      display: grid;
      gap: 1rem;
      padding: clamp(.65rem, 3cqi, 1.3rem);
      border-radius: 1rem;
      border: 1px solid var(--mde-border, #dedee7);
      background: color-mix(in srgb, var(--mde-accent, #6543d4) 4%, var(--mde-panel, Canvas));
    }
    h2, p { margin: 0; overflow-wrap: anywhere; }
    h2 {
      font-size: clamp(1.25rem, 3cqi, 1.7rem);
      letter-spacing: -.025em;
      color: var(--mde-heading, currentColor);
    }
    p { color: var(--mde-muted, currentColor); font-size: .9em; }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: .6rem;
      align-items: end;
      padding: .7rem;
      border: 1px solid var(--mde-border, #dedee7);
      border-radius: .65rem;
      background: var(--mde-panel, Canvas);
    }
    .controls[hidden], .data-api[hidden] { display: none; }
    .data-api {
      display: flex;
      flex-wrap: wrap;
      gap: .5rem 1rem;
      align-items: center;
      justify-content: space-between;
    }
    .data-api button[aria-disabled="true"] { opacity: .65; cursor: wait; }
    button {
      min-block-size: 2.25rem;
      padding: .25rem .65rem;
      border: 1px solid var(--mde-border, #dedee7);
      border-radius: 7px;
      background: var(--mde-tint, #f1ecff);
      color: var(--mde-heading, currentColor);
      font: inherit;
      font-size: .86em;
      cursor: pointer;
      overflow-wrap: anywhere;
    }
    button:focus-visible, section:focus-visible {
      outline: 2px solid var(--mde-accent, #6543d4);
      outline-offset: 2px;
    }
    .drill-status { font-weight: 650; }
    .live { position: absolute; inline-size: 1px; block-size: 1px; clip-path: inset(50%); overflow: hidden; }
    .grid {
      --dashboard-columns: 1;
      display: grid;
      grid-template-columns: repeat(var(--dashboard-columns), minmax(0, 1fr));
      gap: .85rem;
    }
    ::slotted(*) { grid-column: 1 / -1; min-inline-size: 0; }
    ::slotted(:is(mde-ui-panel, mde-ui-kpi)) {
      grid-column: span min(var(--dashboard-columns), var(--dashboard-span, 1));
    }
    ::slotted(mde-ui-panel[data-span="full"]) { grid-column: 1 / -1; }
    @container (min-width: 29rem) {
      .grid { --dashboard-columns: 2; }
    }
    @container (min-width: 45rem) {
      :host(:not([data-columns="2"])) .grid { --dashboard-columns: 3; }
    }
    @container (min-width: 49rem) {
      :host([data-columns="4"]) .grid { --dashboard-columns: 4; }
    }
  </style>
  <section tabindex="-1">
    <header><h2 id="title"></h2><p></p></header>
    <div class="data-errors" hidden></div>
    <div class="data-api" hidden>
      <p role="status"></p>
      <button type="button">Refresh data</button>
    </div>
    <div class="controls" hidden>
      <slot name="filters"></slot>
      <button type="button" class="clear-drill" hidden>Clear selection · <span class="drill-status"></span></button>
      <button type="button" class="reset" hidden>Reset filters</button>
    </div>
    <p class="live" role="status"></p>
    <div class="grid"><slot></slot></div>
  </section>
  `,
  (root, host) => {
    const { title, description } = host.dataset
    fillText(root, { h2: title, p: description })
    root.querySelector('header').hidden = !title && !description
    if (title) {
      const heading = root.querySelector('[id=title]')
      heading.id = localId(root, 'title')
      root.querySelector('section').setAttribute('aria-labelledby', heading.id)
    }
    if (!root.host) {
      for (const filter of host.querySelectorAll(
        ':scope > .mde-ui-dashboard-filter',
      ))
        filter.slot = 'filters'
    }
    connectDashboard(host, root)
  },
)

const Panel = component(
  `
  <style>
    ${chrome}
    :host([data-span="2"]) { --dashboard-span: 2; }
    :host([data-span="3"]) { --dashboard-span: 3; }
    :host([data-span="4"]) { --dashboard-span: 4; }
    ::slotted(mde-ui-chart) {
      --mde-chart-frame: transparent;
      --mde-chart-padding: 0px;
    }
  </style>
  <section>
    <h3 id="title"></h3>
    <p></p>
    <slot></slot>
  </section>
  `,
  (root, { dataset: { title, description } }) => {
    fillText(root, { h3: title, p: description })
    if (title) {
      const heading = root.querySelector('[id=title]')
      heading.id = localId(root, 'title')
      root.querySelector('section').setAttribute('aria-labelledby', heading.id)
    }
  },
)

const Kpi = component(
  `
  <style>
    ${chrome}
    :host { display: flex; flex-direction: column; justify-content: flex-start; }
    .kpi {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: .25rem .6rem;
      margin-block: .3rem .2rem;
    }
    strong {
      font-size: clamp(1.4rem, 2em, 2rem);
      font-weight: 750;
      letter-spacing: -.04em;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
      color: var(--mde-heading, currentColor);
      overflow-wrap: anywhere;
    }
    .change {
      color: var(--mde-muted, currentColor);
      background: var(--mde-tint, #f1ecff);
      border-radius: .4rem;
      padding: .1rem .35rem;
      font-size: .79em;
      font-weight: 650;
      overflow-wrap: anywhere;
    }
    :host([data-tone="positive"]) .change {
      color: light-dark(#17634a, #82e2bb);
      background: color-mix(in srgb, currentColor 12%, transparent);
    }
    :host([data-tone="negative"]) .change {
      color: light-dark(#9f313c, #ffb1b6);
      background: color-mix(in srgb, currentColor 12%, transparent);
    }
    ::slotted(mde-ui-chart) {
      --mde-chart-frame: transparent;
      --mde-chart-padding: 0px;
    }
  </style>
  <h3></h3>
  <div class="kpi"><strong></strong><span class="change"></span></div>
  <p></p>
  <slot></slot>
  `,
  (root, { dataset: { label, value, change, description } }) =>
    fillText(root, {
      h3: label,
      strong: value,
      '.change': change,
      p: description,
    }),
)

const dashboard = directive('dashboard', Dashboard, {
  title: {},
  description: {},
  'email-description': {},
  columns: { values: ['2', '3', '4'] },
})
const panel = directive('panel', Panel, {
  title: {},
  description: {},
  'email-description': {},
  span: { values: ['1', '2', '3', '4', 'full'] },
})
const kpi = directive('kpi', Kpi, {
  label: { required: true },
  value: {},
  dataset: {},
  field: {},
  aggregate: { values: aggregates },
  prefix: {},
  suffix: {},
  description: {},
  change: {},
  tone: { values: ['positive', 'negative', 'neutral'] },
})

export const dashboardPlugin = {
  name: 'mde-ui-dashboard',
  setup(context) {
    dashboard.setup(context)
    panel.setup(context)
    kpi.setup(context)
    registerDashboardControls(context)
  },
}
