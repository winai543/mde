import { directive, emitUiEvent } from './component.js'

export class MdeNotice extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        :host {
          display: block;
          margin-block: 1em;
          padding: .75em 1em;
          border-inline-start: 3px solid var(--mde-accent, #7047e9);
          border-radius: .5em;
          background: color-mix(in srgb, var(--mde-accent, #7047e9) 9%, transparent);
        }
        :host([data-variant="warning"]) {
          border-color: #bb7618;
          background: color-mix(in srgb, #bb7618 12%, transparent);
        }
        ::slotted(:first-child) { margin-block-start: 0; }
        ::slotted(:last-child) { margin-block-end: 0; }
      </style>
      <slot></slot>`
  }
}

export class MdeBadge extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        :host {
          display: inline-block;
          border-radius: .4em;
          padding-inline: .45em;
          font-size: .85em;
          background: color-mix(in srgb, var(--mde-accent, #7047e9) 16%, transparent);
        }
        :host([data-variant="muted"]) {
          background: color-mix(in srgb, currentColor 11%, transparent);
        }
      </style>
      <slot></slot>`
  }
}

class MdeKey extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        kbd {
          padding: .12em .45em;
          border: 1px solid var(--mde-border, #dedee7);
          border-bottom-width: 3px;
          border-radius: .35em;
          background: var(--mde-panel, Canvas);
          font: 600 .85em ui-monospace, monospace;
        }
      </style>
      <kbd><slot></slot></kbd>`
  }
}

const panelStyle = `
  :host {
    display: block;
    margin-block: 1em;
    padding: 1em 1.2em;
    border: 1px solid var(--mde-border, #dedee7);
    background: var(--mde-panel, Canvas);
    border-radius: .8em;
  }
  strong, summary { color: var(--mde-heading, inherit); font-weight: 650; }
  summary { cursor: pointer; }
  summary::marker { color: var(--mde-accent, #7047e9); }
  ::slotted(:last-child) { margin-block-end: 0; }
`

class MdeCard extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    const root = this.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>${panelStyle}</style><strong></strong><slot></slot>`
    root.querySelector('strong').textContent = this.dataset.title
  }
}

class MdeDisclosure extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    const root = this.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>${panelStyle}</style>
      <details><summary></summary><slot></slot></details>`
    root.querySelector('summary').textContent = this.dataset.title
    const details = root.querySelector('details')
    let open = (details.open = this.dataset.open === 'true')
    details.addEventListener('toggle', () => {
      if (open === details.open) return
      open = details.open
      emitUiEvent(this, 'mde-disclosure-toggle', {
        open,
        title: this.dataset.title ?? '',
      })
    })
  }
}

export const noticePlugin = directive('notice', MdeNotice, {
  variant: { values: ['accent', 'warning'] },
})
export const badgePlugin = directive(
  'badge',
  MdeBadge,
  {
    variant: { values: ['accent', 'muted'] },
  },
  true,
)
export const kbdPlugin = directive('kbd', MdeKey, {}, true)
export const cardPlugin = directive('card', MdeCard, {
  title: { required: true },
})
export const disclosurePlugin = directive('disclosure', MdeDisclosure, {
  title: { required: true },
  open: { values: ['true', 'false'] },
})
