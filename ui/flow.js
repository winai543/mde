import { registerHtml } from './html.js'
export class MdeFlow extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    MdeFlow.initialize(this, this.attachShadow({ mode: 'open' }))
  }

  static initialize(host, shadowRoot) {
    const steps = host.textContent
      .split(/->|→/u)
      .map((step) => step.trim())
      .filter(Boolean)
    if (!steps.length) return

    shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          container-type: inline-size;
          margin-block: 1.15em;
          --flow-accent: var(--mde-accent, #7047e9);
          --flow-border: var(--mde-border, #e5e5ec);
          --flow-gap: 2.25rem;
        }
        ol {
          display: flex;
          gap: var(--flow-gap);
          align-items: stretch;
          box-sizing: border-box;
          margin: 0;
          padding: clamp(1rem, 4cqi, 1.5rem);
          list-style: none;
          border: 1px solid var(--flow-border);
          border-radius: 14px;
          background:
            radial-gradient(circle, color-mix(in srgb, currentColor 16%, transparent) 1px, transparent 1.3px)
              0 0 / 14px 14px,
            color-mix(in srgb, var(--flow-accent) 4%, var(--mde-panel, Canvas));
        }
        li {
          position: relative;
          display: grid;
          flex: 1;
          min-inline-size: 0;
        }
        .node {
          display: grid;
          place-items: center;
          min-block-size: 3.25rem;
          padding: .5rem .75rem;
          border: 1px solid var(--flow-border);
          border-radius: 9px;
          background: var(--mde-panel, Canvas);
          box-shadow: 0 2px 4px color-mix(in srgb, currentColor 9%, transparent);
          text-align: center;
          font-size: .92em;
          font-weight: 600;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }
        li:last-child .node {
          border-color: color-mix(in srgb, var(--flow-accent) 50%, var(--flow-border));
          background: color-mix(in srgb, var(--flow-accent) 12%, var(--mde-panel, Canvas));
        }
        .connector {
          position: absolute;
          inset-inline-end: calc(-1 * var(--flow-gap));
          inset-block-start: 50%;
          inline-size: var(--flow-gap);
          block-size: 12px;
          transform: translateY(-50%);
          color: color-mix(in srgb, var(--flow-accent) 75%, currentColor);
          pointer-events: none;
        }
        .connector::before,
        .connector::after {
          content: '';
          position: absolute;
          inset-block-start: 50%;
        }
        .connector::before {
          inset-inline: 5px 7px;
          border-block-start: 2px solid currentColor;
          transform: translateY(-50%);
        }
        .connector::after {
          inset-inline-end: 7px;
          inline-size: 6px;
          block-size: 6px;
          border-block-start: 2px solid currentColor;
          border-inline-end: 2px solid currentColor;
          transform: translateY(-50%) rotate(45deg);
        }
        :dir(rtl) .connector::after {
          transform: translateY(-50%) rotate(-45deg);
        }
        ol[data-vertical] {
          flex-direction: column;
        }
        ol[data-vertical] .connector {
          inset: auto;
          top: calc(100% + var(--flow-gap) / 2);
          left: 50%;
          direction: ltr;
          transform: translate(-50%, -50%) rotate(90deg);
        }
        ol[data-vertical] .connector::after {
          transform: translateY(-50%) rotate(45deg);
        }
        @container (width < 30rem) {
          ol {
            flex-direction: column;
          }
          .connector {
            inset: auto;
            top: calc(100% + var(--flow-gap) / 2);
            left: 50%;
            direction: ltr;
            transform: translate(-50%, -50%) rotate(90deg);
          }
          .connector::after {
            transform: translateY(-50%) rotate(45deg);
          }
        }
      </style>
      <ol role="list" aria-label="Flow steps"></ol>`
    const stepList = shadowRoot.querySelector('ol')
    stepList.toggleAttribute('data-vertical', steps.length > 4)
    steps.forEach((step, index) => {
      const stepItem = host.ownerDocument.createElement('li')
      const node = host.ownerDocument.createElement('span')
      node.className = 'node'
      node.textContent = step
      stepItem.append(node)

      if (index < steps.length - 1) {
        const connector = host.ownerDocument.createElement('span')
        connector.className = 'connector'
        connector.setAttribute('aria-hidden', 'true')
        stepItem.append(connector)
      }

      stepList.append(stepItem)
    })
  }
}

export const flowPlugin = {
  name: 'mde-ui-flow',
  setup(context) {
    const { registerFence } = context
    registerHtml(context, 'flow', MdeFlow.initialize)
    if (!customElements.get('mde-ui-flow'))
      customElements.define('mde-ui-flow', MdeFlow)
    registerFence('flow', 'mde-ui-flow')
  },
}
