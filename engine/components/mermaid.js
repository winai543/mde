import { defineComponent, createButton } from './shared.js'
import { emitMdeEvent } from '../events.js'
import { renderStatusStyles, startRender } from './render-status.js'
import DOMPurify from 'dompurify'

let nextDiagramId = 0
defineComponent(
  'mermaid',
  async function initializeDiagram(host, shadowRoot) {
    const source = host.textContent
    const pending = startRender(host, shadowRoot, 'diagram')
    try {
      const { default: mermaid } = await import('mermaid')
      if (!host.isConnected) return
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        // SVG labels survive the sanitizer's removal of foreignObject.
        htmlLabels: false,
      })
      const { svg } = await mermaid.render(
        'mde-diagram-' + ++nextDiagramId,
        source,
      )
      const canvas = document.createElement('div')
      canvas.innerHTML = DOMPurify.sanitize(svg, {
        USE_PROFILES: { svg: true, svgFilters: true },
        FORBID_TAGS: ['foreignObject'],
      })
      let scale = 1
      function zoom(delta) {
        const next = Math.min(5, Math.max(0.5, scale + delta))
        if (scale === next) return
        scale = next
        canvas.style.width = scale * 100 + '%'
        emitMdeEvent(host, 'mde-diagram-zoom', { scale })
      }
      pending.complete(
        createButton('−', null, () => zoom(-0.25)),
        createButton('+', null, () => zoom(0.25)),
        canvas,
      )
      host.onpointerdown = (event) => {
        if (event.target === host && event.composedPath().includes(canvas))
          host.setPointerCapture(event.pointerId)
      }
      host.onpointermove = (event) => {
        if (host.hasPointerCapture(event.pointerId))
          host.scrollBy(-event.movementX, -event.movementY)
      }
    } catch {
      pending.fail('Diagram unavailable')
    }
  },
  `:host{--mde-render-status-height:6rem}
  div{cursor:grab;touch-action:none}div svg{width:100%!important;max-width:none!important;height:auto}
  ${renderStatusStyles}`,
)
