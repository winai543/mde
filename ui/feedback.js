import { component, directive, emitUiEvent } from './component.js'

const Progress = component(
  `
  <style>
    :host { display: block; margin-block: 1em; }
    label { display: block; font-weight: 650; }
    progress { display: block; inline-size: 100%; accent-color: var(--mde-accent, #7047e9); }
    progress[hidden] { display: none; }
    .count { color: var(--mde-muted, currentColor); font-variant-numeric: tabular-nums; }
  </style>
  <label><span></span><progress hidden></progress></label><span class="count"></span><slot></slot>
`,
  (root, host) => {
    const { label, value, max = '100' } = host.dataset
    root.querySelector('span').textContent = label?.trim() || 'Progress'
    const number = Number(value)
    const limit = Number(max)
    if (
      !value?.trim() ||
      !Number.isFinite(number) ||
      !Number.isFinite(limit) ||
      limit <= 0
    )
      return
    const progress = root.querySelector('progress')
    progress.max = limit
    progress.value = Math.min(Math.max(number, 0), limit)
    progress.hidden = false
    root.querySelector('.count').textContent = progress.value + ' / ' + limit
  },
)

const Spoiler = component(
  `
  <style>
    button {
      border: 1px solid var(--mde-border, #dedee7);
      border-radius: .35em;
      padding-inline: .45em;
      color: inherit;
      background: var(--mde-tint, #efebff);
      font: inherit;
      cursor: pointer;
    }
    button:focus-visible { outline: 2px solid var(--mde-accent, #7047e9); outline-offset: 2px; }
    span { margin-inline-start: .35em; }
  </style>
  <button type="button" aria-expanded="false"></button><span hidden><slot></slot></span>
`,
  (root, host) => {
    const button = root.querySelector('button')
    const content = root.querySelector('span')
    const update = () => {
      button.setAttribute('aria-expanded', String(!content.hidden))
      button.textContent = content.hidden
        ? host.dataset.label?.trim() || 'Reveal'
        : 'Hide'
    }
    update()
    button.addEventListener('click', () => {
      content.hidden = !content.hidden
      update()
      emitUiEvent(host, 'mde-spoiler-toggle', {
        revealed: !content.hidden,
        label: host.dataset.label?.trim() || 'Reveal',
      })
    })
  },
)

const Tag = component(`
  <style>
    :host {
      display: inline-block;
      border: 1px solid var(--mde-border, #dedee7);
      border-radius: 99em;
      padding-inline: .55em;
      font-size: .86em;
      line-height: 1.45;
    }
    :host([data-tone="accent"]) { background: var(--mde-tint, #efebff); }
  </style>
  <slot></slot>
`)

const Sample = component(`
  <style>
    samp {
      color: var(--mde-heading, currentColor);
      background: var(--mde-tint, #efebff);
      border-radius: .3em;
      padding-inline: .35em;
      font-family: var(--mde-mono, ui-monospace, monospace);
    }
  </style>
  <samp><slot></slot></samp>
`)

export const progressPlugin = directive('progress', Progress, {
  label: { required: true },
  value: { required: true },
  max: {},
})
export const spoilerPlugin = directive('spoiler', Spoiler, {
  label: {},
  email: { values: ['true', 'false'] },
}, true)
export const tagPlugin = directive(
  'tag',
  Tag,
  { tone: { values: ['accent', 'neutral'] } },
  true,
)
export const sampPlugin = directive('samp', Sample, {}, true)
