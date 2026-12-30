export const renderStatusStyles = `
  .render-status {
    display: grid;
    place-items: center;
    min-block-size: var(--mde-render-status-height, 3rem);
    padding: .45em .75em;
    border-radius: .45em;
    background: var(--mde-tint, #f3f1fb);
    color: var(--mde-muted, #646478);
    font-size: .875em;
  }
  .render-status.inline {
    display: inline-block;
    min-block-size: 0;
    padding: 0 .4em;
    vertical-align: baseline;
  }
  .render-status.inline[data-pending] {
    inline-size: 2.8em;
    block-size: .8em;
    padding: 0;
    overflow: hidden;
    text-indent: 100%;
    vertical-align: -.03em;
    white-space: nowrap;
  }
`

export function startRender(host, root, label, { inline = false } = {}) {
  const slot = root === host ? null : root.querySelector('slot')
  const status = host.ownerDocument.createElement('span')
  status.className = inline ? 'render-status inline' : 'render-status'
  status.setAttribute('role', 'status')
  status.dataset.pending = ''
  status.textContent = 'Rendering ' + label + '…'
  host.setAttribute('aria-busy', 'true')
  if (slot) slot.replaceWith(status)
  else host.replaceChildren(status)

  return {
    complete(...content) {
      if (content.length) status.replaceWith(...content)
      else if (slot) status.replaceWith(slot)
      host.setAttribute('aria-busy', 'false')
    },
    fail(message) {
      status.textContent = message
      delete status.dataset.pending
      host.setAttribute('aria-busy', 'false')
    },
  }
}
