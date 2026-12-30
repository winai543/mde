import { defineComponent, createButton } from './shared.js'
import { emitMdeEvent } from '../events.js'
import { renderStatusStyles, startRender } from './render-status.js'
import DOMPurify from 'dompurify'

let nextDiagramId = 0
const renderedDiagrams = new WeakMap()
let diagramSnapshots = new Map()

export function getDiagramSnapshot(host) {
  return renderedDiagrams.get(host)
}

export function loadDiagramSnapshots(snapshots) {
  diagramSnapshots = new Map()
  for (const { source, svg } of snapshots) {
    if (!diagramSnapshots.has(source)) diagramSnapshots.set(source, [])
    diagramSnapshots.get(source).push(svg)
  }
}

export async function initializeDiagram(host, shadowRoot) {
  const source = host.textContent
  const pending = startRender(host, shadowRoot, 'diagram')
  try {
    let svg = diagramSnapshots.get(source)?.shift()
    if (svg === undefined) {
      const { default: mermaid } = await import('mermaid')
      if (!host.isConnected) return
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        // SVG labels survive the sanitizer's removal of foreignObject.
        htmlLabels: false,
      })
      ;({ svg } = await mermaid.render(
        'mde-diagram-' + ++nextDiagramId,
        source,
      ))
    }
    const canvas = document.createElement('div')
    canvas.innerHTML = DOMPurify.sanitize(svg, {
      USE_PROFILES: { svg: true, svgFilters: true },
      FORBID_TAGS: ['foreignObject'],
    })
    renderedDiagrams.set(host, { source, svg: canvas.innerHTML })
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
}

defineComponent(
  'mermaid',
  initializeDiagram,
  `:host{--mde-render-status-height:6rem}
  div{cursor:grab;touch-action:none}div svg{width:100%!important;max-width:none!important;height:auto}
  ${renderStatusStyles}`,
)
